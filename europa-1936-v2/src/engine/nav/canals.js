// P19: průplavy (Suez, Panama) jako v HOI4: námořní spojení dvou oblastí, které je uzavřené pro nepřátele toho, kdo průplav ovládá
// (drží provincii u obou moří) nebo jeho pána. Uzavření platí pro trasy flotil, lodní přepravy i obchodu.
import { getWorld } from '../world.js';
import { CANALS } from '../../data/world/rivers.js';
import { atWar } from '../army/war.js';

const CACHE = new WeakMap();

/** Průplavy světa: [{ n, a, b (štítky moří), p (provincie u obou moří – kdo je drží, ovládá průplav) }]. */
export function canalsOf(w = getWorld()) {
  let out = CACHE.get(w);
  if (out) return out;
  const byName = new Map();
  for (let s = 1; s <= w.S; s++) if (w.sea[s]) byName.set(w.sea[s].n, w.L + s);
  const coastOf = (l) => { const s = l - w.L, set = new Set(); for (let k = w.seaCoast.start[s]; k < w.seaCoast.start[s + 1]; k++) set.add(w.seaCoast.to[k]); return set; };
  out = [];
  for (const c of CANALS) {
    const a = byName.get(c.a), b = byName.get(c.b);
    if (!a || !b) continue;
    const ca = coastOf(a), cb = coastOf(b);
    let p = [...ca].filter((x) => cb.has(x));
    if (!p.length) p = [...ca, ...cb];   // žádná provincie u obou moří: rozhoduje pobřeží obou oblastí
    out.push({ n: c.n, a, b, p: p.sort((x, y) => x - y) });
  }
  CACHE.set(w, out);
  return out;
}

/** Kdo průplav ovládá (země, která drží první z jeho provincií; 0 = nikdo). */
export const canalHolder = (state, c) => (c.p.length ? state.ctrl[c.p[0]] || 0 : 0);

/** Je průplav `c` pro zemi `o` uzavřený? (Země válčí s tím, kdo průplav ovládá.) */
export function canalClosed(state, o, c) {
  const h = canalHolder(state, c);
  if (!h || h === o || !state.mil) return false;
  const lord = state.dip && state.dip.sub ? state.dip.sub[h] || 0 : 0;   // průplav loutky střeží i její pán (Egypt a Británie)
  return atWar(state.mil, o, h) || (!!lord && lord !== o && atWar(state.mil, o, lord));
}

/** O1: klíč uzavřených průplavů pro země `owners` (pořadí průplavů; prázdný = žádný) – trasa bez `extra` závisí jen na něm. */
export function closedKey(state, owners) {
  const list = Array.isArray(owners) ? owners : [owners];
  let k = '';
  canalsOf().forEach((c, i) => { if (list.some((o) => canalClosed(state, o, c))) k += `${i},`; });
  return k;
}

/**
 * Predikát pro `seaRoute` (štítek cíle, štítek odkud): zakáže průplavy uzavřené pro kteroukoli ze zemí `owners`
 * a přidá blokaci `extra(to, from)`. Vrací `extra` (nebo null), když žádný průplav uzavřený není.
 */
export function routeBlock(state, owners, extra = null) {
  const list = Array.isArray(owners) ? owners : [owners];
  const closed = canalsOf().filter((c) => list.some((o) => canalClosed(state, o, c)));
  if (!closed.length) return extra;
  return (to, from) => (extra ? !!extra(to, from) : false) || (from != null && closed.some((c) => (from === c.a && to === c.b) || (from === c.b && to === c.a)));
}
