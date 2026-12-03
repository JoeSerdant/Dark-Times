// P19: den a noc v mechanikách (jako v HOI4): tma 0–1 nad provincií nebo mořem podle výšky Slunce v herní hodině.
// Pozemní boj v noci útočí hůř, letectvo může létat ve dne, v noci nebo obojí, v noční námořní bitvě nevzlétnou palubní letouny
// a těžké lodě střílejí hůř. Výpočet je stejný jako stínování mapy (`sun.js`), takže noc na mapě odpovídá noci v boji.
import { getWorld } from './world.js';
import { lonLatOf, sunElevation, nightOf } from './sun.js';

const LL = new WeakMap();   // svět → Float32Array [délka, šířka] podle štítku (provincie i moře), NaN = ještě nespočteno

function lonLat(w, label) {
  let a = LL.get(w);
  if (!a) { a = new Float32Array((w.L + w.S + 2) * 2).fill(NaN); LL.set(w, a); }
  const i = label * 2;
  if (Number.isNaN(a[i])) {
    const rec = label <= w.L ? w.land[label] : w.sea[label - w.L];
    const c = rec && rec.c;
    const [lon, lat] = c ? lonLatOf(c[0], c[1]) : [0, 0];
    a[i] = lon; a[i + 1] = lat;
  }
  return i;
}

/** Tma 0–1 nad provincií nebo mořem (štítek) v herní hodině `tick` (0 = den, 1 = plná noc, mezi tím soumrak). */
export function darkAt(tick, label) {
  const w = getWorld();
  if (!(label > 0) || label > w.L + w.S) return 0;
  const i = lonLat(w, label), a = LL.get(w);
  return nightOf(sunElevation(tick, a[i], a[i + 1]));
}

const shareCache = { day: -1, m: new Map() };

/** Podíl tmy za herní den (průměr 24 hodin dne, do kterého patří `tick`) – pro denní kroky letectva a námořnictva. */
export function darkShare(tick, label) {
  const day = Math.floor(tick / 24);
  if (shareCache.day !== day || shareCache.w !== getWorld()) { shareCache.day = day; shareCache.w = getWorld(); shareCache.m = new Map(); }
  let v = shareCache.m.get(label);
  if (v == null) {
    v = 0;
    for (let h = 0; h < 24; h++) v += darkAt(day * 24 + h + 0.5, label);
    v /= 24;
    shareCache.m.set(label, v);
  }
  return v;
}

/** Podíl tmy za den nad státem (podle provincie jeho hlavního města). */
export function darkShareState(tick, s) {
  const st = getWorld().states[s];
  return st ? darkShare(tick, st.cap) : 0;
}
