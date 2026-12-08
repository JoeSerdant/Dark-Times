// Ikony aplikace (1.0): vlastní kresba – zeměkoule s poledníky a rudá šipka útoku (jako na mapě hry); verze lite má pod koulí nápis LITE
// složený z obdélníků (bez písma, aby výsledek nezávisel na fontech systému). Výstup do `public/`: SVG pro favicon a PNG pro manifest a iOS.
// Použití: npm run icons (výsledné soubory se commitují, build je jen kopíruje).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public');

const INK = '#0a1118', INK2 = '#16222d', BRASS = '#d6b55c', BRASS_LO = '#8d7638', RED = '#b8382c', RED_HI = '#d9573f';

/** Zeměkoule se středem (cx, cy) a poloměrem r. */
function globe(cx, cy, r) {
  const k = r / 170, lat = (d) => Math.sqrt(r * r - d * d);
  const inner = [
    `<ellipse cx="${cx}" cy="${cy}" rx="${70 * k}" ry="${r}"/>`,
    `<ellipse cx="${cx}" cy="${cy}" rx="${135 * k}" ry="${r}"/>`,
    `<line x1="${cx}" y1="${cy - r}" x2="${cx}" y2="${cy + r}"/>`,
    `<line x1="${cx - r}" y1="${cy}" x2="${cx + r}" y2="${cy}"/>`,
    ...[-1, 1].map((s) => `<line x1="${cx - lat(85 * k)}" y1="${cy + s * 85 * k}" x2="${cx + lat(85 * k)}" y2="${cy + s * 85 * k}"/>`),
  ].join('');
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${INK2}"/>`
    + `<g fill="none" stroke="${BRASS_LO}" stroke-width="${8 * k}">${inner}</g>`
    + `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${BRASS}" stroke-width="${14 * k}"/>`;
}

/** Šipka útoku přes kouli (souřadnice pro kouli o poloměru 170 se středem 256, 256; posun a měřítko přes transform). */
function arrow() {
  const body = 'M110 392 Q210 250 338 196';
  const head = '402,169 359,247 317,145';
  return `<path d="${body}" fill="none" stroke="${INK}" stroke-width="62"/>`
    + `<polygon points="${head}" fill="${INK}" stroke="${INK}" stroke-width="16" stroke-linejoin="round"/>`
    + `<path d="${body}" fill="none" stroke="${RED}" stroke-width="46"/>`
    + `<path d="M118 376 Q212 248 330 200" fill="none" stroke="${RED_HI}" stroke-width="8" stroke-linecap="round" opacity="0.7"/>`
    + `<polygon points="${head}" fill="${RED}"/>`;
}

/** Nápis LITE z obdélníků, střed dole. */
function liteWord(cy) {
  const h = 50, s = 14, w = 36, gap = 16, x0 = 256 - (w + s + w + w + 3 * gap) / 2, y = cy - h / 2;
  const r = (x, yy, ww, hh) => `<rect x="${x}" y="${yy}" width="${ww}" height="${hh}"/>`;
  let x = x0;
  const L = r(x, y, s, h) + r(x, y + h - s, w, s); x += w + gap;
  const I = r(x, y, s, h); x += s + gap;
  const T = r(x, y, w, s) + r(x + (w - s) / 2, y, s, h); x += w + gap;
  const E = r(x, y, s, h) + r(x, y, w, s) + r(x, y + (h - s) / 2, w - 6, s) + r(x, y + h - s, w, s);
  return `<g fill="${BRASS}">${L}${I}${T}${E}</g>`;
}

/** Obsah ikony (512 × 512) bez pozadí. */
function art(lite) {
  if (!lite) return globe(256, 256, 170) + arrow();
  // lite: menší koule výš, pod ní nápis
  return `<g transform="translate(256 226) scale(0.82) translate(-256 -256)">${globe(256, 256, 170)}${arrow()}</g>` + liteWord(448);
}

/** Celé SVG: `shape` = 'round' (zaoblený čtverec), 'full' (celoplošné pozadí pro maskovatelnou a iOS ikonu); `scale` zmenší obsah (bezpečná zóna). */
function svg(lite, shape = 'round', scale = 1) {
  const bg = lite ? '#0f2536' : INK;
  const back = shape === 'round'
    ? `<rect width="512" height="512" rx="104" fill="${bg}"/>`
    : `<rect width="512" height="512" fill="${bg}"/>`;
  const glow = `<radialGradient id="g" cx="50%" cy="42%" r="60%"><stop offset="0" stop-color="#ffffff" stop-opacity="0.10"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>`;
  const body = scale === 1 ? art(lite) : `<g transform="translate(256 256) scale(${scale}) translate(-256 -256)">${art(lite)}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><defs>${glow}</defs>${back}`
    + `<rect width="512" height="512" ${shape === 'round' ? 'rx="104"' : ''} fill="url(#g)"/>${body}</svg>`;
}

const png = (text, size) => new Resvg(text, { fitTo: { mode: 'width', value: size } }).render().asPng();

export const ICONS = [
  ['icon.svg', false, 'round', 1, 0],
  ['icon-192.png', false, 'round', 1, 192],
  ['icon-512.png', false, 'round', 1, 512],
  ['icon-maskable.png', false, 'full', 0.78, 512],
  ['apple-touch-icon.png', false, 'full', 0.88, 180],
  ['lite-192.png', true, 'round', 1, 192],
  ['lite-512.png', true, 'round', 1, 512],
  ['lite-maskable.png', true, 'full', 0.78, 512],
  ['lite-apple-touch-icon.png', true, 'full', 0.88, 180],
];

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  for (const [name, lite, shape, scale, size] of ICONS) {
    const text = svg(lite, shape, scale);
    fs.writeFileSync(path.join(OUT, name), size ? png(text, size) : text);
  }
  console.log(`ikony: ${ICONS.map(([n]) => n).join(', ')}`);
}
