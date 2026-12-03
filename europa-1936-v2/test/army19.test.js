// P19 – armáda: nové prapory a roty (protiletadlová, raketometná, vojenská policie, údržba), železniční děla a obrněné vlaky,
// priorita doplňování, kořist výzbroje, posádky s vojenskou policií a obrněnými vlaky.
import { describe, it, expect } from 'vitest';
import {
  createGame, getWorld, advance, deriveStats, validateState, ARMY, TRAINS, TRAIN_IDS, EQUIP, BATTALIONS, SUPPORT, TECHS,
  trainBlock, deployTrain, moveTrain, moveTrainBlock, disbandTrain, trainsOf, trainHours, railGunBonus, trainGarrison, trainsView,
  setReinforcePriority, declareWar, geo, adjacency, orderMove,
} from '../src/engine/index.js';
import { aiTrains, aiReinforcePriority } from '../src/engine/ai/trains.js';

const W = getWorld();
const GER = W.ownerIdx.GER, POL = W.ownerIdx.POL, ITA = W.ownerIdx.ITA;
const withStock = (s, o, add) => { const stock = s.mil.stock.slice(); stock[o] = { ...stock[o], ...add }; return { ...s, mil: { ...s.mil, stock } }; };
const hasRail = (p) => W.rails.start[p] < W.rails.start[p + 1];
const km = (a, b) => Math.hypot(W.land[a].c[0] - W.land[b].c[0], W.land[a].c[1] - W.land[b].c[1]);

describe('nové prapory a roty', () => {
  it('data: výzbroj, technologie a statistiky (protiletadlová palba, policie, kořist, spolehlivost)', () => {
    for (const k of ['obrv', 'stihk', 'sh', 'spaa']) { expect(BATTALIONS[k]).toBeTruthy(); expect(TECHS[BATTALIONS[k].unlock]).toBeTruthy(); }
    for (const k of ['plr', 'rkt', 'vp', 'udrz']) { expect(SUPPORT[k]).toBeTruthy(); expect(TECHS[SUPPORT[k].unlock]).toBeTruthy(); }
    for (const e of ['pldela', 'raketomet', 'zdela', 'pvlaky']) { expect(EQUIP[e]).toBeTruthy(); expect(TECHS[EQUIP[e].unlock]).toBeTruthy(); }
    for (const k of TRAIN_IDS) expect(EQUIP[TRAINS[k].eq]).toBeTruthy();
    const base = deriveStats({ reg: [['pech', 'pech', 'pech']], sup: [] });
    const full = deriveStats({ reg: [['pech', 'pech', 'pech']], sup: ['plr', 'vp', 'udrz'] });
    expect(base.aa).toBe(0);
    expect(full.aa).toBeGreaterThan(0);
    expect(full.mp).toBeGreaterThan(0);
    expect(full.cap).toBeGreaterThan(0);
    expect(full.rel).toBeGreaterThan(0);
    expect(full.need.pldela).toBeGreaterThan(0);
  });
});

