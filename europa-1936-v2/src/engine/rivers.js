// P19: velké řeky (jako v HOI4: přechod přes velkou řeku je horší než přes malou). Generovaná mapa zná jen „hranici přes řeku“;
// velké řeky určí vlastní přibližné trasy v `data/world/rivers.js`: hrana, kterou trasa velké řeky protne (říční hrana i tehdy, když
// k ní má trasa blízko), je přechodem přes velkou řeku – i tam, kde generátor řeku na hranici nezaznamenal.
import { getWorld } from './world.js';
import { pxOf } from './sun.js';
import { BIG_RIVERS } from '../data/world/rivers.js';

const NEAR_KM = 25;   // říční hrana, jejíž střed leží tak blízko trasy velké řeky, je velkou řekou i bez protnutí
const K = 65536;
const keyOf = (a, b) => (a < b ? a * K + b : b * K + a);
const CACHE = new WeakMap();

function cross(ax, ay, bx, by, cx, cy, dx, dy) {
  const d1 = (dx - cx) * (ay - cy) - (dy - cy) * (ax - cx), d2 = (dx - cx) * (by - cy) - (dy - cy) * (bx - cx);
  const d3 = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax), d4 = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
  return d1 * d2 < 0 && d3 * d4 < 0;
}

function distSeg(px, py, x1, y1, x2, y2) {
  const vx = x2 - x1, vy = y2 - y1, l2 = vx * vx + vy * vy;
  const t = l2 ? Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / l2)) : 0;
  return [x1 + t * vx, y1 + t * vy];
}

/** Množina klíčů říčních hran (a < b: a·65536 + b), které vedou přes velkou řeku. */
export function bigRiverSet(w = getWorld()) {
  let set = CACHE.get(w);
  if (set) return set;
  set = new Set();
  CACHE.set(w, set);
  const FW = w.frame.w, segs = [];
  for (const r of BIG_RIVERS) {
    const pts = r.pts.map(([lon, lat]) => pxOf(lon, lat));
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      if (Math.abs(x2 - x1) > FW / 2) continue;
      segs.push([x1, y1, x2, y2, Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2)]);
    }
  }
  const M = 40;   // rezerva obálky (pixely, ~100 km)
  for (let p = 1; p <= w.L; p++) {
    w.forLandNeighbors(p, (q, kind) => {
      if (kind === 2 || q < p) return;   // průliv ne
      const a = w.land[p].c, b = w.land[q].c;
      if (!a || !b || Math.abs(a[0] - b[0]) > FW / 2) return;
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      const x0 = Math.min(a[0], b[0]) - M, y0 = Math.min(a[1], b[1]) - M, x1 = Math.max(a[0], b[0]) + M, y1 = Math.max(a[1], b[1]) + M;
      for (const s of segs) {
        if (s[6] < x0 || s[4] > x1 || s[7] < y0 || s[5] > y1) continue;
        let hit = cross(a[0], a[1], b[0], b[1], s[0], s[1], s[2], s[3]);
        if (!hit && kind === 1) { const [nx, ny] = distSeg(mx, my, s[0], s[1], s[2], s[3]); hit = w.kmBetween(mx, my, nx, ny) <= NEAR_KM; }
        if (hit) { set.add(keyOf(p, q)); return; }
      }
    });
  }
  return set;
}

/** Vede hranice provincií `a` a `b` přes velkou řeku? */
export function isBigRiver(a, b) {
  return bigRiverSet().has(keyOf(a, b));
}

/** Druh říční překážky mezi sousedy: 0 žádná, 1 malá řeka, 2 velká řeka (`kind` = druh sousednosti z mapy). */
export function riverKind(a, b, kind) {
  if (kind === 2) return 0;
  if (bigRiverSet().has(keyOf(a, b))) return 2;
  return kind === 1 ? 1 : 0;
}
