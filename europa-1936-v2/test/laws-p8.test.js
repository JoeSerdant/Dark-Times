// P8: pravidla změny zákonů podle války, ideologie a podpory války.
import { describe, it, expect } from 'vitest';
import { createGame, getWorld, lawBlock, lawCtx, setLaw, declareWar, LAWS, LAW_CATS } from '../src/engine/index.js';

const W = getWorld();
const GER = W.ownerIdx.GER, ENG = W.ownerIdx.ENG, POL = W.ownerIdx.POL;
const withOwn = (s, o, patch) => ({ ...s, pol: { ...s.pol, own: s.pol.own.map((x, i) => (i === o ? { ...x, ...patch } : x)) } });

describe('P8: pravidla zákonů', () => {
  it('všechny zákony mají známé obory a počáteční zákon je v pořadí', () => {
    const s = createGame({ player: 'GER' });
    for (const cat in LAW_CATS) for (const id of LAW_CATS[cat].order) expect(LAWS[cat][id], `${cat}.${id}`).toBeTruthy();
    for (let o = 1; o < W.owners.length; o++) for (const cat in LAW_CATS) expect(LAW_CATS[cat].order).toContain(s.pol.own[o].laws[cat]);
  });
  it('totální mobilizace a poslední záloha jen za války', () => {
    let s = withOwn(createGame({ player: 'GER' }), GER, { pp: 999, ws: 0.95 });
    expect(lawBlock(s.pol.own[GER], 'eco', 'total', lawCtx(s, GER))).toMatch(/války/);
    expect(setLaw(s, GER, 'con', 'barrel')).toBe(s);
    s = declareWar(s, 'GER', 'POL');
    expect(lawBlock(s.pol.own[GER], 'eco', 'total', lawCtx(s, GER))).toBe(null);
    expect(setLaw(s, GER, 'con', 'barrel').pol.own[GER].laws.con).toBe('barrel');
  });
  it('ideologie: propaganda jen pro diktatury, svobodný tisk a odbory jen pro demokracie, cenzura v demokracii až za války', () => {
    let s = createGame({ player: 'GER' });
    s = withOwn(withOwn(s, GER, { pp: 999 }), ENG, { pp: 999 });
    expect(lawBlock(s.pol.own[GER], 'prs', 'prop', lawCtx(s, GER))).toBe(null);
    expect(lawBlock(s.pol.own[ENG], 'prs', 'prop', lawCtx(s, ENG))).toMatch(/ideologii/);
    expect(lawBlock(s.pol.own[GER], 'lab', 'unions', lawCtx(s, GER))).toMatch(/ideologii/);
    expect(lawBlock(s.pol.own[ENG], 'prs', 'cens', lawCtx(s, ENG))).toMatch(/ideologii/);
    const w = declareWar(s, 'GER', 'ENG');
    expect(lawBlock(w.pol.own[ENG], 'prs', 'cens', lawCtx(w, ENG))).toBe(null);
  });
  it('podpora války: demokracie potřebuje na válečnou ekonomiku víc, za války méně', () => {
    let s = withOwn(withOwn(createGame({ player: 'GER' }), ENG, { pp: 999, ws: 0.45 }), GER, { pp: 999, ws: 0.35 });
    expect(lawBlock(s.pol.own[ENG], 'eco', 'war', lawCtx(s, ENG))).toMatch(/napětí/);   // P10: v míru napětí ve světě
    expect(lawBlock(s.pol.own[ENG], 'eco', 'war', { ...lawCtx(s, ENG), wt: 0.3 })).toMatch(/50 %/);
    expect(lawBlock(s.pol.own[GER], 'eco', 'war', lawCtx(s, GER))).toBe(null);
    s = declareWar(s, 'GER', 'POL');
    s = withOwn(s, POL, { pp: 999, ws: 0.25 });
    expect(lawBlock(s.pol.own[POL], 'eco', 'war', lawCtx(s, POL))).toBe(null);
  });
});

describe('P9: poradci a velitelé všech zemí', () => {
  it('každá země má vlastní osobnosti mezi poradci a velké země historické generály', async () => {
    const { ADVISORS } = await import('../src/data/politics/index.js');
    const { COUNTRIES } = await import('../src/data/countries.js');
    const tags = new Set(Object.values(ADVISORS).map((a) => a.tag));
    for (const t of Object.keys(COUNTRIES)) expect(tags.has(t), t).toBe(true);
    const s = createGame({ player: 'GER' });
    const names = (t) => s.mil.gens.filter((g) => g && g.o === W.ownerIdx[t]).map((g) => g.nm);
    expect(names('GER')).toContain('Gerd von Rundstedt');
    expect(names('SOV')).toContain('Georgij Žukov');
    expect(names('FIN')).toContain('Carl Gustaf Mannerheim');
    for (const t of ['GER', 'SOV', 'ENG']) expect(new Set(names(t)).size).toBe(names(t).length);
  });
});

describe('P10: mise, napětí a nové stavby', () => {
  it('mise: přijetí spustí odpočet, splnění dá odměnu, vypršení postih', async () => {
    const { takeDecision, decisionBlock, missionsDay } = await import('../src/engine/index.js');
    const FIN = W.ownerIdx.FIN;
    let s = withOwn(createGame({ player: 'FIN' }), FIN, { pp: 300, stab: 0.5 });
    s = takeDecision(s, FIN, 'mis_stab');
    expect(s.nat.own[FIN].mis.mis_stab).toBeTruthy();
    expect(decisionBlock(s, FIN, 'mis_stab')).toMatch(/Mise probíhá/);
    const okPP = missionsDay(withOwn(s, FIN, { stab: 0.65 }));
    expect(okPP.nat.own[FIN].mis.mis_stab).toBeUndefined();
    expect(okPP.pol.own[FIN].pp).toBeGreaterThan(s.pol.own[FIN].pp);
    const late = missionsDay({ ...s, tick: s.nat.own[FIN].mis.mis_stab.d });
    expect(late.nat.own[FIN].mis.mis_stab).toBeUndefined();
    expect(late.pol.own[FIN].pp).toBeLessThan(s.pol.own[FIN].pp);
  });
  it('demokracie neospravedlní válku v klidném světě, diktatura ano', async () => {
    const { justifyWar, worldTension } = await import('../src/engine/index.js');
    const s = withOwn(withOwn(createGame({ player: 'GER' }), ENG, { pp: 500 }), GER, { pp: 500 });
    expect(worldTension(s)).toBeLessThan(0.5);
    expect(justifyWar(s, ENG, W.ownerIdx.ITA)).toBe(s);
    expect(justifyWar(s, GER, W.ownerIdx.CZE)).not.toBe(s);
  });
});

describe('P10: palivo ze syntetických rafinerií a sklady', () => {
  it('rafinerie přidá výrobu paliva, sklad zvětší kapacitu', async () => {
    const { fuelOf, fuelDay, tallyOwners } = await import('../src/engine/index.js');
    const s = createGame({ player: 'GER' });
    const sid = W.provState[W.owners[GER].cap];
    const st = s.ind.st.slice(); st[sid] = { ...st[sid], synt: 2, silo: 3 };
    const t = { ...s, ind: { ...s.ind, st } };
    const oil = new Array(W.owners.length).fill(0);
    const a = fuelDay(s, oil, tallyOwners(s)), b = fuelDay(t, oil, tallyOwners(t));
    expect(b.ind.fuel[GER].g).toBeGreaterThan(a.ind.fuel[GER].g + 1);
    expect(fuelOf(b, GER).cap).toBeGreaterThan(fuelOf(a, GER).cap + 100);
  });
});
