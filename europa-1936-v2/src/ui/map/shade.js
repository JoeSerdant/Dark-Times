// Stínové vrstvy mapy nad dlaždicemi (M91): ztmavení mimo dohled (mlha války) a den a noc se světly měst.
// Obě vrstvy jsou malé obrázky přes celý mapový list, které se přepočítají jen při změně (dohled, herní hodina) a každý snímek se jen jednou
// zvětšeně vykreslí (`drawImage` s vyhlazením) – snímek tak nestojí žádné nové vektory (pravidlo 13). Výpočty jsou v čistých funkcích (`fogMask`,
// `nightGrid`) testovatelných v Node; kreslení potřebuje prohlížeč.
import { lonLatOf, sunElevation, nightOf, utcOf } from './sun.js';
import { rasterLabels } from './geometry.js';

export const FOG_RES = 8;          // pixelů světa na buňku masky mlhy
export const FOG_ALPHA = 0.32;     // ztmavení oblastí mimo dohled
export const NIGHT_RES = 28;       // pixelů světa na buňku mřížky noci
export const NIGHT_ALPHA = 0.5;    // nejtmavší noc
export const NIGHT_RGB = [8, 14, 34];

/**
 * Štítky oblastí pro střed každé buňky mřížky (`pick(x, y)` = štítek pod bodem světa). Vrací { w, h, cells }.
 * S geometrií (`geo`) se mřížka rasterizuje po řádcích (`rasterLabels`, O1) – stejný výsledek, desítky ms místo vteřiny.
 */
export function labelGrid(frame, pick, res = FOG_RES, geo = null) {
  const w = Math.ceil(frame.w / res), h = Math.ceil(frame.h / res);
  if (geo) return { w, h, cells: rasterLabels(geo, w, h, res) };
  const cells = new Int32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) cells[y * w + x] = pick((x + 0.5) * res, (y + 0.5) * res);
  return { w, h, cells };
}

/**
 * Maska mlhy: neprůhlednost 0–255 pro každou buňku – pevnina mimo dohled (`land[p]` = 0) a moře mimo dohled (`seas` neobsahuje štítek) se ztmaví,
 * prázdná pevnina za okrajem hrací plochy a jezera ne. `L` = počet provincií, `S` = počet moří.
 */
export function fogMask(grid, land, seas, L, S, alpha = FOG_ALPHA) {
  const out = new Uint8ClampedArray(grid.cells.length), a = Math.round(alpha * 255);
  for (let i = 0; i < grid.cells.length; i++) {
    const l = grid.cells[i];
    if (l >= 1 && l <= L) out[i] = land[l] ? 0 : a;
    else if (l > L && l <= L + S) out[i] = seas && !seas.has(l) ? Math.round(a * 0.7) : 0;
  }
  return out;
}

/** Tma 0–1 v buňkách mřížky noci přes mapový list v herní hodině `tick` (střed buňky → zeměpisné souřadnice → výška Slunce). */
export function nightGrid(frame, tick, res = NIGHT_RES) {
  const w = Math.ceil(frame.w / res), h = Math.ceil(frame.h / res), out = new Float32Array(w * h);
  // O1: zeměpisná délka závisí jen na sloupci a šířka jen na řádku (Mercator) – goniometrie se spočítá po sloupcích a řádcích,
  // v buňce zbývá jen součin a arkussinus; výsledek je stejný jako `sunElevation(tick, lon, lat)` buňku po buňce.
  const { day, utc } = utcOf(tick), RAD = Math.PI / 180;
  const dec = -23.44 * Math.cos((2 * Math.PI * (day + 10)) / 365) * RAD, sd = Math.sin(dec), cd = Math.cos(dec);
  const cha = new Float64Array(w);
  for (let x = 0; x < w; x++) { const lon = lonLatOf((x + 0.5) * res, 0.5 * res)[0]; cha[x] = Math.cos(((utc + lon / 15 - 12) * 15) * RAD); }
  for (let y = 0; y < h; y++) {
    const f = lonLatOf(0.5 * res, (y + 0.5) * res)[1] * RAD, a = Math.sin(f) * sd, b = Math.cos(f) * cd, row = y * w;
    for (let x = 0; x < w; x++) out[row + x] = nightOf(Math.asin(a + b * cha[x]) / RAD);
  }
  return { w, h, night: out };
}

