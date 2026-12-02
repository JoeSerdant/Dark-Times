// Počasí a roční období (M43, P16). Čistá funkce z hodiny hry a strategického regionu, bez uloženého stavu.
//  `weatherIn(měsíc, podnebí)` – dlouhodobý průměr (mráz, bláto, vedro podle měsíce), jak ho znal M43.
//  `weatherAt(hodina, provincie)` – P16: skutečné denní počasí regionu jako v HOI4. Fronty srážek putují od západu k východu
//  (hladký šum v prostoru a čase), teplota kolísá kolem průměru roku; z toho déšť, bouře, sněžení, vánice a písečné bouře
//  a z posledních dní bláto a sníh na zemi. Stejný den a region = týž objekt (mezipaměť), výsledek nezávisí na pořadí dotazů.
import { getWorld } from './world.js';
import { dateOfHour, START_UTC } from './time.js';
import { WX_RAIN, WX_SAND, WX_TYPES, WX } from '../data/world/weather.js';

// [průměrná roční teplota °C, rozkmit]
const CLIMATE_T = {
  oceanic: [10, 6], temperate: [9, 10], continental: [6, 15], subarctic: [0, 15], arctic: [-8, 14],
  mediterranean: [17, 8], steppe: [8, 16], semiarid: [18, 10], desert: [22, 10], alpine: [2, 10],
  // W1: tropy (vedro bez mrazu; monzun = bláto v období dešťů červen–září) a jižní polokoule (přípona _s = roční období obráceně)
  tropical: [26, 1.5], monsoon: [27, 3],
};
const MUDDY = new Set(['oceanic', 'temperate', 'continental', 'steppe']);
const MONSOON_MUD = [6, 7, 8, 9];
const clamp01 = (v) => Math.max(0, Math.min(1, v));

export const WEATHER = { ATK: 0.12, SPD: 0.35, ORG: 0.4, ATTR: 1 };   // největší účinky mrazu (násobí se silou 0–1)

const cache = [];   // [měsíc][podnebí] → počasí (F2: bez skládání textového klíče při každém dotazu)

/** Dlouhodobý průměr podnebí `climate` v měsíci `month` (1–12): { t, cold, mud, heat, atk, spd, org, label }. */
export function weatherIn(month, climate) {
  const byClim = cache[month] || (cache[month] = Object.create(null));
  let r = byClim[climate];
  if (r) return r;
  const south = climate.endsWith('_s'), base = south ? climate.slice(0, -2) : climate;
  const [mean, amp] = CLIMATE_T[base] || CLIMATE_T.temperate;
  const t = mean - (south ? -amp : amp) * Math.cos((2 * Math.PI * (month - 1)) / 12);
  const cold = clamp01(-t / 12);
  const mud = base === 'monsoon' ? (MONSOON_MUD.includes(month) ? 0.5 : 0) : MUDDY.has(base) && t > 0 && t < 12 && [3, 4, 10, 11].includes(month) ? 0.6 : 0;
  const heat = clamp01((t - 28) / 8);
  r = {
    t: Math.round(t * 10) / 10, cold, mud, heat,
    atk: WEATHER.ATK * cold + 0.05 * mud + 0.04 * heat,
    spd: WEATHER.SPD * cold + 0.25 * mud + 0.1 * heat,
    org: WEATHER.ORG * cold + 0.15 * mud + 0.1 * heat,
    label: cold > 0.5 ? 'mráz' : cold > 0.1 ? 'chladno' : mud ? 'bláto' : heat > 0.2 ? 'vedro' : 'mírné',
  };
  byClim[climate] = r;
  return r;
}

let climOf = null;
/** Podnebí provincie `p` (z regionu světa). */
export function climateOfProv(p) {
  const w = getWorld();
  if (!climOf || climOf.w !== w) climOf = { w, arr: new Array(w.L + 1) };
  let c = climOf.arr[p];
  if (!c) { c = w.regions[w.region[p] - 1][1]; climOf.arr[p] = c; }
  return c;
}

