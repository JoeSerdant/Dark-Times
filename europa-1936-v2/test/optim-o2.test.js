// O2: další optimalizace enginu – rychlejší výpočty musí dát přesně stejný výsledek jako původní (pomalé) postupy.
import { describe, it, expect } from 'vitest';
import { getWorld, createGame } from '../src/engine/index.js';
import { Heap } from '../src/engine/army/heap.js';
import { C } from '../src/engine/army/constants.js';
import { geo } from '../src/engine/army/geo.js';
import { edgeData, pathGraph, findPath, pathSearch, canEnter } from '../src/engine/army/paths.js';
import { dropGraph, flowDrop } from '../src/engine/army/supply.js';
import { othersAt } from '../src/engine/army/plans.js';
import { statsOf, tplStats } from '../src/engine/army/unit.js';
import { atWar } from '../src/engine/army/war.js';
import { startWar } from '../src/engine/dip/commands.js';
import { resSupplier } from '../src/engine/ai/logistics.js';
import { playerOf } from '../src/engine/ai/core.js';
import { AI } from '../src/engine/ai/constants.js';
import { relOf, sameFaction } from '../src/engine/dip/core.js';
import { embargoed } from '../src/engine/dip/embargo.js';
import { industryOf } from '../src/engine/industry/selectors.js';
import { tallyOwners } from '../src/engine/industry/core.js';
import { I } from '../src/engine/industry/constants.js';
import { TECHS } from '../src/data/research/techs.js';
import { frontState, bombTarget } from '../src/engine/ai/air.js';
import { navStrikeTarget, interceptTarget } from '../src/engine/ai/hoi.js';
import { stateKm, wingsOf } from '../src/engine/air/core.js';
import { coastStatesOf, powerOf } from '../src/engine/nav/core.js';
import { enemiesOf } from '../src/engine/army/war.js';
import { frontEdges } from '../src/engine/army/selectors.js';

/** Původní hledání cesty (sousedství jako pole objektů hran) jako vzor. */
function findPathRef(mil, ctrl, o, from, to, opts = {}) {
  const w = getWorld(), adj = edgeData(w);
  if (from === to || !w.isLand(from) || !w.isLand(to)) return null;
  const enter = (c) => canEnter(mil, o, c, opts.dip);
  if (!enter(ctrl[to])) return null;
  const maxH = opts.maxHours ?? Infinity;
  const dist = new Float64Array(w.L + 1).fill(Infinity), prev = new Int32Array(w.L + 1), heap = new Heap();
  dist[from] = 0;
  heap.push(0, from);
  while (heap.size) {
    const p = heap.take(), d = heap.key;
    if (d > dist[p]) continue;
    if (p === to) break;
    const own = ctrl[p] === o;
    for (const e of adj[p]) {
      const q = e.to;
      if (e.kind === 2 || !enter(ctrl[q])) continue;
      const nd = d + (own && e.rl && ctrl[q] === o ? e.h / (1 + C.RAIL_SPEED * e.rl) : e.h);
      if (nd < dist[q] && nd <= maxH) { dist[q] = nd; prev[q] = p; heap.push(nd, q); }
    }
  }
  if (dist[to] === Infinity) return null;
  const path = [];
  for (let p = to; p !== from; p = prev[p]) path.push(p);
  return path.reverse();
}

/** Původní výpočet divizí jiných armád: nová Map pro každou armádu. */
function othersAtRef(divs, o, armyId) {
  const out = new Map();
  for (let id = 1; id < divs.length; id++) {
    const d = divs[id];
    if (!d || d.o !== o || d.army === armyId) continue;
    const p = d.path.length ? d.path[d.path.length - 1] : d.p;
    out.set(p, (out.get(p) || 0) + 1);
  }
  return out;
}

/** Původní hledání dodavatele suroviny (smlouvy procházené pro každého kandidáta, souhrn průmyslu pro každou zemi). */
function resSupplierRef(state, o, res, min = AI.FUEL_SURPLUS_MIN) {
  const w = getWorld(), player = playerOf(state);
  let best = null, bk = -Infinity;
  for (let x = 1; x < w.owners.length; x++) {
    if (x === o || x === player || state.dip.cap[x] || atWar(state.mil, o, x) || relOf(state, o, x) < AI.FUEL_REL_MIN || embargoed(state, o, x)) continue;
    if (state.ind.trade.some((d) => d.from === x && d.to === o && d.res === res)) continue;
    if (state.ind.trade.filter((d) => d.from === x || d.to === x).length >= I.TRADE_MAX - AI.TRADE_SPARE) continue;
    const r = industryOf(state, x).res[res];
    if (!r) continue;
    const surplus = r.ext - r.exp - r.dem;
    if (surplus < min) continue;
    const k = surplus + (sameFaction(state, o, x) ? 5 : 0) + relOf(state, o, x) / 50;
    if (k > bk) { bk = k; best = { from: x, surplus }; }
  }
  return best;
}

