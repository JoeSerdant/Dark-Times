// Hledání cest pro pozemní jednotky: Dijkstra po sousednostech provincií s cenou = hodiny přechodu pěšáka.
// Průchozí je vlastní území a území nepřítele (ve válce); průliv (druh 2) a cizí neutrální území ne.
import { getWorld } from '../world.js';
import { C } from './constants.js';
import { geo, adjacency } from './geo.js';
import { TERRAIN_RULES, RIVER, RIVER_BIG } from '../../data/army/terrain.js';
import { riverKind } from '../rivers.js';
import { atWar } from './war.js';
import { hasAccess } from '../dip/accessCore.js';
import { Heap } from './heap.js';

/** Hodiny, za které pěšák (rychlost 4) přejde z `a` do sousední `b` po rovině × terén cíle × řeka. */
export function stepHours(w, a, b, kind) {
  const g = geo(w);
  const dist = Math.max(C.DIST_MIN, Math.min(C.DIST_MAX, g.distKm(a, b) / C.PROV_KM));
  const rk = riverKind(a, b, kind);   // P19: velká řeka zdrží víc
  return C.PROV_HOURS * dist * TERRAIN_RULES[w.terrain[b]].cost * (rk === 2 ? 1 + RIVER_BIG.time : rk === 1 ? 1 + RIVER.time : 1);
}

/** Úroveň železničního spoje mezi sousedy `a` a `b` (0 = žádný). */
export function railLevel(w, a, b) {
  for (let k = w.rails.start[a]; k < w.rails.start[a + 1]; k++) if (w.rails.to[k] === b) return w.rails.level[k];
  return 0;
}

/** Hodiny kroku `a`→`b` pro zemi `o`: po železnici mezi vlastními provinciemi (M46) kratší než pochodem. */
export function stepHoursFor(w, ctrl, o, a, b, kind) {
  const h = stepHours(w, a, b, kind);
  if (ctrl[a] !== o || ctrl[b] !== o) return h;
  const L = railLevel(w, a, b);
  return L ? h / (1 + C.RAIL_SPEED * L) : h;
}

/** Smí divize země `o` vstoupit do provincie s kontrolou `c`? Vlastní nebo nepřátelská ano, cizí neutrální ne; s `dip` (M67) i území spojenců a se souhlasem. */
export const canEnter = (mil, o, c, dip) => c === o || atWar(mil, o, c) || (!!dip && hasAccess(dip, o, c));

/**
 * Statická data hran pro hledání cest a pohyb (F2, výkon): ke každé hraně sousednosti (`adjacency`) doplní `h` = hodiny kroku pěšáka
 * (`stepHours`, závisí jen na světě) a `rl` = úroveň železnice mezi provinciemi. Počítá se jednou na svět; výsledky jsou stejné jako přímý výpočet.
 */
const edgeDone = new WeakSet();
export function edgeData(w = getWorld()) {
  const adj = adjacency(w);
  if (edgeDone.has(adj)) return adj;
  for (let p = 1; p <= w.L; p++) for (const e of adj[p]) { e.h = stepHours(w, p, e.to, e.kind); e.rl = railLevel(w, p, e.to); }
  edgeDone.add(adj);
  return adj;
}

/**
 * O2: hrany pro hledání cest v typovaných polích (CSR) – pro každou provincii souvislý úsek `start[p]…start[p+1]` ve stejném pořadí jako `adjacency`,
 * bez průlivů (druh 2, pro pěší neprůchozí). `h` = hodiny kroku pěšáka, `hr` = hodiny po železnici (`h / (1 + RAIL_SPEED * rl)`, stejný výpočet jako dřív),
 * `rail` = 1, když mezi provinciemi vede železnice, `kind` = druh hrany (0 souš, 1 přes řeku). Stejné pořadí hran = stejné pořadí v haldě = stejné cesty.
 */
const graphMemo = new WeakMap();
export function pathGraph(w = getWorld()) {
  const adj = edgeData(w);
  let G = graphMemo.get(adj);
  if (G) return G;
  let n = 0;
  for (let p = 1; p <= w.L; p++) for (const e of adj[p]) if (e.kind !== 2) n++;
  const start = new Int32Array(w.L + 2), to = new Int32Array(n), h = new Float64Array(n), hr = new Float64Array(n), rail = new Uint8Array(n), kind = new Uint8Array(n);
  let k = 0;
  for (let p = 1; p <= w.L; p++) {
    start[p] = k;
    for (const e of adj[p]) {
      if (e.kind === 2) continue;
      to[k] = e.to; h[k] = e.h; hr[k] = e.rl ? e.h / (1 + C.RAIL_SPEED * e.rl) : e.h; rail[k] = e.rl ? 1 : 0; kind[k] = e.kind;
      k++;
    }
  }
  start[w.L + 1] = k;
  G = { start, to, h, hr, rail, kind };
  graphMemo.set(adj, G);
  return G;
}

/** `canEnter` pro jednu zemi a jeden stav válek (F2): výsledek podle majitele provincie se pamatuje (pole podle indexu země). */
function enterTest(mil, o, dip) {
  const memo = new Int8Array(getWorld().owners.length + 1).fill(-1);
  return (c) => {
    let v = memo[c];
    if (v < 0) { v = canEnter(mil, o, c, dip) ? 1 : 0; memo[c] = v; }
    return v === 1;
  };
}

