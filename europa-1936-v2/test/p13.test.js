// P13: útočná a obranná válka, iniciativa velitelů, převod výzbroje.
import { describe, it, expect } from 'vitest';
import { createGame, getWorld, startWar, warStance, politicsOf, setLineConvert, advance, CONVERSIONS, CONV } from '../src/engine/index.js';
import { chooseTactics } from '../src/engine/army/tactics.js';

const W = getWorld(), GER = W.ownerIdx.GER, POL = W.ownerIdx.POL;

describe('P13: útočná a obranná válka', () => {
  it('útočník ztrácí podporu války, napadený ji získá', () => {
    const s = createGame({ player: 'SWE' });
    const w = startWar(s, GER, POL, true);
    expect(warStance(w, GER)).toBe('off');
    expect(warStance(w, POL)).toBe('def');
    expect(warStance(s, GER)).toBe('');
    const dG = politicsOf(w, 'GER').target.ws - politicsOf(s, 'GER').target.ws, dP = politicsOf(w, 'POL').target.ws - politicsOf(s, 'POL').target.ws;
    expect(dP).toBeGreaterThan(dG);
  });
});

describe('P13: iniciativa', () => {
  it('se stejným průzkumem reaguje na taktiku strana s větší iniciativou', async () => {
    const { TACTICS } = await import('../src/data/army/tactics.js');
    const count = (ia, id) => {
      let n = 0;
      for (let t = 0; t < 400; t++) {
        const r = chooseTactics(t * 24, 7, { lead: 1, arm: false, rec: 0, ini: ia }, { lead: 1, arm: false, rec: 0, ini: id });
        if (TACTICS[r.ta].beats.includes(r.td)) n++;
      }
      return n;
    };
    expect(count(5, 0)).toBeGreaterThan(count(0, 5));
  });
});

describe('P13: převod výzbroje', () => {
  it('linka s převodem spotřebuje starší kusy a vyrábí rychleji', () => {
    const s0 = createGame({ player: 'GER' });
    let line = s0.ind.lines.find((l) => l.o === GER);
    let s = { ...s0, ind: { ...s0.ind, lines: s0.ind.lines.map((l) => (l.id === line.id ? { ...l, eq: 'mtanky' } : l)) } };
    s = { ...s, mil: { ...s.mil, stock: s.mil.stock.map((x, i) => (i === GER ? { ...x, ltanky: 500, mtanky: 0 } : x)) } };
    expect(CONVERSIONS.mtanky).toBe('ltanky');
    const on = setLineConvert(s, line.id, true);
    expect(on.ind.lines.find((l) => l.id === line.id).cv).toBe('ltanky');
    const a = advance(s, 24 * 30), b = advance(on, 24 * 30);
    expect(b.mil.stock[GER].ltanky).toBeLessThan(500);
    expect(b.mil.stock[GER].mtanky).toBeGreaterThan(a.mil.stock[GER].mtanky);
    expect(CONV.COST).toBeLessThan(1);
  });
});
