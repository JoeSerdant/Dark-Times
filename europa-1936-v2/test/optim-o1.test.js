// O1: optimalizace – rychlejší cesty musí dát přesně stejný výsledek jako původní (pomalý) výpočet.
import { describe, it, expect } from 'vitest';
import { getWorld, createGame, homeSea, seaRoute } from '../src/engine/index.js';
import { Heap } from '../src/engine/army/heap.js';
import { geo } from '../src/engine/army/geo.js';
import { radarCover, FOG } from '../src/engine/fog.js';
import { closedKey, routeBlock } from '../src/engine/nav/canals.js';
import { tradeRoute } from '../src/engine/nav/convoy.js';
import { NAV } from '../src/engine/nav/constants.js';
import { industryOf } from '../src/engine/industry/selectors.js';
import { buildGeometry } from '../src/ui/map/geometry.js';
import { labelGrid, nightGrid, nightGridSlow } from '../src/ui/map/shade.js';
import { boxBlur, seaColor } from '../src/ui/map/relief.js';

/** Původní rozmazání (svislý průchod po sloupcích) jako vzor. */
function boxBlurRef(src, w, h, r) {
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h), k = 1 / (2 * r + 1);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let acc = 0;
    for (let i = -r; i <= r; i++) acc += src[row + Math.min(w - 1, Math.max(0, i))];
    for (let x = 0; x < w; x++) { tmp[row + x] = acc * k; acc += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)]; }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let i = -r; i <= r; i++) acc += tmp[Math.min(h - 1, Math.max(0, i)) * w + x];
    for (let y = 0; y < h; y++) { out[y * w + x] = acc * k; acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; }
  }
  return out;
}

describe('O1: mapa v prohlížeči', () => {
  it('rastr štítků po řádcích = vyhledání provincie v každé buňce', () => {
    const w = getWorld(), g = buildGeometry(w);
    for (const res of [13, 32]) {
      const a = labelGrid(w.frame, g.pick, res, g), b = labelGrid(w.frame, g.pick, res);
      expect(a.w).toBe(b.w); expect(a.h).toBe(b.h);
      let diff = 0;
      for (let i = 0; i < a.cells.length; i++) if (a.cells[i] !== b.cells[i]) diff++;
      expect(diff).toBe(0);
    }
  });

  it('noc rozložená na sloupce a řádky = výpočet v každé buňce', () => {
    const f = getWorld().frame;
    for (const tick of [1, 4000, 30001, 52222]) {
      const a = nightGrid(f, tick), b = nightGridSlow(f, tick);
      let maxd = 0;
      for (let i = 0; i < a.night.length; i++) maxd = Math.max(maxd, Math.abs(a.night[i] - b.night[i]));
      expect(maxd).toBeLessThan(1e-6);
    }
  });

  it('rozmazání po řádcích je bit po bitu stejné; barva moře beze změny tvaru', () => {
    const w = 311, h = 173, a = new Float32Array(w * h);
    let s = 5;
    for (let i = 0; i < a.length; i++) { s = (s * 16807) % 2147483647; a[i] = (s % 1000) / 1000; }
    for (const r of [1, 3, 6]) {
      const n = boxBlur(a, w, h, r), o = boxBlurRef(a, w, h, r);
      expect(Buffer.from(n.buffer).equals(Buffer.from(o.buffer))).toBe(true);
    }
    const c = seaColor(120, 0.4);
    expect(c).toHaveLength(3);
    c.forEach((x) => expect(Number.isFinite(x)).toBe(true));
  });
});

describe('O1: engine', () => {
  it('halda: take a pop vracejí prvky podle klíče', () => {
    const h = new Heap(), keys = [5, 1, 9, 3, 3, 7, 0, 2];
    keys.forEach((k, i) => h.push(k, i));
    const out = [];
    while (h.size > 1) { const v = h.take(); out.push([h.key, v]); }
    out.push(h.pop());
    expect(out.map((x) => x[0])).toEqual([...keys].sort((a, b) => a - b));
    out.forEach(([k, v]) => expect(keys[v]).toBe(k));
  });

  it('dosah radaru z paměti = procházení všech provincií', () => {
    const w = getWorld(), g = geo(w);
    for (const s of [1, 40, 200]) {
      const cap = w.states[s].cap;
      for (const lvl of [1, 3]) {
        const ref = [];
        for (let p = 1; p <= w.L; p++) if (g.distKm(cap, p) <= FOG.RADAR_KM * lvl) ref.push(p);
        expect([...radarCover(w, g, cap, lvl)]).toEqual(ref);
        expect(radarCover(w, g, cap, lvl)).toBe(radarCover(w, g, cap, lvl));
      }
    }
  });

  it('obchodní trasa z paměti = nové hledání po moři', () => {
    const state = createGame({ seed: 7 }), w = getWorld();
    let checked = 0;
    for (let from = 1; from < w.owners.length && checked < 40; from += 3) {
      for (let to = 2; to < w.owners.length && checked < 40; to += 7) {
        if (from === to) continue;
        const r = tradeRoute(state, from, to);
        if (!r.sea) continue;
        const a = homeSea(state, from), b = homeSea(state, to);
        if (a.sea === b.sea) continue;
        const ref = seaRoute(a.sea, new Set([b.sea]), routeBlock(state, [from, to]), NAV.TRADE_MAX_KM);
        expect(r.km).toBe(ref.km);
        expect(r.seas).toEqual([a.sea, ...ref.path]);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(5);
    expect(closedKey(state, [1, 2])).toBe('');   // v míru 1936 je každý průplav otevřený
  });

  it('souhrn průmyslu: linky, stavby a obchod jen dané země ve stejném pořadí', () => {
    const state = createGame({ seed: 7 }), w = getWorld();
    for (let o = 1; o < Math.min(w.owners.length, 30); o++) {
      const sum = industryOf(state, o);
      expect(sum.build).toEqual(state.ind.build.filter((b) => b.o === o));
      expect(sum.trade).toEqual(state.ind.trade.filter((d) => d.from === o || d.to === o));
      const mine = state.ind.lines.filter((l) => l.o === o);
      expect(sum.lines.length).toBeLessThanOrEqual(mine.length);
      expect(sum.lines).toBe(sum.lines);   // rozpis se počítá jednou
      sum.lines.forEach((l) => expect(Number.isFinite(l.perDay)).toBe(true));
    }
  });
});
