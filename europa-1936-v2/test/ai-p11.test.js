// P11: AI šetří politickou moc na důležité zákony a staví palivové budovy.
import { describe, it, expect } from 'vitest';
import { createGame, getWorld, advance } from '../src/engine/index.js';
import { aiLawWish } from '../src/engine/politics/day.js';

const W = getWorld();
const GER = W.ownerIdx.GER, ENG = W.ownerIdx.ENG;

describe('P11: hospaření AI s politickou mocí', () => {
  it('diktatura šetří na propagandu, demokracie v míru nic', () => {
    const s = createGame({ player: 'POL' });
    expect(aiLawWish(s, GER)).toMatchObject({ cat: 'prs', id: 'prop' });
    expect(aiLawWish(s, ENG)).toBe(null);
  });
  it('rok s AI: Německo má propagandu', { timeout: 300000 }, () => {
    let s = createGame({ player: 'POL', aiLevel: 2 });
    for (let i = 0; i < 12; i++) s = advance(s, 24 * 30);
    expect(s.pol.own[GER].laws.prs).toBe('prop');
    const fuelBuilt = s.ind.st.some((e) => e && (e.synt || e.silo)) || s.ind.build.some((b) => b.k === 'synt' || b.k === 'silo');
    expect(fuelBuilt).toBe(true);   // někdo s nedostatkem paliva staví rafinerii
  });
});