/**
 * Nejkratší cesta z `from` do `to` jako pole provincií (bez výchozí). Vrací null, když neexistuje.
 * @param {object} mil stav armády (kvůli válkám)
 * @param {number[]} ctrl kdo která provincie ovládá
 * @param {number} o  země, která se pohybuje
 * @param {object} [opts] { maxHours, dip } (`dip` = diplomacie: přes území spojenců a loutek se smí procházet)
 */
export function findPath(mil, ctrl, o, from, to, opts = {}) {
  const w = getWorld();
  if (from === to || !w.isLand(from) || !w.isLand(to)) return null;
  const dip = opts.dip;
  const enter = enterTest(mil, o, dip);
  if (!enter(ctrl[to])) return null;
  const maxH = opts.maxHours ?? Infinity;
  const { start, to: eTo, h: eH, hr: eHr, rail: eRail } = pathGraph(w);   // O2: typovaná pole hran
  const dist = new Float64Array(w.L + 1).fill(Infinity);   // Float32 by zaokrouhlením uložených vzdáleností pod klíč haldy přeskočil uzly (dlouhé cesty se nenašly)
  const prev = new Int32Array(w.L + 1);
  const heap = new Heap();
  dist[from] = 0;
  heap.push(0, from);
  while (heap.size) {
    const p = heap.take(), d = heap.key;
    if (d > dist[p]) continue;
    if (p === to) break;
    const own = ctrl[p] === o;
    for (let k = start[p], k1 = start[p + 1]; k < k1; k++) {
      const q = eTo[k], c = ctrl[q];
      if (!enter(c)) continue;
      const nd = d + (own && eRail[k] && c === o ? eHr[k] : eH[k]);   // = stepHoursFor (M46)
      if (nd < dist[q] && nd <= maxH) { dist[q] = nd; prev[q] = p; heap.push(nd, q); }
    }
  }
  if (dist[to] === Infinity) return null;
  const path = [];
  for (let p = to; p !== from; p = prev[p]) path.push(p);
  return path.reverse();
}

/**
 * Hledání cest z jednoho místa do více cílů (F2, výkon): vrací funkci `to → cesta | null` se stejným výsledkem jako `findPath(mil, ctrl, o, from, to, { dip })`.
 * Dijkstra se nepouští znovu od začátku – pokračuje tam, kde skončil předchozí dotaz (provincie už vybrané z haldy mají konečnou vzdálenost i předchůdce).
 * `mil`, `ctrl` a `dip` se během používání nesmějí změnit.
 */
export function pathSearch(mil, ctrl, o, from, dip) {
  const w = getWorld(), { start, to: eTo, h: eH, hr: eHr, rail: eRail } = pathGraph(w);   // O2: typovaná pole hran
  const enter = enterTest(mil, o, dip), memo = new Int8Array(w.owners.length + 1).fill(-1);
  const land = w.isLand(from);
  let dist = null, prev = null, done = null, heap = null, pending = 0;
  const init = () => {
    dist = new Float64Array(w.L + 1).fill(Infinity);
    prev = new Int32Array(w.L + 1);
    done = new Uint8Array(w.L + 1);
    heap = new Heap();
    dist[from] = 0;
    heap.push(0, from);
  };
  const expand = (p, d) => {
    const own = ctrl[p] === o;
    for (let k = start[p], k1 = start[p + 1]; k < k1; k++) {
      const q = eTo[k], c = ctrl[q];
      let v = memo[c];   // = enter(c), vloženo (nejčastější krok hledání)
      if (v < 0) { v = canEnter(mil, o, c, dip) ? 1 : 0; memo[c] = v; }
      if (v === 0) continue;
      const nd = d + (own && eRail[k] && c === o ? eHr[k] : eH[k]);
      if (nd < dist[q]) { dist[q] = nd; prev[q] = p; heap.push(nd, q); }
    }
  };
  const build = (to) => {
    const path = [];
    for (let p = to; p !== from; p = prev[p]) path.push(p);
    return path.reverse();
  };
  return (to) => {
    if (from === to || !land || !w.isLand(to) || !enter(ctrl[to])) return null;
    if (!dist) init();
    if (done[to]) return build(to);
    if (pending) { expand(pending, dist[pending]); pending = 0; }   // cíl minulého dotazu: jeho sousedé se teprve rozšíří (jako by hledání pokračovalo)
    while (heap.size) {
      const p = heap.take(), d = heap.key;
      if (d > dist[p]) continue;
      done[p] = 1;
      if (p === to) { pending = p; return build(to); }
      expand(p, d);
    }
    return dist[to] === Infinity ? null : build(to);
  };
}

/** Délka cesty v hodinách pro pěšáka (součet kroků). */
export function pathHours(from, path, ctrl = null, o = 0) {
  const w = getWorld(), adj = adjacency(w);
  let h = 0, p = from;
  for (const q of path) {
    const e = adj[p].find((x) => x.to === q);
    if (!e) return Infinity;
    h += ctrl ? stepHoursFor(w, ctrl, o, p, q, e.kind) : stepHours(w, p, q, e.kind);
    p = q;
  }
  return h;
}

/** Je `b` sousedem `a` (po souši nebo přes řeku)? Vrací druh sousednosti, nebo -1. */
export function adjKind(a, b) {
  const adj = adjacency(getWorld());
  const e = adj[a].find((x) => x.to === b);
  return e ? e.kind : -1;
}
