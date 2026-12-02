// Jádrová území (P18): země bere za vlastní státy, které vlastnila na začátku hry, státy z `EXTRA_CORES` (data/dip/cores.js), státy, se kterými
// vznikla (občanská válka, uvolnění národa), a státy začleněné za politickou moc (`state.occ.core`: stát → [země]). Z vlastního nejádrového
// území má země jen zlomek lidské síly (`DIP.NONCORE_MAN`). Čisté funkce, neplatný vstup vrací tentýž stav.
import { getWorld } from '../world.js';
import { logAdd } from '../log.js';
import { EXTRA_CORES } from '../../data/dip/cores.js';
import { DIP } from './constants.js';

const okO = (o) => Number.isInteger(o) && o >= 1 && o < getWorld().owners.length;
const okS = (s) => Number.isInteger(s) && s >= 1 && s < getWorld().states.length;

let extraW = null, extraM = null;   // jádra z dat: Map(stát → Set(země)), jednou pro svět
function extraOf() {
  const w = getWorld();
  if (extraW === w) return extraM;
  const m = new Map(), add = (s, o) => { if (!m.has(s)) m.set(s, new Set()); m.get(s).add(o); };
  for (const [tag, x] of Object.entries(EXTRA_CORES)) {
    const o = w.ownerIdx[tag];
    if (!o) continue;
    const tags = new Set((x.tags || []).map((t) => w.ownerIdx[t]).filter(Boolean)), names = new Set(x.states || []);
    for (let s = 1; s < w.states.length; s++) if (tags.has(w.stateOwner0[s]) || names.has(w.states[s].n)) add(s, o);
  }
  extraW = w; extraM = m;
  return m;
}

/** Je stát `s` jádrovým územím země `o`? */
export function isCore(state, o, s) {
  const w = getWorld();
  if (w.stateOwner0[s] === o) return true;
  const x = extraOf().get(s);
  if (x && x.has(o)) return true;
  const c = state.occ && state.occ.core && state.occ.core[s];
  return !!(c && c.includes(o));
}

/** Kolik lidské síly dá stát `s` zemi `o` (1 = jádrové území, jinak `DIP.NONCORE_MAN`). */
export const coreManFactor = (state, o, s) => (isCore(state, o, s) ? 1 : DIP.NONCORE_MAN);

/** Cena začlenění státu v politické moci: základ a příplatek za milion obyvatel. */
export const integrateCost = (s) => Math.round(DIP.INT_PP + (DIP.INT_PP_M * getWorld().states[s].p) / 1000);

/** Proč země `o` nemůže začlenit stát `s` (český text), nebo null. */
export function integrateBlock(state, o, s) {
  if (!okO(o) || !okS(s)) return 'Neplatný stát.';
  if (state.stateOwner[s] !== o) return 'Stát vám nepatří.';
  if (isCore(state, o, s)) return 'Stát už je jádrovým územím.';
  if (getWorld().states[s].v.some((p) => state.ctrl[p] !== o)) return 'Část státu drží cizí vojska.';
  const pp = integrateCost(s);
  if (state.pol.own[o].pp < pp) return `Chybí politická moc (${Math.ceil(pp - state.pol.own[o].pp)}).`;
  return null;
}

/** Přidá zemi `o` jádra na státy `ids` (bez ceny; při vzniku země z občanské války nebo uvolněním národa). */
export function addCores(state, o, ids) {
  const add = ids.filter((s) => !isCore(state, o, s));
  if (!add.length) return state;
  const core = { ...((state.occ && state.occ.core) || {}) };
  for (const s of add) core[s] = [...(core[s] || []), o];
  return { ...state, occ: { ...state.occ, core, ver: state.occ.ver + 1 } };
}

/** Začlení stát: stojí politickou moc, stát se stane jádrovým územím (plná lidská síla). */
export function integrateState(state, o, s) {
  if (integrateBlock(state, o, s)) return state;
  const own = state.pol.own.slice();
  own[o] = { ...own[o], pp: own[o].pp - integrateCost(s) };
  return logAdd(addCores({ ...state, pol: { ...state.pol, own } }, o, [s]), { k: 'integ', o, x: s });
}
