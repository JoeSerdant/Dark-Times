// P19 – letectvo: nové typy (těžký stíhač, námořní bombardér, dopravní, průzkumný a námořní hlídkový letoun), nové mise (výcvik,
// zásobování ze vzduchu, průzkum, úder na zásobování, námořní hlídky, sebeobětní útok) a technologie, které AI zkoumá jen ve volné hře.
import { describe, it, expect } from 'vitest';
import {
  createGame, getWorld, advance, declareWar, PLANES, PLANE_IDS, AIR_PROD, AIR, TECHS, afbOf, baseFree, formWing, setMission, missionBlock, targetsFor, validateState,
} from '../src/engine/index.js';
import { aiPick } from '../src/engine/research/day.js';

const W = getWorld();
const GER = W.ownerIdx.GER, POL = W.ownerIdx.POL;
const MISSIONS = ['air', 'int', 'cas', 'bomb', 'nav', 'port', 'log', 'npat', 'kam', 'sup', 'rec'];
const toMidnight = (s) => ({ ...s, tick: s.tick + 23 - (s.tick % 24) });
const withPool = (s, o, t, n) => { const pool = s.air.pool.slice(); pool[o] = { ...pool[o], [t]: n }; return { ...s, air: { ...s.air, pool } }; };
const baseOf = (s, o, n = 40) => { for (let x = 1; x < W.states.length; x++) if (s.stateOwner[x] === o && afbOf(s.ind, x) > 0 && baseFree(s, o, x) >= n) return x; return 0; };
const learn = (s, o, ids) => { const own = s.tech.own.slice(); own[o] = { ...own[o], done: { ...own[o].done, ...Object.fromEntries(ids.map((i) => [i, 1])) } }; return { ...s, tech: { ...s.tech, own } }; };
const lastWing = (s) => s.air.wn;

describe('data', () => {
  it('nové typy mají výrobu, existující technologii, platné mise a příznak volné hry', () => {
    for (const t of ['tst', 'nbo', 'trn', 'prz', 'nhl']) {
      expect(PLANES[t]).toBeTruthy();
      expect(AIR_PROD[t]).toBeTruthy();
      expect(TECHS[PLANES[t].unlock]).toBeTruthy();
      expect(PLANES[t].free).toBe(1);
    }
    for (const t of PLANE_IDS) for (const m of PLANES[t].roles) expect(MISSIONS).toContain(m);
    for (const id of ['air_prz', 'air_nhl', 'air_nbo', 'air_kam', 'mp', 'udrz', 'pvlaky', 'zdela']) { expect(TECHS[id].free).toBe(1); expect(TECHS[id].minor).toBe(1); }
  });
  it('AI historické hry nezkoumá technologie jen pro volnou hru, AI volné hry ano', () => {
    const done = {};
    for (const id in TECHS) if (!TECHS[id].free) done[id] = 1;
    const own = { o: GER, done, slots: [0], cur: {} };
    const hist = aiPick(own, 1950, new Set(), false), free = aiPick(own, 1950, new Set(), true);
    expect(hist === null || !TECHS[hist].free).toBe(true);
    expect(free && TECHS[free].free).toBe(1);
  });
});

describe('mise', () => {
  const s0 = withPool(withPool(learn(createGame({ player: 'GER' }), GER, ['air_trans', 'air_prz']), GER, 'bit', 40), GER, 'tac', 40);
  const base = baseOf(s0, GER, 60);
  it('výcvik jen nad vlastním letištěm; zkušenosti letectva rostou rychleji než bez mise', () => {
    expect(base).toBeGreaterThan(0);
    let s = formWing(s0, GER, 'bit', 20, base);
    const id = lastWing(s);
    expect(missionBlock(s, id, 'tr', base)).toBeNull();
    expect(missionBlock(s, id, 'tr', W.provState[W.owners[POL].cap])).toMatch(/letiště/);
    expect(targetsFor(s, id, 'tr').map((x) => x.s)).toEqual([base]);
    const idle = advance(toMidnight(s), 1);
    const train = advance(toMidnight(setMission(s, id, 'tr', base)), 1);
    expect(train.doc.own[GER].xp.air).toBeGreaterThan(idle.doc.own[GER].xp.air);
    expect(validateState(train)).toBeNull();
  });
  it('zásobování ze vzduchu a průzkum se zapíšou pro vlastní divize ve státě; úder na zásobování jen nad nepřítelem', () => {
    let s = withPool(withPool(s0, GER, 'trn', 30), GER, 'prz', 20);
    s = formWing(s, GER, 'trn', 30, base);
    const tr = lastWing(s);
    s = formWing(s, GER, 'prz', 20, base);
    const pr = lastWing(s);
    expect(missionBlock(s, tr, 'sup', base)).toBeNull();
    s = setMission(setMission(s, tr, 'sup', base), pr, 'rec', base);
    const t = advance(toMidnight(s), 1);
    expect(t.air.drop[`${GER}:${base}`]).toBeGreaterThan(0);
    expect(t.air.rec[`${GER}:${base}`]).toBeGreaterThan(0);
    const w = formWing(s0, GER, 'tac', 20, base), id = lastWing(w);
    const near = targetsFor(w, id, 'cas')[0];
    expect(missionBlock(w, id, 'log', base)).toMatch(/nepřítele/);
    const war = declareWar(w, 'GER', 'POL');
    const pol = targetsFor(war, id, 'log');
    expect(pol.every((x) => war.stateOwner[x.s] === POL || war.ctrl[W.states[x.s].cap] === POL)).toBe(true);
    expect(near).toBeTruthy();
  });
  it('zásobování ze vzduchu zásobí i obklíčenou divizi', () => {
    let s = declareWar(s0, 'GER', 'POL');
    const ids = s.mil.divs.map((d, i) => (d && d.o === GER && !d.b ? i : 0)).filter(Boolean).slice(0, 8);   // osm divizí v obklíčené Varšavě
    const g = ids[0];
    const p = W.owners[POL].cap, st = W.provState[p];
    const ctrl = s.ctrl.slice(); ctrl[p] = GER;
    const divs = s.mil.divs.slice();
    for (const i of ids) divs[i] = { ...divs[i], p, path: [], prog: 0 };
    s = toMidnight({ ...s, ctrl, mil: { ...s.mil, divs, ver: s.mil.ver + 1 } });
    const cut = advance(s, 1);
    const fed = advance({ ...s, air: { ...s.air, drop: { [`${GER}:${st}`]: AIR.DROP_MAX } } }, 1);
    expect(cut.mil.divs[g].sup).toBeLessThan(1);
    expect(fed.mil.divs[g].sup).toBeGreaterThan(cut.mil.divs[g].sup);
  });
  it('sebeobětní útok vyžaduje technologii', () => {
    let s = formWing(s0, GER, 'bit', 20, base);
    const id = lastWing(s);
    const coast = targetsFor(s, id, 'nav')[0];
    if (!coast) return;
    expect(missionBlock(s, id, 'kam', coast.s)).toMatch(/Sebeobětní/);
    const own = s.tech.own.slice(); own[GER] = { ...own[GER], done: { ...own[GER].done, air_kam: 1 } };
    s = { ...s, tech: { ...s.tech, own } };
    expect(missionBlock(s, id, 'kam', coast.s)).toBeNull();
  });
});
