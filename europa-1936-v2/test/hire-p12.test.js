// P12: najímání a povyšování velitelů, příjem politické moci podle stability.
import { describe, it, expect } from 'vitest';
import { createGame, getWorld, hireGeneral, hireCost, promoteGeneral, promoteBlock, ppIncome, POL, packGame, unpackGame } from '../src/engine/index.js';

const W = getWorld(), FIN = W.ownerIdx.FIN;
const withPP = (s, o, pp) => ({ ...s, pol: { ...s.pol, own: s.pol.own.map((x, i) => (i === o ? { ...x, pp } : x)) } });

describe('P12: velitelé a politická moc', () => {
  it('najmutí stojí moc a každý další je dražší; nový velitel je generál země', () => {
    let s = withPP(createGame({ player: 'FIN' }), FIN, 200);
    const c0 = hireCost(s, FIN), n0 = s.mil.gens.length;
    s = hireGeneral(s, FIN);
    expect(s.mil.gens.length).toBe(n0 + 1);
    expect(s.mil.gens[n0]).toMatchObject({ o: FIN, r: 'G' });
    expect(s.pol.own[FIN].pp).toBe(200 - c0);
    expect(hireCost(s, FIN)).toBeGreaterThan(c0);
    expect(hireGeneral(withPP(s, FIN, 0), FIN).mil.gens.length).toBe(n0 + 1);
    expect(unpackGame(JSON.parse(JSON.stringify(packGame(s)))).error).toBeUndefined();
  });
  it('povýšení na maršála stojí velitelskou moc', () => {
    let s = createGame({ player: 'FIN' });
    const id = s.mil.gens.findIndex((g) => g && g.o === FIN && g.r === 'G');
    s = { ...s, cmd: { ...s.cmd, cp: s.cmd.cp.map((v, i) => (i === FIN ? 50 : v)) } };
    expect(promoteBlock(s, FIN, id)).toBe(null);
    const t = promoteGeneral(s, FIN, id);
    expect(t.mil.gens[id].r).toBe('M');
    expect(t.cmd.cp[FIN]).toBeLessThan(50);
    expect(promoteBlock(t, FIN, id)).toMatch(/maršálem/);
  });
  it('příjem moci roste se stabilitou', () => {
    expect(ppIncome(0.5)).toBeCloseTo(POL.PP_BASE, 9);
    expect(ppIncome(0.9)).toBeGreaterThan(ppIncome(0.3));
  });
});
