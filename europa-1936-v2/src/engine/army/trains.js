// P19: vlaky na železnici (jako v HOI4): železniční děla a obrněné vlaky. Vlak vznikne z vyrobené výzbroje ve skladu (1 kus), vyjede
// z hlavního města po vlastní železnici (jen provincie pod kontrolou země) a jede `C.TRAIN_KMH` km/h; stažený vlak vrátí výzbroj do skladu.
// Vlak v provincii, kterou obsadí nepřítel, je ztracen. Účinky: železniční dělo v dosahu bitvy (`railGunBonus`, boj) a obrněný vlak
// v okupovaném státě (`trainGarrison`, okupace). Stav: `mil.trains` = [{ id, o, k, p, to, at }] (to/at = cíl a hodina příjezdu, 0 = stojí).
import { getWorld } from '../world.js';
import { C } from './constants.js';
import { TRAINS } from '../../data/army/trains.js';
import { geo } from './geo.js';
import { atWar } from './war.js';
import { sameFaction } from '../dip/core.js';
import { logAdd } from '../log.js';

export { TRAINS };

const listOf = (state) => state.mil.trains || [];
const patchTrains = (state, trains) => ({ ...state, mil: { ...state.mil, trains, ver: state.mil.ver + 1 } });
const hasRailAt = (w, p) => w.rails.start[p] < w.rails.start[p + 1];
const capProv = (state, o) => { const c = getWorld().owners[o].cap; return c && state.ctrl[c] === o ? c : 0; };

/** Vlaky země `o`. */
export const trainsOf = (state, o) => listOf(state).filter((t) => t.o === o);
/** Vlak podle id, nebo null. */
export const trainById = (state, id) => listOf(state).find((t) => t.id === id) || null;

/**
 * Vzdálenosti (km) po železnici z provincie `from` jen přes provincie pod kontrolou země `o` (Dijkstra s binární haldou).
 * Vrací Map provincie → km; s `goal` skončí, jakmile ho dosáhne.
 */
export function railDistances(state, o, from, goal = 0) {
  const w = getWorld(), g = geo(w), dist = new Map([[from, 0]]);
  if (state.ctrl[from] !== o) return dist;
  const heap = [[0, from]];
  const push = (x) => { heap.push(x); let i = heap.length - 1; while (i > 0) { const j = (i - 1) >> 1; if (heap[j][0] <= heap[i][0]) break; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } }
    return top;
  };
  while (heap.length) {
    const [d, p] = pop();
    if (d > dist.get(p)) continue;
    if (p === goal) break;
    for (let k = w.rails.start[p]; k < w.rails.start[p + 1]; k++) {
      const q = w.rails.to[k];
      if (state.ctrl[q] !== o) continue;
      const nd = d + g.distKm(p, q);
      if (nd < (dist.has(q) ? dist.get(q) : Infinity)) { dist.set(q, nd); push([nd, q]); }
    }
  }
  return dist;
}

/** Hodiny jízdy vlaku země `o` z `from` do `to` po vlastní železnici, nebo -1 (nedojede). */
export function trainHours(state, o, from, to) {
  if (from === to) return 0;
  const km = railDistances(state, o, from, to).get(to);
  return km == null ? -1 : Math.max(1, Math.ceil(km / C.TRAIN_KMH));
}

const placeBlock = (state, o, p) => {
  const w = getWorld();
  if (!(p >= 1 && p <= w.L)) return 'Neznámá provincie.';
  if (state.ctrl[p] !== o) return 'Vlak smí jen do provincie, kterou kontrolujete.';
  if (!hasRailAt(w, p)) return 'V provincii nevede železnice.';
  return null;
};

/** Proč země `o` nemůže nasadit vlak druhu `k` do provincie `p` (null = může). */
export function trainBlock(state, o, k, p) {
  const T = TRAINS[k];
  if (!T) return 'Neznámý druh vlaku.';
  if (!o || state.dip.cap[o]) return 'Země nemůže nasazovat vlaky.';
  if (!((state.mil.stock[o] || {})[T.eq] >= 1)) return `Ve skladu chybí ${T.n.toLowerCase()} – vyrobte ho v továrnách.`;
  if (trainsOf(state, o).length >= C.TRAIN_MAX) return `Nasazeno je už nejvýš ${C.TRAIN_MAX} vlaků.`;
  const why = placeBlock(state, o, p);
  if (why) return why;
  const cap = capProv(state, o);
  if (!cap) return 'Hlavní město není pod vaší kontrolou.';
  return trainHours(state, o, cap, p) < 0 ? 'Z hlavního města sem nevede vlastní železnice.' : null;
}