/** Původní výpočet noci buňku po buňce (pro test shody s `nightGrid`). */
export function nightGridSlow(frame, tick, res = NIGHT_RES) {
  const w = Math.ceil(frame.w / res), h = Math.ceil(frame.h / res), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [lon, lat] = lonLatOf((x + 0.5) * res, (y + 0.5) * res);
    out[y * w + x] = nightOf(sunElevation(tick, lon, lat));
  }
  return { w, h, night: out };
}

/**
 * O4: buňky masky, které ve výřezu světa `view` něco ztmaví – obdélník [x0, y0, x1, y1) v buňkách (s okrajem 2 buněk nulové masky),
 * nebo null, když je ve výřezu všude nula. Vrstva se pak kreslí jen přes tento obdélník: mimo něj by zvětšený obrázek měl nulovou
 * neprůhlednost (vyhlazení míchá jen sousední buňky), takže vzhled zůstane stejný.
 */
export function activeCells(alpha, w, h, view, res) {
  const M = 2;
  const cx0 = Math.max(0, Math.floor(view[0] / res) - M), cy0 = Math.max(0, Math.floor(view[1] / res) - M);
  const cx1 = Math.min(w, Math.ceil(view[2] / res) + M), cy1 = Math.min(h, Math.ceil(view[3] / res) + M);
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  for (let y = cy0; y < cy1; y++) {
    const row = y * w;
    let a = -1, b = -1;
    for (let x = cx0; x < cx1; x++) if (alpha[row + x]) { a = x; break; }
    if (a < 0) continue;
    for (let x = cx1 - 1; x >= a; x--) if (alpha[row + x]) { b = x; break; }
    if (a < x0) x0 = a;
    if (b > x1) x1 = b;
    if (y < y0) y0 = y;
    y1 = y;
  }
  if (x1 < 0) return null;
  return [Math.max(0, x0 - M), Math.max(0, y0 - M), Math.min(w, x1 + 1 + M), Math.min(h, y1 + 1 + M)];
}

/** Vrstva mlhy války a noci pro renderer. */
export class ShadeLayer {
  constructor(world, geo) {
    this.world = world;
    this.geo = geo;
    this.grid = null;          // štítky buněk mlhy (líně, rasterizace po řádcích)
    this.fogCanvas = null;
    this.fogKey = null;        // poslední maska dohledu (objekt z `visibleLand`)
    this.fogAt = 0;            // kdy se maska naposledy přepočítala (ms) – nejvýš dvakrát za sekundu
    this.nightCanvas = null;
    this.nightHour = -1;
    this.night = 0;            // průměrná tma na mapě
    this.nightMax = 0;         // nejtmavší místo (0 = všude den, vrstva se nekreslí)
    this.nightData = null;
    this.glow = null;          // předkreslená záře světel města
  }

  /** Přepočítá masku mlhy, když se změnil dohled (nejvýš jednou za 500 ms). `land` = Uint8Array z `visibleLand`, `seas` = Set z `visibleSeas`. */
  updateFog(land, seas, now) {
    if (land === this.fogKey && this.fogCanvas) return false;
    if (this.fogCanvas && now - this.fogAt < 500) return false;
    if (!this.grid) this.grid = labelGrid(this.world.frame, this.geo.pick, FOG_RES, this.geo);
    const { w, h } = this.grid;
    const mask = fogMask(this.grid, land, seas, this.world.L, this.world.S);
    if (!this.fogCanvas) { this.fogCanvas = document.createElement('canvas'); this.fogCanvas.width = w; this.fogCanvas.height = h; }
    const c = this.fogCanvas.getContext('2d');
    const img = c.createImageData(w, h);
    for (let i = 0; i < mask.length; i++) { img.data[i * 4] = 6; img.data[i * 4 + 1] = 10; img.data[i * 4 + 2] = 18; img.data[i * 4 + 3] = mask[i]; }
    c.putImageData(img, 0, 0);
    this.fogAlpha = mask;   // O4: pro ořez kreslení na ztmavené buňky
    this.fogVer = (this.fogVer || 0) + 1;   // O4: mlha je součástí podkladu mapy – nová maska ho zneplatní
    this.fogKey = land; this.fogAt = now;
    return true;
  }