describe('vlaky na železnici', () => {
  const s0 = withStock(createGame({ player: 'GER' }), GER, { zdela: 2, pvlaky: 1 });
  const cap = W.owners[GER].cap;
  let far = 0;
  for (let p = 1; p <= W.L && !far; p++) if (s0.ctrl[p] === GER && hasRail(p) && km(p, cap) > 200 && trainHours(s0, GER, cap, p) > 0) far = p;
  it('nasazení: ze skladu, z hlavního města po vlastní železnici; bez výzbroje, mimo železnici nebo cizí území ne', () => {
    expect(far).toBeGreaterThan(0);
    expect(trainBlock(s0, GER, 'rg', far)).toBeNull();
    expect(trainBlock(withStock(s0, GER, { zdela: 0 }), GER, 'rg', far)).toMatch(/sklad/);
    expect(trainBlock(s0, GER, 'rg', W.owners[POL].cap)).toMatch(/kontrolujete/);
    expect(trainBlock(s0, GER, 'xx', far)).toBeTruthy();
    const s = deployTrain(s0, GER, 'rg', far);
    expect(s.mil.stock[GER].zdela).toBe(1);
    const [t] = trainsOf(s, GER);
    expect(t).toMatchObject({ k: 'rg', o: GER, p: cap, to: far });
    expect(t.at).toBe(s.tick + trainHours(s0, GER, cap, far));
    expect(deployTrain(s0, GER, 'rg', W.owners[POL].cap)).toBe(s0);
    expect(validateState(s)).toBeNull();
    // příjezd
    const a = advance(s, t.at - s.tick);
    expect(trainsOf(a, GER)[0]).toMatchObject({ p: far, to: 0 });
    expect(trainsView(a, GER)[0].n).toBe(TRAINS.rg.n);
    // stažení vrátí výzbroj
    const d = disbandTrain(a, t.id);
    expect(trainsOf(d, GER)).toEqual([]);
    expect(d.mil.stock[GER].zdela).toBe(a.mil.stock[GER].zdela + 1);
  });
  it('přesun: jen stojící vlak, jen po vlastní železnici; ztráta při obsazení provincie nepřítelem', () => {
    let s = deployTrain(s0, GER, 'at', cap);
    const id = trainsOf(s, GER)[0].id;
    expect(trainsOf(s, GER)[0]).toMatchObject({ p: cap, to: 0 });
    expect(moveTrainBlock(s, id, cap)).toMatch(/stojí/);
    expect(moveTrainBlock(s, id, W.owners[POL].cap)).toBeTruthy();
    s = moveTrain(s, id, far);
    expect(trainsOf(s, GER)[0].to).toBe(far);
    expect(moveTrainBlock(s, id, cap)).toMatch(/cestě/);
    // nepřítel obsadí provincii, kde vlak stojí → o půlnoci je vlak ztracen
    let t = deployTrain(s0, GER, 'at', cap);
    t = declareWar(t, 'POL', 'GER');
    const ctrl = t.ctrl.slice(); ctrl[cap] = POL;
    t = advance({ ...t, ctrl, tick: t.tick + 23 - (t.tick % 24) }, 1);
    expect(trainsOf(t, GER)).toEqual([]);
    expect(t.log.items.some((e) => e.k === 'trainlost' && e.o === GER)).toBe(true);
  });
  it('železniční dělo v dosahu bitvy přidá útok (nejvýš RG_MAX), obrněný vlak posílí posádku státu', () => {
    let s = deployTrain(s0, GER, 'rg', cap);
    expect(railGunBonus(s, cap, [GER])).toBe(ARMY.RG_ATK);
    expect(railGunBonus(s, cap, [POL])).toBe(0);
    expect(railGunBonus(s, far, [GER])).toBe(geo(W).distKm(cap, far) <= ARMY.RG_KM ? ARMY.RG_ATK : 0);
    s = deployTrain(deployTrain(withStock(s, GER, { zdela: 5 }), GER, 'rg', cap), GER, 'rg', cap);
    s = deployTrain(s, GER, 'rg', cap);
    expect(railGunBonus(s, cap, [GER])).toBe(ARMY.RG_MAX);
    const g = deployTrain(s0, GER, 'at', cap);
    expect(trainGarrison(g).get(W.provState[cap]).get(GER)).toBe(ARMY.AT_G);
  });
  it('AI: dělo ze skladu k největší bitvě, obrněný vlak do neklidného okupovaného státu', () => {
    let s = withStock(createGame({ player: 'ITA' }), GER, { zdela: 1 });
    // bitva Německa u polské hranice
    const gd = s.mil.divs.findIndex((d) => d && d.o === GER);
    const p = s.mil.divs[gd].p;
    s = { ...s, mil: { ...s.mil, battles: [{ id: 1, p, att: [gd], dep: [], from: [p], hrs: 0, fa: [], fd: [], adv: 0.5, ta: '', td: '' }] } };
    const a = aiTrains(s, GER);
    const tr = trainsOf(a, GER);
    expect(tr.length).toBe(1);
    expect(tr[0].k).toBe('rg');
    expect(geo(W).distKm(tr[0].to || tr[0].p, p)).toBeLessThanOrEqual(ARMY.RG_KM);
    expect(aiTrains(createGame({ player: 'ITA' }), GER).mil.trains || []).toEqual([]);   // bez výzbroje nic
  });
});