/** Nasadí vlak druhu `k`: vezme 1 kus výzbroje ze skladu, vyjede z hlavního města do provincie `p`. */
export function deployTrain(state, o, k, p) {
  if (trainBlock(state, o, k, p)) return state;
  const T = TRAINS[k], cap = capProv(state, o), h = trainHours(state, o, cap, p);
  const stock = state.mil.stock.slice();
  stock[o] = { ...stock[o], [T.eq]: stock[o][T.eq] - 1 };
  const id = listOf(state).reduce((m, t) => Math.max(m, t.id), 0) + 1;
  const t = h > 0 ? { id, o, k, p: cap, to: p, at: state.tick + h } : { id, o, k, p, to: 0, at: 0 };
  const n = patchTrains({ ...state, mil: { ...state.mil, stock } }, [...listOf(state), t]);
  return n;
}

/** Proč nejde vlak `id` přesunout do provincie `p` (null = jde). */
export function moveTrainBlock(state, id, p) {
  const t = trainById(state, id);
  if (!t) return 'Vlak neexistuje.';
  if (t.to) return 'Vlak je na cestě.';
  if (t.p === p) return 'Vlak už tu stojí.';
  const why = placeBlock(state, t.o, p);
  if (why) return why;
  return trainHours(state, t.o, t.p, p) < 0 ? 'Sem nevede vlastní železnice.' : null;
}

/** Pošle vlak `id` po vlastní železnici do provincie `p`. */
export function moveTrain(state, id, p) {
  if (moveTrainBlock(state, id, p)) return state;
  const t = trainById(state, id), h = trainHours(state, t.o, t.p, p);
  return patchTrains(state, listOf(state).map((x) => (x.id === id ? { ...x, to: p, at: state.tick + h } : x)));
}

/** Stáhne vlak `id`: výzbroj se vrátí do skladu jeho země. */
export function disbandTrain(state, id) {
  const t = trainById(state, id);
  if (!t) return state;
  const stock = state.mil.stock.slice(), eq = TRAINS[t.k].eq;
  stock[t.o] = { ...stock[t.o], [eq]: (stock[t.o][eq] || 0) + 1 };
  return patchTrains({ ...state, mil: { ...state.mil, stock } }, listOf(state).filter((x) => x.id !== id));
}

/** Každou hodinu: příjezdy vlaků; o půlnoci ztráta vlaků v provinciích obsazených nepřítelem a vlaků zaniklých zemí. */
export function trainsHour(state) {
  const list = state.mil.trains;
  if (!list || !list.length) return state;
  const midnight = state.tick % 24 === 0;
  const out = [], lost = [];
  let changed = false;
  for (const t0 of list) {
    let t = t0;
    if (t.to && t.at <= state.tick) t = { ...t, p: t.to, to: 0, at: 0 };
    if (midnight) {
      const c = state.ctrl[t.p];
      if (state.dip.cap[t.o] || c !== t.o) { lost.push(t); changed = true; continue; }   // obsazená nebo předaná provincie, zaniklá země
    }
    if (t !== t0) changed = true;
    out.push(t);
  }
  if (!changed) return state;
  let n = patchTrains(state, out);
  for (const t of lost) if (!state.dip.cap[t.o] && atWar(state.mil, t.o, state.ctrl[t.p])) n = logAdd(n, { k: 'trainlost', o: t.o, x: state.ctrl[t.p], y: t.k, p: t.p });
  return n;
}

/** Bonus útoku z železničních děl pro stranu bitve v provincii `p`, jejíž divize patří zemím `owners` (stejná země nebo blok). */
export function railGunBonus(state, p, owners) {
  const list = state.mil.trains;
  if (!list || !list.length || !owners.length) return 0;
  const g = geo(getWorld());
  let n = 0;
  for (const t of list) {
    if (t.k !== 'rg' || t.to) continue;
    if (!owners.some((o) => o === t.o || sameFaction(state, o, t.o))) continue;
    if (g.distKm(t.p, p) <= C.RG_KM) n++;
  }
  return Math.min(C.RG_MAX, n * C.RG_ATK);
}

/** Posila posádky z obrněných vlaků: Map stát → Map země → divizí navíc (pro okupaci). */
export function trainGarrison(state) {
  const list = state.mil.trains, m = new Map();
  if (!list || !list.length) return m;
  const w = getWorld();
  for (const t of list) {
    if (t.k !== 'at' || t.to) continue;
    const s = w.provState[t.p];
    let x = m.get(s);
    if (!x) { x = new Map(); m.set(s, x); }
    x.set(t.o, (x.get(t.o) || 0) + C.AT_G);
  }
  return m;
}

/** Přehled pro rozhraní: vlaky země `o` s polohou, cílem a dobou do příjezdu. */
export function trainsView(state, o) {
  const w = getWorld();
  return trainsOf(state, o).map((t) => ({
    ...t, n: TRAINS[t.k].n, where: w.land[t.p]?.n || '', dest: t.to ? w.land[t.to]?.n || '' : '', eta: t.to ? Math.max(0, t.at - state.tick) : 0,
  }));
}
