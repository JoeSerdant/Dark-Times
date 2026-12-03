// P22: nové země roku 1936 – mapa, data, historie a vlastní stromy cílů.
import { describe, it, expect } from 'vitest';
import { createGame, getWorld, FOCUS_TREES, FOCUS_BY_ID } from '../src/engine/index.js';
import { COUNTRIES } from '../src/data/countries.js';
import { START_SUBJECTS } from '../src/data/world/countries.js';
import { HIST_DEMANDS } from '../src/data/dip/demands.js';
import { HIST_WARS } from '../src/data/ai/plans.js';
import { NEW_SPEC } from '../src/data/nat/focuses_nations_new.js';
import { WORLD_NEW } from '../src/data/nat/focuses_world2.js';
import { GAME_VERSION } from '../src/engine/game.js';

const NEW = ['BHU', 'DNZ', 'GXC', 'YUN', 'SHX', 'XSM', 'MEN', 'MAL'];
const W = getWorld();

describe('P22: nové země', () => {
  it('každá nová země má území, hlavní město, vlajku a data', () => {
    expect(GAME_VERSION).toBeGreaterThanOrEqual(70);
    const s = createGame({ player: 'CZE' });
    for (const t of NEW) {
      const o = W.ownerIdx[t];
      expect(o, t).toBeGreaterThan(0);
      expect(s.stateOwner.filter((x) => x === o).length, t).toBeGreaterThan(0);
      const c = COUNTRIES[t];
      expect(c && c.leader && c.flag && c.flag.length, t).toBeTruthy();
    }
  });

  it('historie: Gdaňsk připadne Německu v roce 1939, generálové bojují s Čínou proti Japonsku, loutky', () => {
    const d = HIST_DEMANDS.find((x) => x.id === 'danzig');
    expect(d).toMatchObject({ tag: 'GER', target: 'DNZ', kind: 'annex' });
    for (const t of ['GXC', 'YUN', 'SHX', 'XSM']) expect(HIST_WARS.some((w) => w.tag === t && w.target === 'JAP' && w.with === 'CHI'), t).toBe(true);
    expect(START_SUBJECTS.some(([a, b]) => a === 'MEN' && b === 'JAP')).toBe(true);
    expect(START_SUBJECTS.some(([a, b]) => a === 'MAL' && b === 'ENG')).toBe(true);
  });

  it('vlastní strom cílů: národní volby s dlouhou cestou, nové volby a stovky cílů', () => {
    for (const t of NEW) {
      const tree = FOCUS_TREES[t], p = t.toLowerCase();
      expect(tree && tree.length, t).toBeGreaterThanOrEqual(300);
      expect(NEW_SPEC[t], t).toBeTruthy();
      expect(WORLD_NEW[t] && WORLD_NEW[t].length, t).toBeGreaterThanOrEqual(16);
      const own = tree.filter((f) => f.id.startsWith(`${p}_`) && f.excl.length && !f.gen && !/_w_|_alt_|_k\d+$/.test(f.id));
      expect(own.length, t).toBeGreaterThanOrEqual(4);
      for (const f of own) expect(FOCUS_BY_ID[`${f.id}4`], f.id).toBeTruthy();   // pod každou národní možností aspoň čtyři cíle
    }
  });
});
