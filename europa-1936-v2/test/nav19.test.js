// P19 – námořnictvo: lehký křižník, bitevní křižník a superbitevní loď (výroba, návrhy, technologie, AI jen ve volné hře),
// kritické zásahy v bitvě a admirálové (najímání, velení flotile, palba a ztráty, zkušenosti, AI jen ve volné hře).
import { describe, it, expect } from 'vitest';
import {
  createGame, getWorld, declareWar, validateState, SHIPS, SHIP_IDS, SHIP_PROD, TECHS, NAV, powerOf, homeSea, disbandFleet,
  admiralsOf, admiralCost, hireAdmiral, hireAdmiralBlock, assignAdmiral, assignAdmiralBlock, dismissAdmiral, HIST_ADMIRALS, navyOf,
} from '../src/engine/index.js';
import { navDay } from '../src/engine/nav/day.js';
import { rand01 } from '../src/engine/nat/core.js';
import { DESIGN_TYPES } from '../src/data/design/modules.js';
import { aiAdmirals } from '../src/engine/ai/navy.js';

const W = getWorld();
const ENG = W.ownerIdx.ENG, GER = W.ownerIdx.GER;
const fleet = (o, p, ships, m = '') => ({ o, nm: 'Test', p, ships, c: {}, mx: powerOf(ships).hp, to: 0, path: [], prog: 0, m, pl: 0, lv: {} });
/** Hra jen se dvěma testovacími flotilami ve stejné oblasti (1 = Británie, 2 = Německo), obě země ve válce. */
function duel(a, b, player = null, adm = []) {
  const s = declareWar(createGame({ player, aiLevel: 0 }), 'ENG', 'GER');
  const sea = homeSea(s, ENG).sea;
  return { ...s, nav: { ...s.nav, fleets: [null, fleet(ENG, sea, a), fleet(GER, sea, b)], fn: 2, adm } };
}
/** Potopená část flotily `i` v lodích (celé lodě + rozpracované zbytky), oproti 10 + 10 lodím na začátku. */
const sunk = (s, i) => { const f = s.nav.fleets[i]; if (!f) return 20; let n = 0; for (const k of ['ca', 'dd']) n += 10 - (f.ships[k] || 0) + ((f.c && f.c[k]) || 0); return n; };
const logs = (s, k) => s.log.items.filter((e) => e.k === k);
const withPP = (s, o, pp) => { const own = s.pol.own.slice(); own[o] = { ...own[o], pp }; return { ...s, pol: { ...s.pol, own } }; };
/** První půlnoc od `from`, která splní podmínku `ok(tick)`. */
const dayWhere = (ok, from = 24) => { let t = from; while (!ok(t)) t += 24; return t; };

describe('nové lodě', () => {
  it('lehký křižník, bitevní křižník a superbitevní loď mají výrobu, návrh, technologii a jsou jen pro volnou hru AI', () => {
    for (const k of ['cl', 'bc', 'shbb']) {
      expect(SHIP_IDS).toContain(k);
      expect(SHIP_PROD[k]).toBeTruthy();
      expect(SHIPS[k].free).toBe(1);
      expect(DESIGN_TYPES[k]).toBeTruthy();
    }
    for (const k of ['bc', 'shbb']) expect(TECHS[SHIPS[k].unlock]).toBeTruthy();
    expect(SHIPS.shbb.hp).toBeGreaterThan(SHIPS.bb.hp);
    expect(SHIPS.bc.spd).toBeGreaterThan(SHIPS.bb.spd);
    expect(SHIPS.bc.hp).toBeLessThan(SHIPS.bb.hp);
    expect(SHIPS.cl.scr).toBe(1);
  });
});

describe('kritické zásahy', () => {
  it('kritický zásah poškodí flotilu navíc a někdy potopí nejtěžší loď; hráč ho vidí v deníku', () => {
    const s0 = duel({ bb: 2, dd: 4 }, { bb: 12, dd: 20 }, 'ENG');   // slabá britská flotila ztrácí nejvíc, co jde → nejvyšší šance
    const t = dayWhere((x) => rand01(x, 1, 'crit') < NAV.CRIT_MAX && rand01(x, 1, 'critsink') < NAV.CRIT_SINK);
    const n = navDay({ ...s0, tick: t });
    const e = logs(n, 'navcrit').find((x) => x.o === ENG);
    expect(e).toBeTruthy();
    expect(e.y).toBe('bb');
    expect(e.x).toBe(GER);
    expect(n.nav.fleets[1] ? n.nav.fleets[1].ships.bb || 0 : 0).toBeLessThan(2);
    const u = dayWhere((x) => rand01(x, 1, 'crit') >= NAV.CRIT_MAX);
    expect(logs(navDay({ ...s0, tick: u }), 'navcrit').some((x) => x.o === ENG)).toBe(false);
    expect(validateState(n)).toBeNull();
  });
});