/** Deterministická náhoda pro výběr dvojic provincií (testy nesmí záviset na Math.random). */
function lcg(seed) {
  let s = seed >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

describe('O2: cesty po typovaných polích hran', () => {
  it('graf hran = sousedství bez průlivů ve stejném pořadí (cíl, hodiny, železnice, druh)', () => {
    const w = getWorld(), adj = edgeData(w), G = pathGraph(w);
    expect(pathGraph(w)).toBe(G);   // pamatuje se pro svět
    let k = 0, bad = 0;
    for (let p = 1; p <= w.L; p++) {
      if (G.start[p] !== k) bad++;
      for (const e of adj[p]) {
        if (e.kind === 2) continue;
        const hr = e.rl ? e.h / (1 + C.RAIL_SPEED * e.rl) : e.h;
        if (G.to[k] !== e.to || G.h[k] !== e.h || G.hr[k] !== hr || G.rail[k] !== (e.rl ? 1 : 0) || G.kind[k] !== e.kind) bad++;
        k++;
      }
    }
    expect(G.start[w.L + 1]).toBe(k);
    expect(k).toBe(G.to.length);
    expect(bad).toBe(0);
  });

  it('findPath a pathSearch = původní hledání (válka, průchod spojenců, limit hodin)', () => {
    const w = getWorld();
    const GER = w.ownerIdx.GER, POL = w.ownerIdx.POL, FRA = w.ownerIdx.FRA;
    let s = createGame();
    s = startWar(s, GER, POL, true);
    expect(atWar(s.mil, GER, POL)).toBe(true);
    const rnd = lcg(1936);
    let found = 0;
    for (const o of [GER, POL, FRA]) {
      const land = [];   // výchozí i cílové provincie, kam smí země vstoupit (vlastní, nepřátelské ve válce, spojenecké s průchodem)
      for (let p = 1; p <= w.L; p++) if (w.isLand(p) && [GER, POL, FRA].includes(s.ctrl[p]) && canEnter(s.mil, o, s.ctrl[p], s.dip)) land.push(p);
      const pick = () => land[Math.floor(rnd() * land.length)];
      for (let i = 0; i < 25; i++) {
        const from = pick(), to = pick();
        for (const opts of [{}, { dip: s.dip }, { maxHours: 120 }]) {
          const a = findPath(s.mil, s.ctrl, o, from, to, opts), b = findPathRef(s.mil, s.ctrl, o, from, to, opts);
          expect(a).toEqual(b);
          if (a) found++;
        }
      }
      // jedno hledání pro více cílů (plánování armád): každý dotaz = samostatné původní hledání
      const from = pick(), q = pathSearch(s.mil, s.ctrl, o, from, s.dip);
      for (let i = 0; i < 15; i++) {
        const to = pick();
        expect(q(to)).toEqual(findPathRef(s.mil, s.ctrl, o, from, to, { dip: s.dip }));
      }
    }
    expect(found).toBeGreaterThan(60);   // test opravdu porovnává nalezené cesty, ne jen „žádná cesta“
  });
});

describe('O2: zásobování a plánování armád', () => {
  it('úbytek zásob po typovaných polích = flowDrop pro každou hranu', () => {
    const w = getWorld(), g = geo(w), D = dropGraph(w, g), G = pathGraph(w);
    expect(D.to).toBe(G.to);
    const infra = g.infra;
    let bad = 0;
    for (let p = 1; p <= w.L; p++) {
      for (let k = D.start[p]; k < D.start[p + 1]; k++) {
        const q = D.to[k];
        const fast = (D.tf[k] * (1 - C.SUP_INFRA_RELIEF * infra[q] / 5) + D.rf[k]) * D.dist[k];
        if (fast !== flowDrop(w, g, infra, p, q, G.kind[k])) bad++;
      }
    }
    expect(bad).toBe(0);
  });

  it('divize jiných armád: pohled has/get = původní mapa počtů', () => {
    const divs = [null,
      { o: 1, army: 1, p: 10, path: [] },
      { o: 1, army: 2, p: 10, path: [11, 12] },
      { o: 1, army: 0, p: 12, path: [] },
      { o: 1, army: 1, p: 12, path: [] },
      { o: 2, army: 3, p: 10, path: [] },
      null,
      { o: 1, army: 2, p: 13, path: [10] },
    ];
    const ctx = { divs };
    for (const o of [1, 2]) {
      for (const army of [0, 1, 2, 3, 9]) {
        const view = othersAt(ctx, o, army), ref = othersAtRef(divs, o, army);
        for (let p = 9; p <= 14; p++) {
          expect(view.has(p)).toBe(ref.has(p));
          expect(view.get(p)).toBe(ref.get(p));
        }
      }
    }
  });

  it('statistiky divize: rychlá cesta = tplStats, i po nové šabloně nebo úrovni výzbroje', () => {
    const s = createGame(), mil = s.mil;
    const d = mil.divs.find((x) => x && mil.lv);
    const t = mil.tpl[d.tpl];
    expect(statsOf(mil, d)).toBe(tplStats(mil, d.tpl));
    expect(statsOf(mil, d)).toBe(statsOf(mil, d));
    const key = Object.values(TECHS).map((x) => x.fx && x.fx.lv && Object.keys(x.fx.lv)[0]).find(Boolean);
    const lv = mil.lv.slice();
    lv[t.o] = { ...(lv[t.o] || {}), [key]: 3 };
    const mil2 = { ...mil, lv, ver: mil.ver + 1 };
    const tpl = mil.tpl.slice();
    tpl[d.tpl] = { ...t };
    const mil3 = { ...mil, tpl, ver: mil.ver + 2 };
    for (let i = 0; i < 2; i++) {   // střídání stavů nesmí vrátit výsledek jiného stavu
      expect(statsOf(mil2, d)).toBe(tplStats(mil2, d.tpl));
      expect(statsOf(mil3, d)).toBe(tplStats(mil3, d.tpl));
      expect(statsOf(mil, d)).toBe(tplStats(mil, d.tpl));
    }
    expect(statsOf(mil3, d)).not.toBe(statsOf(mil, d));
  });
});

describe('O2: obchod AI', () => {
  it('dodavatel suroviny = původní procházení smluv a souhrnů průmyslu', () => {
    const w = getWorld();
    const base = createGame();
    const idx = (tag) => w.ownerIdx[tag];
    const resIds = new Set();
    for (const t of tallyOwners(base)) if (t) for (const r in t.res) resIds.add(r);
    expect(resIds.size).toBeGreaterThan(3);
    // smlouvy: dvojí dovoz stejné suroviny, zahlcený vývozce, smlouva se sebou samým (počítá se jednou)
    const trade = [];
    let id = 1;
    const add = (from, to, res, got) => trade.push({ id: id++, from: idx(from), to: idx(to), res, amt: got, got });
    add('ROM', 'GER', 'ropa', 4);
    add('USA', 'ENG', 'ropa', 3);
    for (const to of ['FRA', 'ITA', 'JAP', 'GER', 'ENG', 'CHI', 'NED', 'BEL']) add('USA', to, 'ocel', 1);
    add('SOV', 'SOV', 'chrom', 1);
    const states = [base, { ...base, ind: { ...base.ind, trade } }];
    let hits = 0;
    for (const s of states) {
      for (const tag of ['GER', 'ITA', 'JAP', 'ENG', 'FRA', 'SOV', 'POL']) {
        for (const r of resIds) {
          for (const min of [undefined, AI.TRADE_MIN, 0, -1]) {
            const a = resSupplier(s, idx(tag), r, min), b = resSupplierRef(s, idx(tag), r, min);
            expect(a).toEqual(b);
            if (a) hits++;
          }
        }
      }
    }
    expect(hits).toBeGreaterThan(20);
  });
});

/** Původní cíle misí letectva AI (průchod všemi flotilami, křídly, hranami fronty a státy pro každé křídlo). */
function navStrikeRef(state, o, base, range) {
  let best = 0, bk = Infinity;
  for (const f of state.nav.fleets) {
    if (!f || !atWar(state.mil, o, f.o) || !powerOf(f.ships).atk) continue;
    for (const s of coastStatesOf(f.p)) {
      if (state.stateOwner[s] !== o) continue;
      const km = stateKm(base, s);
      if (km <= range && km < bk) { bk = km; best = s; }
    }
  }
  return best;
}
function interceptRef(state, o, base, range) {
  let best = 0, bk = Infinity;
  for (const wg of state.air.wings) {
    if (!wg || !atWar(state.mil, o, wg.o) || !(wg.m === 'cas' || wg.m === 'bomb' || wg.m === 'nav' || wg.m === 'port') || state.stateOwner[wg.to] !== o) continue;
    const km = stateKm(base, wg.to);
    if (km <= range && km < bk) { bk = km; best = wg.to; }
  }
  return best;
}
function frontStateRef(state, o, from, range) {
  const w = getWorld(), foes = new Set(enemiesOf(state.mil, o));
  let best = 0, bk = Infinity;
  for (const k of frontEdges(state)) {
    const a = Math.floor(k / 4096), b = k % 4096;
    for (const [mine, theirs] of [[a, b], [b, a]]) {
      if (state.ctrl[mine] !== o || !foes.has(state.ctrl[theirs])) continue;
      const s = w.provState[mine], km = stateKm(from, s);
      if (km <= range && km < bk) { bk = km; best = s; }
    }
  }
  return best;
}
function bombTargetRef(state, o, from, range) {
  const w = getWorld(), foes = new Set(enemiesOf(state.mil, o));
  let best = 0, bk = -1;
  for (let s = 1; s < w.states.length; s++) {
    if (!foes.has(state.stateOwner[s]) || stateKm(from, s) > range) continue;
    const e = state.ind.st[s];
    const k = e.civ + e.mil * 1.5 + 0.01 * w.states[s].p;
    if (k > bk) { bk = k; best = s; }
  }
  return best;
}

describe('O2: letectvo AI', () => {
  it('cíle misí z paměti = původní průchod flotilami, křídly, hranami fronty a státy', () => {
    const w = getWorld(), GER = w.ownerIdx.GER, POL = w.ownerIdx.POL, ENG = w.ownerIdx.ENG;
    let s = createGame();
    s = startWar(startWar(s, GER, POL, true), GER, ENG, true);
    expect(atWar(s.mil, GER, ENG)).toBe(true);
    const own = (o) => { const out = []; for (let i = 1; i < w.states.length; i++) if (s.stateOwner[i] === o) out.push(i); return out; };
    const ger = own(GER), pol = own(POL);
    // nepřátelská křídla s údernými (i jinými) misemi nad německými a polskými státy
    const wings = s.air.wings.map((wg, i) => (wg && [GER, POL, ENG].includes(wg.o)
      ? { ...wg, m: ['cas', 'bomb', 'nav', 'port', 'air'][i % 5], to: (wg.o === GER ? pol : ger)[i % (wg.o === GER ? pol : ger).length] } : wg));
    s = { ...s, air: { ...s.air, wings } };
    const hits = { nav: 0, int: 0, front: 0, bomb: 0 };
    for (const o of [GER, POL, ENG]) {
      for (const base of [...ger.slice(0, 8), ...pol.slice(0, 4), ...own(ENG).slice(0, 4)]) {
        for (const r of [300, 900, 2500]) {
          const a = [navStrikeTarget(s, o, base, r), interceptTarget(s, o, base, r), frontState(s, o, base, r), bombTarget(s, o, base, r)];
          expect(a).toEqual([navStrikeRef(s, o, base, r), interceptRef(s, o, base, r), frontStateRef(s, o, base, r), bombTargetRef(s, o, base, r)]);
          if (a[0]) hits.nav++; if (a[1]) hits.int++; if (a[2]) hits.front++; if (a[3]) hits.bomb++;
        }
      }
    }
    expect(hits.int).toBeGreaterThan(0); expect(hits.front).toBeGreaterThan(0); expect(hits.bomb).toBeGreaterThan(0);
  });

  it('křídla země z paměti = filtr pole křídel ve stejném pořadí', () => {
    const s = createGame(), wings = s.air.wings;
    for (let o = 1; o < getWorld().owners.length; o++) {
      expect(wingsOf(wings, o)).toEqual(wings.filter((wg) => wg && wg.o === o));
    }
    expect(wingsOf(wings, 1)).toBe(wingsOf(wings, 1));   // paměť podle pole
  });
});