describe('priorita doplňování a kořist', () => {
  it('vysoká priorita se doplní první, nízká až nakonec; příkaz mění jen platné hodnoty', () => {
    let s = createGame({ player: 'GER' });
    const ids = s.mil.divs.map((d, i) => (d && d.o === GER ? i : 0)).filter(Boolean).slice(0, 2);
    const [a, b] = ids;
    expect(setReinforcePriority(s, ids, 7)).toBe(s);
    s = setReinforcePriority(setReinforcePriority(s, [b], 1), [a], 2);
    expect(s.mil.divs[b].rp).toBe(1);
    expect(s.mil.divs[a].rp).toBe(2);
    expect(setReinforcePriority(s, [a], 0).mil.divs[a].rp).toBeUndefined();
    // dvě divize se stejnou šablonou oslabené, sklad stačí na denní doplnění jen jedné
    const pick = s.mil.divs.map((d, i) => (d && d.o === GER && !d.b ? i : 0)).filter(Boolean);
    const c = pick[0], e = pick.find((i) => i !== c && s.mil.divs[i].tpl === s.mil.divs[c].tpl);
    s = setReinforcePriority(setReinforcePriority(s, [e], 1), [c], 2);
    const st = deriveStats(s.mil.tpl[s.mil.divs[e].tpl], s.mil.lv ? s.mil.lv[GER] : null);
    const frac = Math.min(0.5, ARMY.REINF_PER_DAY * (1 + st.healing));
    const divs = s.mil.divs.slice();
    divs[c] = { ...divs[c], hp: st.hp * 0.5 }; divs[e] = { ...divs[e], hp: st.hp * 0.5 };
    const stock = s.mil.stock.slice(); stock[GER] = {};
    for (const k in st.need) stock[GER][k] = frac * st.need[k];
    s = { ...s, mil: { ...s.mil, divs, stock } };
    const t = advance({ ...s, tick: s.tick + 23 - (s.tick % 24) }, 1);
    expect(t.mil.divs[e].hp).toBeGreaterThan(st.hp * 0.5 + 1e-6);   // vysoká priorita dostala výzbroj
    expect(t.mil.divs[c].hp).toBeLessThan(st.hp * 0.5 + 1e-6);      // nízká na řadu nepřišla
    expect(validateState(t)).toBeNull();
  });
  it('AI ve volné hře dá rychlým divizím vysokou prioritu; historická AI ne', () => {
    const s = createGame({ player: 'ITA', aiLevel: 2 });
    const free = { ...s, ai: { ...s.ai, hist: false } };
    const fast = s.mil.divs.findIndex((d) => d && d.o === GER && deriveStats(s.mil.tpl[d.tpl]).mech > 0.3);
    if (fast > 0) expect(aiReinforcePriority(free, GER).mil.divs[fast].rp).toBe(1);
    const hist = { ...s, ai: { ...s.ai, hist: true } };
    expect(aiReinforcePriority(hist, GER)).toBe(hist);
  });
  it('kořist: strana s opravárenskou rotou získá podíl výzbroje, o kterou soupeř v boji přišel', () => {
    const adj = adjacency(W);
    let s = declareWar(createGame({ player: 'GER' }), 'GER', 'POL');
    let pair = null;
    for (let i = 1; i < s.mil.divs.length && !pair; i++) {
      const d = s.mil.divs[i];
      if (!d || d.o !== GER) continue;
      for (const e of adj[d.p]) { if (e.kind === 2) continue; const j = s.mil.divs.findIndex((x) => x && x.o === POL && x.p === e.to); if (j > 0) { pair = [i, j, e.to]; break; } }
    }
    expect(pair).toBeTruthy();
    const [g, , to] = pair;
    const run = (sup) => {
      const tpl = s.mil.tpl.slice(), t0 = tpl[s.mil.divs[g].tpl];
      tpl.push({ ...t0, sup: [...t0.sup, ...sup] });
      const divs = s.mil.divs.slice(); divs[g] = { ...divs[g], tpl: tpl.length - 1 };
      const st = orderMove({ ...s, tick: s.tick + 1 - (s.tick % 24), mil: { ...s.mil, tpl, divs } }, [g], to);
      return advance(st, 12).mil.stock[GER];
    };
    const plain = run([]), cap = run(['udrz']);
    const polEq = Object.keys(deriveStats(s.mil.tpl[s.mil.divs[pair[1]].tpl]).need);
    expect(polEq.some((e) => (cap[e] || 0) > (plain[e] || 0) + 1e-9)).toBe(true);
  });
});
