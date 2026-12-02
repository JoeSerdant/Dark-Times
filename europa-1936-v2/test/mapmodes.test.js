// P14: mapové režimy Ideologie, Diplomacie, Infrastruktura a rozpis světového napětí.
import { describe, it, expect } from 'vitest';
import { createGame, getWorld } from '../src/engine/index.js';
import { fillColors, diploRel, MODES } from '../src/ui/map/colors.js';
import { worldTension, tensionParts } from '../src/engine/overview.js';
import { tensionBreakdown, tensionThresholds } from '../src/ui/hud/breakdown.js';
import { startWar } from '../src/engine/dip/commands.js';

const W = getWorld();
const idx = (t) => W.ownerIdx[t];
const provOf = (t) => { for (let p = 1; p <= W.L; p++) if (W.provOwner0[p] === idx(t)) return p; return 0; };

describe('P14 mapové režimy', () => {
  it('nové režimy jsou v nabídce', () => {
    for (const id of ['ideology', 'diplo', 'infra']) expect(MODES.some((m) => m.id === id)).toBe(true);
  });
  it('ideologie odliší demokracii od komunismu', () => {
    const g = createGame({ player: 'GER' });
    const c = fillColors(W, g, 'ideology');
    expect(c[provOf('FRA')]).not.toBe(c[provOf('SOV')]);
  });
  it('diplomacie: já, válka, neutrál', () => {
    let g = createGame({ player: 'GER' });
    expect(diploRel(g, idx('GER'), idx('GER'))).toBe('me');
    expect(diploRel(g, idx('GER'), idx('POL'))).toBe('none');
    g = startWar(g, idx('GER'), idx('POL'), true);
    expect(diploRel(g, idx('GER'), idx('POL'))).toBe('war');
    const c = fillColors(W, g, 'diplo');
    expect(c[provOf('POL')]).not.toBe(c[provOf('SWE')]);
  });
  it('infrastruktura barví podle stupně', () => {
    const g = createGame({ player: 'GER' });
    const c = fillColors(W, g, 'infra');
    expect(new Set(c.filter(Boolean)).size).toBeGreaterThan(2);
  });
});

describe('P14 světové napětí', () => {
  it('součet zdrojů = napětí, válka ho zvedá', () => {
    let g = createGame({ player: 'GER' });
    const sum = (s) => Math.min(1, tensionParts(s).reduce((a, x) => a + x.v, 0));
    expect(worldTension(g)).toBeCloseTo(sum(g));
    const before = worldTension(g);
    g = startWar(g, idx('GER'), idx('POL'), true);
    expect(worldTension(g)).toBeGreaterThan(before);
  });
  it('prahy obsahují zákony a ospravedlnění demokracií, odemčené jsou označené', () => {
    const t = tensionThresholds();
    expect(t.length).toBeGreaterThan(3);
    expect(t.some((x) => x.n.includes('Demokracie'))).toBe(true);
    const b = tensionBreakdown(createGame({ player: 'GER' }));
    expect(b.rows.length).toBeGreaterThanOrEqual(4);
    expect(b.effects.every((e) => e.tone === '' || e.v.includes('✓'))).toBe(true);
  });
});

describe('P15 napětí z činů', () => {
  it('vyhlášení války zvedne složku, která denně opadá', async () => {
    const { advance } = await import('../src/engine/index.js');
    let g = createGame({ player: 'GER' });
    expect(g.dip.wtx).toEqual({});
    g = startWar(g, idx('GER'), idx('POL'), true);
    expect(g.dip.wtx.war).toBeCloseTo(0.025);
    expect(tensionParts(g).some((x) => x.n === 'Vyhlášené války')).toBe(true);
    const g2 = advance(g, 24 * 5);
    expect(g2.dip.wtx.war).toBeLessThan(0.025);
  });
  it('přijaté ultimátum počítá, odmítnuté ne; zbrojení v míru', async () => {
    const { logAdd } = await import('../src/engine/log.js');
    let g = createGame({ player: 'GER' });
    expect(logAdd(g, { k: 'ult', a: 1, b: 2, y: 0 }).dip.wtx.ult).toBeUndefined();
    expect(logAdd(g, { k: 'ult', a: 1, b: 2, y: 1 }).dip.wtx.ult).toBeCloseTo(0.02);
    const own = g.pol.own.slice(); own[idx('GER')] = { ...own[idx('GER')], laws: { ...own[idx('GER')].laws, eco: 'war' } };
    g = { ...g, pol: { ...g.pol, own } };
    expect(tensionParts(g).some((x) => x.n.startsWith('Zbrojení'))).toBe(true);
  });
});