  /** Přepočítá obrázek noci pro herní hodinu (jen při změně hodiny). */
  updateNight(tick) {
    if (tick === this.nightHour && this.nightCanvas) return false;
    const g = nightGrid(this.world.frame, tick, NIGHT_RES);
    if (!this.nightCanvas) { this.nightCanvas = document.createElement('canvas'); this.nightCanvas.width = g.w; this.nightCanvas.height = g.h; }
    const c = this.nightCanvas.getContext('2d');
    const img = c.createImageData(g.w, g.h);
    const al = new Uint8Array(g.night.length);
    let sum = 0, max = 0;
    for (let i = 0; i < g.night.length; i++) {
      const a = g.night[i];
      sum += a; if (a > max) max = a;
      al[i] = Math.max(0, Math.min(255, Math.round(a * NIGHT_ALPHA * 255)));
      img.data[i * 4] = NIGHT_RGB[0]; img.data[i * 4 + 1] = NIGHT_RGB[1]; img.data[i * 4 + 2] = NIGHT_RGB[2]; img.data[i * 4 + 3] = al[i];
    }
    this.nightAlpha = al;   // O4: pro ořez kreslení na tmavé buňky
    c.putImageData(img, 0, 0);
    this.night = sum / g.night.length;
    this.nightMax = max;
    this.nightData = g;
    this.nightHour = tick;
    return true;
  }

  /** Tma 0–1 v bodě světa (z poslední mřížky, nejbližší buňka). */
  nightAt(x, y) {
    const g = this.nightData;
    if (!g) return 0;
    const cx = Math.min(g.w - 1, Math.max(0, Math.floor(x / NIGHT_RES))), cy = Math.min(g.h - 1, Math.max(0, Math.floor(y / NIGHT_RES)));
    return g.night[cy * g.w + cx];
  }

  /** Vykreslí masku (mlhu nebo noc, `res` pixelů světa na buňku) přes mapový list; `ctx` má nastavenou transformaci světa. */
  drawWorld(ctx, canvas, res, alpha = null, view = null) {
    if (!canvas) return;
    ctx.imageSmoothingEnabled = true;
    if (!alpha || !view) { ctx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, canvas.width * res, canvas.height * res); return; }
    // O4: jen obdélník buněk, které ve výřezu něco ztmaví (ve dne nebo bez mlhy ve výřezu se nekreslí nic)
    const r = activeCells(alpha, canvas.width, canvas.height, view, res);
    if (!r) return;
    const [x0, y0, x1, y1] = r;
    ctx.drawImage(canvas, x0, y0, x1 - x0, y1 - y0, x0 * res, y0 * res, (x1 - x0) * res, (y1 - y0) * res);
  }

  /** Předkreslená záře světel města (jednou). */
  glowSprite() {
    if (this.glow) return this.glow;
    const S = 32, cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const c = cv.getContext('2d');
    const g = c.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    g.addColorStop(0, 'rgba(255,236,170,0.95)');
    g.addColorStop(0.25, 'rgba(255,206,110,0.55)');
    g.addColorStop(1, 'rgba(255,180,80,0)');
    c.fillStyle = g; c.fillRect(0, 0, S, S);
    this.glow = cv;
    return cv;
  }
}
