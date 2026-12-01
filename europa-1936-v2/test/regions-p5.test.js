// P5: regionální události a rozhodnutí nevelmocí.
import { describe, it, expect } from 'vitest';
import { createGame, getWorld, takeDecision, decisionBlock, decisionsOf } from '../src/engine/index.js';
import { REGION_EVENTS, REGION_DECISIONS, MINORS, regionOf } from '../src/data/nat/regions.js';
import { COUNTRIES } from '../src/data/countries.js';

const W = getWorld();

describe('P5: regiony nevelmocí', () => {
  it('velmoci nemají žádné regionální události ani rozhodnutí', () => {
    for (const t of ['GER', 'SOV', 'ENG', 'FRA', 'ITA', 'USA', 'JAP']) {
      expect(MINORS).not.toContain(t);
      for (const e of REGION_EVENTS) expect(e.cond.tags).not.toContain(t);
      for (const d of REGION_DECISIONS) expect(d.when.tag).not.toContain(t);
    }
  });
  it('každá nevelmoc ve hře má vlastní národní rozhodnutí a aspoň 10 regionálních událostí', () => {
    for (const t of MINORS) {
      if (!W.ownerIdx[t]) continue;
      expect(REGION_DECISIONS.some((d) => d.id === `${t.toLowerCase()}_nat_p5`), t).toBe(true);
      expect(REGION_EVENTS.filter((e) => e.cond.tags.includes(t)).length, t).toBeGreaterThanOrEqual(10);
    }
  });
  it('regiony: Brazílie Amerika, Siam Asie, Irák Blízký východ, Švédsko Evropa', () => {
    expect([regionOf('BRA'), regionOf('SIA'), regionOf('IRQ'), regionOf('SWE')]).toEqual(['americas', 'asia', 'mideast', 'europe']);
    expect(COUNTRIES.SWE.tier).toBeGreaterThan(1);
  });
  it('Finsko použije národní rozhodnutí jednou za hru', () => {
    let s = createGame({ player: 'FIN' });
    const FIN = W.ownerIdx.FIN;
    s = { ...s, pol: { ...s.pol, own: s.pol.own.map((x, i) => (i === FIN ? { ...x, pp: 300 } : x)) } };
    expect(decisionsOf(s, FIN).some((d) => d.id === 'fin_nat_p5')).toBe(true);
    expect(decisionsOf(s, FIN).some((d) => d.id === 'am_dec_roads')).toBe(false);
    expect(decisionBlock(s, FIN, 'fin_nat_p5')).toBe(null);
    const t = takeDecision(s, FIN, 'fin_nat_p5');
    expect(t.pol.own[FIN].pp).toBeLessThan(s.pol.own[FIN].pp);
    expect(decisionBlock(t, FIN, 'fin_nat_p5')).toBeTruthy();
  });
});

describe('P6: duchové nevelmocí', () => {
  it('každá nevelmoc začíná s vlastním duchem; špatného se lze zbavit rozhodnutím', async () => {
    const { startSpirits, SPIRITS } = await import('../src/engine/index.js');
    const { MINOR_START } = await import('../src/data/nat/spirits_minor.js');
    for (const t of MINORS) if (W.ownerIdx[t]) expect(startSpirits(t)[MINOR_START[t]], t).toBe(0);
    for (const t of MINORS) if (W.ownerIdx[t] && SPIRITS[MINOR_START[t]].tone === 'bad') expect(REGION_DECISIONS.some((d) => d.id === `${t.toLowerCase()}_unspirit_p6`), t).toBe(true);
    let s = createGame({ player: 'YUG' });
    const YUG = W.ownerIdx.YUG;
    s = { ...s, tick: 24 * 400, pol: { ...s.pol, own: s.pol.own.map((x, i) => (i === YUG ? { ...x, pp: 300, stab: 0.6 } : x)) } };
    expect(s.nat.own[YUG].sp.yug_narody).toBe(0);
    const t = takeDecision(s, YUG, 'yug_unspirit_p6');
    expect(t.nat.own[YUG].sp.yug_narody).toBeUndefined();
  });
});

describe('P7: vůdci všech zemí', () => {
  it('každá země má vlastnost vůdce se známými klíči', async () => {
    const { LEADER_TRAITS } = await import('../src/data/politics/people.js');
    for (const t of Object.keys(COUNTRIES)) {
      expect(LEADER_TRAITS[t], t).toBeTruthy();
      for (const k in LEADER_TRAITS[t].mod) expect(['stab', 'ws', 'cons', 'build', 'prod', 'extract', 'imp', 'man', 'research']).toContain(k);
    }
  });
});
