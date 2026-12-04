// P25: hranice r. 1936 po skutečných provinciích (Natural Earth admin 1) místo hrubých obdélníků – Čína a její kliky, Tuva,
// Newfoundland, Aden, Královec, Bukovina, Podkarpatská Rus, Volyň a Halič.
import { describe, it, expect } from 'vitest';
import { getWorld } from '../src/engine/index.js';
import { pxOf } from '../src/engine/sun.js';
import { decodeArcs, ringToPoints } from '../src/engine/worldCore.js';
import raw from '../src/data/world.json';

const W = getWorld();
const tagOf = (p) => W.owners[W.provOwner0[p]].tag;

const arcs = decodeArcs(raw);

/** Provincie, v jejímž obrysu leží bod (lon, lat) (sudo-liché pravidlo přes všechny okruhy). */
function provAt(lon, lat) {
  const [x, y] = pxOf(lon, lat);
  for (let p = 1; p <= W.L; p++) {
    const b = W.land[p].b;
    if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue;
    let inside = false;
    for (const ring of raw.rings[p]) {
      const P = ringToPoints(arcs, ring);
      for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
        if ((P[i + 1] > y) !== (P[j + 1] > y) && x < ((P[j] - P[i]) * (y - P[i + 1])) / (P[j + 1] - P[i + 1]) + P[i]) inside = !inside;
      }
    }
    if (inside) return p;
  }
  return 0;
}

describe('P25: mapa r. 1936 po skutečných hranicích', () => {
  it('města leží v zemi, která je v r. 1936 držela', () => {
    const CASES = [
      ['PRC', 109.0, 36.7],   // Pao-an / Jen-an
      ['SHX', 112.55, 37.87], // Tchaj-jüan
      ['SHX', 111.7, 40.8],   // Kuej-chua (Suej-jüan)
      ['MEN', 115.9, 43.9],   // Si-lin-kuo-le
      ['MAN', 117.9, 41.0],   // Čcheng-te (Žehol)
      ['MAN', 119.8, 49.2],   // Chajlar (Chulun-buir)
      ['MAN', 123.4, 41.8],   // Mukden
      ['XSM', 101.8, 36.6],   // Si-ning
      ['XSM', 100.4, 38.9],   // Čang-je (chodba Che-si)
      ['CHI', 103.8, 36.05],  // Lan-čou
      ['CHI', 108.9, 34.3],   // Si-an
      ['CHI', 104.1, 30.7],   // Čcheng-tu
      ['SIK', 87.6, 43.8],    // Urumči
      ['TIB', 91.1, 29.7],    // Lhasa
      ['YUN', 102.7, 25.0],   // Kchun-ming
      ['GXC', 108.3, 22.8],   // Nan-ning
      ['TAN', 94.45, 51.7],   // Kyzyl
      ['ENG', -52.7, 47.6],   // St. John's
      ['ENG', 44.9, 13.1],    // Lahedž (protektorát Aden)
      ['GER', 20.5, 54.7],    // Královec
      ['ROM', 25.9, 48.3],    // Černovice
      ['CZE', 22.3, 48.6],    // Užhorod
      ['POL', 24.0, 49.8],    // Lvov
      ['POL', 26.25, 50.6],   // Rovno
      ['SOV', 30.5, 50.45],   // Kyjev
    ];
    for (const [tag, lon, lat] of CASES) { const p = provAt(lon, lat); expect(p, `${tag} ${lon},${lat}`).toBeGreaterThan(0); expect(tagOf(p), `${tag} ${lon},${lat}`).toBe(tag); }
  });

  it('hlavní města rozdělené Číny leží na vlastním území', () => {
    for (const t of ['CHI', 'PRC', 'MAN', 'MEN', 'SHX', 'XSM', 'SIK', 'TIB', 'YUN', 'GXC', 'TAN']) {
      const o = W.ownerIdx[t];
      expect(o, t).toBeGreaterThan(0);
      expect(W.provOwner0[W.owners[o].cap], t).toBe(o);
    }
  });

  it('komunistická Čína už není obdélník: území vyplní jen část svého ohraničujícího obdélníku', () => {
    const o = W.ownerIdx.PRC;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, km2 = 0, n = 0;
    for (let p = 1; p <= W.L; p++) {
      if (W.provOwner0[p] !== o) continue;
      const b = W.land[p].b;
      x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]);
      km2 += W.land[p].a; n++;
    }
    const k = W.frame.km * Math.cos((36.8 * Math.PI) / 180);   // km na pixel v šířce Šen-si
    const fill = km2 / ((x1 - x0) * (y1 - y0) * k * k);
    expect(n).toBeGreaterThanOrEqual(2);
    expect(fill).toBeLessThan(0.8);
  });
});
