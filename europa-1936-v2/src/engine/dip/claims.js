// P19: nároky na území a demilitarizovaná pásma (jako v HOI4).
// Stav: `dip.claim` = { stát: [země…] } (nároky), `dip.dmz` = { stát: tick konce } (0 = bez lhůty, do remilitarizace).
// Nárok zkrátí ospravedlnění války proti vlastníkovi nárokovaného státu a zlevní stát na mírové konferenci (lze ho vzít i nesousedící).
// V pásmu vlastník nestaví vojenské stavby (`DMZ_BAN`); remilitarizace stojí politickou moc, zhorší vztahy se sousedy pásma a zvedne napětí.
import { getWorld } from '../world.js';
import { CLAIMS_START, DMZ_START, DMZ_BAN } from '../../data/dip/claims.js';
import { DIP } from './constants.js';
import { setRel } from './core.js';
import { logAdd } from '../log.js';

const byName = (w) => { const m = new Map(); w.states.forEach((s, i) => { if (s) m.set(s.n, i); }); return m; };

/** Počáteční nároky a pásma (pro `createDip`): { claim, dmz }. Neznámé názvy států se vynechají. */
export function startClaims() {
  const w = getWorld(), m = byName(w), claim = {}, dmz = {};
  for (const tag of Object.keys(CLAIMS_START).sort()) {
    const o = w.ownerIdx[tag];
    if (!o) continue;
    for (const n of CLAIMS_START[tag]) { const s = m.get(n); if (s && w.stateOwner0[s] !== o) claim[s] = [...(claim[s] || []), o]; }
  }
  for (const tag of Object.keys(DMZ_START)) {
    const o = w.ownerIdx[tag];
    if (!o) continue;
    for (const n of DMZ_START[tag].states) { const s = m.get(n); if (s && w.stateOwner0[s] === o) dmz[s] = 0; }
  }
  return { claim, dmz };
}

/** Země, které si na stát `s` nárokují. */
export const claimantsOf = (state, s) => (state.dip.claim && state.dip.claim[s]) || [];
/** Nárokuje si země `o` stát `s`? */
export const claims = (state, o, s) => claimantsOf(state, s).includes(o);
/** Nárokuje si `a` některý stát, který vlastní `b`? */
export function claimsOn(state, a, b) {
  const c = state.dip.claim;
  if (!c) return false;
  for (const k in c) if (state.stateOwner[k] === b && c[k].includes(a)) return true;
  return false;
}
/** Státy, na které si země `o` činí nárok. */
export function claimsOf(state, o) {
  const c = state.dip.claim || {}, out = [];
  for (const k in c) if (c[k].includes(o)) out.push(Number(k));
  return out.sort((a, b) => a - b);
}

/** Přidá zemi `o` nároky na státy `ids` (vlastní státy a už nárokované se přeskočí). */
export function addClaims(state, o, ids) {
  let claim = state.dip.claim || {}, ch = false;
  for (const s of ids) {
    if (!(s > 0) || state.stateOwner[s] === o || (claim[s] || []).includes(o)) continue;
    if (!ch) { claim = { ...claim }; ch = true; }
    claim[s] = [...(claim[s] || []), o];
  }
  return ch ? { ...state, dip: { ...state.dip, claim, ver: (state.dip.ver || 0) + 1 } } : state;
}

/** Je stát `s` demilitarizovaný? */
export const isDmz = (state, s) => !!state.dip.dmz && state.dip.dmz[s] != null;
/** Smí vlastník ve státě `s` postavit `kind`? (Demilitarizované pásmo zakazuje vojenské stavby.) */
export const dmzBans = (state, s, kind) => isDmz(state, s) && DMZ_BAN.includes(kind);
/** Demilitarizované státy země `o`. */
export function dmzOf(state, o) {
  const d = state.dip.dmz || {}, out = [];
  for (const k in d) if (state.stateOwner[k] === o) out.push(Number(k));
  return out.sort((a, b) => a - b);
}

/** Udělá ze států `ids` demilitarizované pásmo na `years` let (0 = bez lhůty). */
export function addDmz(state, ids, years = 0) {
  const dmz = { ...(state.dip.dmz || {}) };
  for (const s of ids) dmz[s] = years ? state.tick + Math.round(years * 365 * 24) : 0;
  return { ...state, dip: { ...state.dip, dmz, ver: (state.dip.ver || 0) + 1 } };
}

/** Proč země `o` nemůže remilitarizovat (null = může). */
export function remilBlock(state, o, free = false) {
  if (!dmzOf(state, o).length) return 'Země nemá demilitarizované pásmo.';
  if (!free && state.pol.own[o].pp < DIP.REMIL_PP) return `Chybí politická moc (${Math.ceil(DIP.REMIL_PP - state.pol.own[o].pp)}).`;
  return null;
}

/** Remilitarizace všech pásem země `o` (`free` = účinek cíle nebo události bez ceny). Sousedé pásma ztratí ke `o` vztah, napětí stoupne. */
export function remilitarize(state, o, free = false) {
  if (remilBlock(state, o, free)) return state;
  const w = getWorld(), ids = dmzOf(state, o), dmz = { ...state.dip.dmz };
  for (const s of ids) delete dmz[s];
  const near = new Set();
  for (const s of ids) for (const p of w.states[s].v) w.forLandNeighbors(p, (q) => { const t = state.stateOwner[w.provState[q]]; if (t && t !== o) near.add(t); });
  let rel = state.dip.rel;
  for (const t of [...near].sort((a, b) => a - b)) rel = setRel(rel, o, t, -DIP.REMIL_REL);
  let next = { ...state, dip: { ...state.dip, dmz, rel, ver: (state.dip.ver || 0) + 1 } };
  if (!free) { const own = next.pol.own.slice(); own[o] = { ...own[o], pp: own[o].pp - DIP.REMIL_PP }; next = { ...next, pol: { ...next.pol, own } }; }
  return logAdd(next, { k: 'remil', o, x: ids.length });
}

/** Denně: pásma s uplynulou lhůtou zanikají; nároky na vlastní státy a pásma zaniklých zemí se ruší. */
export function claimsDay(state) {
  const d = state.dip.dmz || {}, c = state.dip.claim || {};
  let dmz = d, claim = c;
  for (const k in d) if ((d[k] > 0 && d[k] <= state.tick) || !state.stateOwner[k]) { if (dmz === d) dmz = { ...d }; delete dmz[k]; }
  for (const k in c) {
    const left = c[k].filter((o) => o !== state.stateOwner[k]);
    if (left.length !== c[k].length) { if (claim === c) claim = { ...c }; if (left.length) claim[k] = left; else delete claim[k]; }
  }
  return dmz === d && claim === c ? state : { ...state, dip: { ...state.dip, dmz, claim } };
}

/** Scénář s pozdějším začátkem: pásma, která byla do jeho začátku historicky remilitarizována (`hist`), už neexistují. */
export function scenarioDmz(state) {
  const w = getWorld(), d = state.dip.dmz || {}, day = Math.floor(state.tick / 24);
  const gone = new Set(Object.keys(DMZ_START).filter((t) => DMZ_START[t].hist <= day).map((t) => w.ownerIdx[t]));
  const keep = {};
  for (const k in d) if (!gone.has(w.stateOwner0[k])) keep[k] = d[k];
  return Object.keys(keep).length === Object.keys(d).length ? state : { ...state, dip: { ...state.dip, dmz: keep } };
}