// ---- P16: denní počasí -----------------------------------------------------------------------------------------------------

/** Těžiště regionů (přes šev mapy), podnebí a rozměry šumu; jednou na svět. */
let G = null;
function geo() {
  const w = getWorld();
  if (G && G.w === w) return G;
  const n = w.regions.length, FW = w.frame.w;
  const cx = new Float64Array(n + 1), cy = new Float64Array(n + 1), ca = new Float64Array(n + 1), ref = new Float64Array(n + 1).fill(NaN);
  for (let p = 1; p <= w.L; p++) {
    const r = w.region[p], c = w.land[p].c;
    if (!r || !c) continue;
    const a = Math.max(1, w.area[p]);
    if (Number.isNaN(ref[r])) ref[r] = c[0];
    cx[r] += (ref[r] + w.wrapDx(c[0] - ref[r])) * a; cy[r] += c[1] * a; ca[r] += a;
  }
  for (let r = 1; r <= n; r++) if (ca[r]) { cx[r] = (((cx[r] / ca[r]) % FW) + FW) % FW; cy[r] /= ca[r]; }
  const clim = [''], base = [''], south = [false];
  for (let r = 1; r <= n; r++) {
    const c = w.regions[r - 1][1], s = c.endsWith('_s');
    clim.push(c); south.push(s); base.push(s ? c.slice(0, -2) : c);
  }
  const nx1 = Math.max(4, Math.round(FW / WX.CELL)), nx2 = Math.max(4, Math.round(FW / WX.CELL2));
  G = { w, n, FW, cx, cy, clim, base, south, nx1, nx2, s1: FW / nx1, s2: FW / nx2, raw: new Map(), days: new Map(), cal: new Map() };
  return G;
}

function h3(x, y, z, salt) {
  let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(z | 0, 0x1b873593) ^ Math.imul(salt | 0, 0x5bd1e995);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
const sm = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
/** Hladký šum 0–1 v (x, y, z); ve směru x se opakuje po `nx` buňkách (mapa dokola). */
function vnoise(x, y, z, nx, salt) {
  const x0 = Math.floor(x), y0 = Math.floor(y), z0 = Math.floor(z);
  const fx = sm(x - x0), fy = sm(y - y0), fz = sm(z - z0);
  const X0 = ((x0 % nx) + nx) % nx, X1 = (X0 + 1) % nx;
  const c = (X, Y, Z) => h3(X, Y, Z, salt);
  const a = lerp(lerp(c(X0, y0, z0), c(X1, y0, z0), fx), lerp(c(X0, y0 + 1, z0), c(X1, y0 + 1, z0), fx), fy);
  const b = lerp(lerp(c(X0, y0, z0 + 1), c(X1, y0, z0 + 1), fx), lerp(c(X0, y0 + 1, z0 + 1), c(X1, y0 + 1, z0 + 1), fx), fy);
  return lerp(a, b, fz);
}
/** Dvě vrstvy šumu: velké fronty a drobnější přeháňky (`d` = den, souřadnice už posunuté o putování front). */
const field = (g, x, y, d, salt) => 0.65 * vnoise(x / g.s1, y / g.s1, d / WX.TIME, g.nx1, salt) + 0.35 * vnoise(x / g.s2, y / g.s2, d / WX.TIME2, g.nx2, salt + 7);

let CDF = null;
/** Převod hodnoty šumu na rovnoměrné rozdělení 0–1 (podle pevného vzorku), aby pravděpodobnosti v tabulkách platily. */
function uni(v) {
  if (!CDF) {
    const a = new Float64Array(4096);
    for (let i = 0; i < a.length; i++) {
      a[i] = 0.65 * vnoise(h3(i, 1, 2, 3) * 97, h3(i, 4, 5, 6) * 61, h3(i, 7, 8, 9) * 53, 1 << 20, 11) + 0.35 * vnoise(h3(i, 2, 3, 4) * 97, h3(i, 5, 6, 7) * 61, h3(i, 8, 9, 1) * 53, 1 << 20, 12);
    }
    CDF = a.sort();
  }
  let lo = 0, hi = CDF.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (CDF[m] < v) lo = m + 1; else hi = m; }
  return lo / CDF.length;
}

