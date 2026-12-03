// Společné pomůcky národních cílů a událostí (M22): bonusy cílů, stav cíle, podmínky událostí, deterministické „náhodné“ číslo.
import { getWorld } from '../world.js';
import { FOCUS_BY_ID, treeOf, EVENT_BY_ID } from '../../data/nat/index.js';
import { hasWar } from '../army/war.js';
import { LAW_CATS } from '../../data/politics/index.js';
import { dmzOf } from '../dip/claims.js';

export const NO_FOCUS_MODS = Object.freeze({});
const modCache = new WeakMap();   // done → bonusy

/** Součet trvalých bonusů hotových cílů (mezipaměť podle objektu `done`). */
export function focusMods(done) {
  if (!done) return NO_FOCUS_MODS;
  let m = modCache.get(done);
  if (m) return m;
  m = {};
  for (const id in done) { const mod = done[id] !== 2 && FOCUS_BY_ID[id]?.mod; if (mod) for (const k in mod) m[k] = (m[k] || 0) + mod[k]; }   // P19: přeskočený cíl (2) bonus nedává
  modCache.set(done, m);
  return m;
}

export const natOwn = (state, o) => state.nat.own[o] || null;
export const tagOf = (o) => getWorld().owners[o].tag;
export const focusTreeOf = (o) => treeOf(tagOf(o));

/** Stav cíle: done | active | available | locked | excluded. */
export function focusStatus(own, f) {
  if (own.done[f.id]) return 'done';
  if (own.cur && own.cur.id === f.id) return 'active';
  if (f.excl.some((x) => own.done[x] || (own.cur && own.cur.id === x))) return 'excluded';
  if (!f.req.every((r) => own.done[r])) return 'locked';
  if (f.any.length && !f.any.some((r) => own.done[r])) return 'locked';
  return 'available';
}

/** P19: index státu podle jména (0 = neznámý). */
const stateIdByName = (nm) => getWorld().states.findIndex((x) => x && x.n === nm);
/** P19: má země `o` už všechno, co účinek `e` cíle dává? Číselné zisky (moc, továrny, stabilita…) nikdy. */
function fxMoot(state, o, own, e) {
  const p = state.pol.own[o];
  switch (e.t) {
    case 'law': { const ord = LAW_CATS[e.cat]?.order || []; return e.cat === 'eco' || e.cat === 'con' ? ord.indexOf(p.laws[e.cat]) >= ord.indexOf(e.id) : p.laws[e.cat] === e.id; }   // hospodářství a odvod: i vyšší zákon
    case 'adv': return p.adv[e.slot] === e.id;
    case 'tech': case 'boost': return !!state.tech.own[o].done[e.id];
    case 'spirit': return !e.days && !!own.sp && own.sp[e.id] === 0;
    case 'unspirit': return !own.sp || !(e.id in own.sp);
    case 'flag': return !!own.flags[e.id];
    case 'form': return own.form === e.id;
    case 'remil': return !dmzOf(state, o).length;
    case 'claim': return (e.v || []).every((nm) => state.stateOwner[stateIdByName(nm)] === o);
    default: return false;
  }
}

/**
 * P19: přeskočení cíle (jako v HOI4): platí podmínka `by` z dat (všechny její části), nebo – bez ní – země už má všechno, co cíl dává.
 * `by`: noDmz (žádné demilitarizované pásmo), owns (jména států, které země drží), gone (značka země, která už nemá žádný stát),
 * flag (příznak země), tech (vyzkoumaná technologie), law ({ obor: zákon } – platí ten nebo vyšší).
 */
export function focusBypass(state, o, own, f) {
  const b = f.by;
  if (!b) return f.fx.length > 0 && !(f.mod && Object.keys(f.mod).length) && f.fx.every((e) => fxMoot(state, o, own, e));   // trvalý bonus cíle se nikdy nepřeskočí
  if (b.noDmz && dmzOf(state, o).length) return false;
  if (b.owns && !b.owns.every((nm) => state.stateOwner[stateIdByName(nm)] === o)) return false;
  if (b.gone) { const g = getWorld().ownerIdx[b.gone]; if (g && state.stateOwner.some((x) => x === g)) return false; }
  if (b.flag && !own.flags[b.flag]) return false;
  if (b.tech && !state.tech.own[o].done[b.tech]) return false;
  if (b.law) {
    const laws = state.pol.own[o].laws;
    for (const cat in b.law) { const ord = LAW_CATS[cat].order; if (ord.indexOf(laws[cat]) < ord.indexOf(b.law[cat])) return false; }
  }
  return true;
}

/** Deterministické „náhodné“ číslo <0,1) z dne, země a textu (nespotřebovává `state.rng`). */
export function rand01(tick, o, key) {
  let h = Math.imul((tick + 1) | 0, 2654435761) ^ Math.imul(o + 1, 40503);
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; h = Math.imul(h, 3266489917); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Splňuje země `o` podmínky události (bez náhody)? */
export function eventReady(state, o, ev, own) {
  const c = ev.cond, day = state.tick / 24;
  if (c.tags && !c.tags.includes(tagOf(o))) return false;
  if (c.from != null && day < c.from) return false;
  if (c.until != null && day > c.until) return false;
  if (c.flag && !own.flags[c.flag]) return false;
  if (c.noFlag && own.flags[c.noFlag]) return false;
  if (c.focus && !own.done[c.focus]) return false;
  const p = state.pol.own[o];
  if (c.war != null && hasWar(state.mil, o) !== c.war) return false;
  if (c.stabBelow != null && !(p.stab < c.stabBelow)) return false;
  if (c.stabAbove != null && !(p.stab > c.stabAbove)) return false;
  if (c.wsBelow != null && !(p.ws < c.wsBelow)) return false;
  if (c.wsAbove != null && !(p.ws > c.wsAbove)) return false;
  if (c.law) for (const cat in c.law) if (p.laws[cat] !== c.law[cat]) return false;
  const seen = own.seen[ev.id];
  if (seen != null && (!ev.cool || state.tick - seen < ev.cool * 24)) return false;
  return true;
}
export { EVENT_BY_ID };