describe('admirálové', () => {
  it('velmoci začínají s historickými admirály bez flotily; najmutí stojí politickou moc a každý další je dražší', () => {
    const s = createGame({ player: 'GER' });
    const ger = admiralsOf(s, GER);
    expect(ger.map((a) => a.nm)).toEqual(HIST_ADMIRALS.GER.slice(0, 3));
    expect(ger.every((a) => a.f === 0 && a.sk >= 1 && a.sk <= 4 && a.xp === 0)).toBe(true);
    expect(admiralsOf(s, ENG).length).toBe(3);
    const c0 = admiralCost(s, GER), rich = withPP(s, GER, 500), h = hireAdmiral(rich, GER);
    expect(admiralsOf(h, GER).length).toBe(4);
    expect(admiralsOf(h, GER)[3].nm).toBe(HIST_ADMIRALS.GER[3]);
    expect(h.pol.own[GER].pp).toBeCloseTo(500 - c0);
    expect(admiralCost(h, GER)).toBe(c0 + NAV.ADM_STEP);
    const poor = withPP(s, GER, 0);
    expect(hireAdmiralBlock(poor, GER)).toMatch(/politická moc/);
    expect(hireAdmiral(poor, GER)).toBe(poor);
    expect(navyOf(h, GER).admirals.length).toBe(4);
    expect(validateState(h)).toBeNull();
  });
  it('admirál velí jedné flotile: přidělení, výměna, odvolání a propuštění; po rozpuštění flotily je volný', () => {
    const s = createGame({ player: 'GER' });
    const fi = s.nav.fleets.findIndex((f) => f && f.o === GER), fe = s.nav.fleets.findIndex((f) => f && f.o === ENG);
    const [a, b] = admiralsOf(s, GER);
    expect(assignAdmiralBlock(s, a.id, fe)).toMatch(/nepatří/);
    expect(assignAdmiral(s, a.id, fe)).toBe(s);
    let n = assignAdmiral(s, a.id, fi);
    expect(navyOf(n, GER).fleets.find((f) => f.id === fi).adm.nm).toBe(a.nm);
    n = assignAdmiral(n, b.id, fi);
    expect(admiralsOf(n, GER).find((x) => x.id === a.id).f).toBe(0);
    expect(admiralsOf(n, GER).find((x) => x.id === b.id).f).toBe(fi);
    expect(assignAdmiral(n, b.id, fi)).toBe(n);
    const off = assignAdmiral(n, b.id, 0);
    expect(admiralsOf(off, GER).every((x) => !x.f)).toBe(true);
    expect(admiralsOf(dismissAdmiral(n, a.id), GER).length).toBe(2);
    const gone = navDay({ ...disbandFleet(n, fi), tick: 24 });
    expect(admiralsOf(gone, GER).find((x) => x.id === b.id).f).toBe(0);
    expect(validateState(gone)).toBeNull();
  });
  it('admirál zvýší palbu a sníží ztráty flotily; v bitvě získává zkušenosti a povýší', () => {
    const t = dayWhere((x) => rand01(x, 1, 'crit') >= NAV.CRIT_MAX && rand01(x, 2, 'crit') >= NAV.CRIT_MAX);   // den bez kritických zásahů
    const plain = navDay({ ...duel({ ca: 10, dd: 10 }, { ca: 10, dd: 10 }), tick: t });
    const led = navDay({ ...duel({ ca: 10, dd: 10 }, { ca: 10, dd: 10 }, null, [{ id: 1, o: ENG, nm: 'Test', sk: 5, xp: 0, f: 1 }]), tick: t });
    expect(sunk(led, 2)).toBeGreaterThan(sunk(plain, 2));   // poškození britské flotily opraví domovský přístav, potopené lodě ne
    expect(sunk(led, 1)).toBeLessThan(sunk(plain, 1));
    const up = navDay({ ...duel({ ca: 10, dd: 10 }, { ca: 10, dd: 10 }, 'ENG', [{ id: 1, o: ENG, nm: 'Test', sk: 1, xp: 0.95, f: 1 }]), tick: t });
    expect(up.nav.adm[0].sk).toBe(2);
    expect(up.nav.adm[0].xp).toBeCloseTo(0.95 + NAV.ADM_XP_BATTLE - 1, 4);
    expect(logs(up, 'admup').length).toBe(1);
  });
  it('AI přiděluje a najímá admirály jen ve volné hře', () => {
    const s0 = createGame({ player: 'ITA', aiLevel: 2 });
    const day = dayWhere((x) => (Math.floor(x / 24) + GER) % 7 === 4, s0.tick - (s0.tick % 24) + 24);
    const s = { ...s0, tick: day };
    const hist = { ...s, ai: { ...s.ai, hist: true } }, free = { ...s, ai: { ...s.ai, hist: false } };
    expect(aiAdmirals(hist, GER)).toBe(hist);
    const n = aiAdmirals(free, GER);
    const fi = n.nav.fleets.findIndex((f) => f && f.o === GER);
    expect(admiralsOf(n, GER).some((a) => a.f === fi)).toBe(true);
    expect(validateState(n)).toBeNull();
  });
});