/** Kalendář dne hry: { m (1–12), doy (0–365) }. */
function calOf(g, d) {
  let c = g.cal.get(d);
  if (!c) {
    const x = dateOfHour(d * 24);
    c = { m: x.month, doy: Math.floor((START_UTC + d * 86400000 - Date.UTC(x.year, 0, 1)) / 86400000) };
    g.cal.set(d, c);
    if (g.cal.size > 400) g.cal.delete(g.cal.keys().next().value);
  }
  return c;
}

/** Průměrná teplota podnebí v den roku (plynule, bez skoků na přelomu měsíců). */
function meanT(base, south, doy) {
  const [mean, amp] = CLIMATE_T[base] || CLIMATE_T.temperate;
  return mean - (south ? -amp : amp) * Math.cos((2 * Math.PI * (doy - 15)) / 365);
}

/** Syrové počasí regionu `r` v den `d`: { T (°C), Tm (průměr), w (druh), i (síla srážek 0–1) }. */
function rawAt(g, d, r) {
  let a = g.raw.get(d);
  if (!a) {
    a = new Array(g.n + 1);
    g.raw.set(d, a);
    if (g.raw.size > 96) g.raw.delete(g.raw.keys().next().value);
  }
  let x = a[r];
  if (x) return x;
  const { m, doy } = calOf(g, d);
  const base = g.base[r], south = g.south[r], mi = south ? (m + 5) % 12 : m - 1;
  const xs = (((g.cx[r] - WX.DRIFT * d) % g.FW) + g.FW) % g.FW, y = g.cy[r];
  const Tm = meanT(base, south, doy);
  const T = Tm + (uni(field(g, xs, y, d, 101)) - 0.5) * 2 * WX.ANOM;
  const chance = (WX_RAIN[base] || WX_RAIN.temperate)[mi];
  const u = uni(field(g, xs, y, d, 202));
  let w = 'clear', i = 0;
  if (u > 1 - chance) {
    i = (u - (1 - chance)) / chance;
    w = T <= 0 ? (i > WX.BLIZZARD && T < -3 ? 'blizzard' : 'snow') : i > WX.HEAVY ? 'storm' : 'rain';
  } else if (WX_SAND[base] && T > 10 && uni(field(g, xs * 1.7, y * 1.7, d * 2, 303)) > 1 - WX_SAND[base][mi]) w = 'sand';
  x = { T, Tm, w, i, m };
  a[r] = x;
  return x;
}

const MUD_RAIN = { rain: [0.2, 0.3], storm: [0.5, 0.4], snow: [0.15, 0], blizzard: [0.15, 0] };
const SNOW_FALL = { snow: [0.12, 0.18], blizzard: [0.35, 0] };

/** Počasí regionu `r` v den `d` (s blátem a sněhem z posledních dní a účinky). */
function dayAt(g, d, r) {
  let arr = g.days.get(d);
  if (!arr) {
    arr = new Array(g.n + 1);
    g.days.set(d, arr);
    if (g.days.size > 8) g.days.delete(g.days.keys().next().value);
  }
  if (arr[r]) return arr[r];
  const x0 = rawAt(g, d, r), T = x0.T, base = g.base[r];
  // bláto: srážky posledních 10 dní (v teple půda rychleji schne); zamrzlá půda bláto nemá
  let mud = 0;
  if (T > -1) {
    const dry = T > 18 ? 0.35 : T > 12 ? 0.55 : T > 5 ? 0.75 : 0.85;
    let s = 0, f = 1;
    for (let k = 0; k < 10; k++, f *= dry) {
      const c = MUD_RAIN[rawAt(g, d - k, r).w];
      if (c) s += f * (c[0] + c[1] * rawAt(g, d - k, r).i);
    }
    mud = s * WX.MUD_K;
    if (MUDDY.has(base) && x0.Tm > 0 && x0.Tm < 12 && [3, 4, 10, 11].includes(x0.m)) mud += WX.MUD_SEASON;
    mud = clamp01(mud);
  }
  // sníh na zemi: napadaný sníh posledních tří týdnů (v mrazu taje pomalu) a trvalá zimní pokrývka chladných krajů
  let snow = 0;
  if (T < 8) {
    const melt = T < -2 ? 0.97 : T < 3 ? 0.85 : 0.5;
    let s = 0, f = 1;
    for (let k = 0; k < 20; k++, f *= melt) {
      const c = SNOW_FALL[rawAt(g, d - k, r).w];
      if (c) s += f * (c[0] + c[1] * rawAt(g, d - k, r).i);
    }
    snow = clamp01(s + (T < 3 ? clamp01((-x0.Tm - 4) / 12) : 0));
  }
  const E = WX_TYPES[x0.w], GR = WX.GROUND, CAP = WX.CAP;
  const cold = clamp01(-T / 12), heat = clamp01((T - 28) / 8);
  const label = x0.w !== 'clear' ? E.n : cold > 0.5 ? 'mráz' : cold > 0.1 ? 'chladno' : heat > 0.2 ? 'vedro' : 'jasno';
  const res = {
    t: Math.round(T * 10) / 10, w: x0.w, i: x0.i, cold, mud, snow, heat, label,
    ground: snow > 0.15 ? 'sníh' : mud > 0.15 ? 'bláto' : T <= -1 ? 'zamrzlá půda' : '',
    atk: Math.min(CAP.atk, WX.COLD_ATK * cold + 0.04 * heat + E.atk + GR.mudAtk * mud + GR.snowAtk * snow),
    spd: Math.min(CAP.spd, WX.COLD_SPD * cold + 0.1 * heat + E.spd + GR.mudSpd * mud + GR.snowSpd * snow),
    org: Math.min(CAP.org, WX.COLD_ORG * cold + 0.1 * heat + E.org + GR.mudOrg * mud + GR.snowOrg * snow),
    air: E.air * (1 - 0.25 * cold),
    attr: WEATHER.ATTR * cold + 0.5 * heat + E.attr,
  };
  // P17: zimní část postihů (mráz, sníh na zemi, sněžení a vánice) – tu tlumí velitel se zimní zkušeností
  const Ew = x0.w === 'snow' || x0.w === 'blizzard' ? E : WX_TYPES.clear;
  res.watk = Math.min(res.atk, WX.COLD_ATK * cold + Ew.atk + GR.snowAtk * snow);
  res.wspd = Math.min(res.spd, WX.COLD_SPD * cold + Ew.spd + GR.snowSpd * snow);
  res.worg = Math.min(res.org, WX.COLD_ORG * cold + Ew.org + GR.snowOrg * snow);
  res.wattr = WEATHER.ATTR * cold + Ew.attr;
  arr[r] = res;
  return res;
}

let lastDay = NaN, lastArr = null, lastG = null;   // F2: systémy se ptají tisíckrát za hodinu – rychlá cesta pro tentýž den
/**
 * Počasí v provincii `p` v hodině `tick` (počasí jejího strategického regionu): { t, w, i, cold, mud, snow, heat, label, ground,
 * atk (postih útoku), spd (postih rychlosti), org (zpomalení obnovy organizace), air (násobek účinnosti letectva), attr (navýšení opotřebení),
 * watk/wspd/worg/wattr (z toho zimní část, P17) }.
 */
export function weatherAt(tick, p) {
  const g = geo(), d = Math.floor(tick / 24), r = g.w.region[p];
  if (d !== lastDay || g !== lastG) { lastDay = d; lastG = g; lastArr = null; }
  const hit = lastArr && lastArr[r];
  if (hit) return hit;
  const res = dayAt(g, d, r);
  lastArr = g.days.get(d);
  return res;
}

/** Počasí nad státem `s` (podle jeho hlavní provincie) – pro letectvo. */
export const weatherOverState = (tick, s) => weatherAt(tick, getWorld().states[s].cap);
