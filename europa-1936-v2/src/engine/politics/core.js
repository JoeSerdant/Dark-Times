// Společné pomůcky politiky (M21): bonusy zákonů a poradců, dopady stability a podpory války, kontrola zákonů.
import { facModsOf, facModsKey } from '../dip/facmods.js';
import { LAWS, ADVISORS, ADV_SLOT_IDS, LEADER_TRAITS } from '../../data/politics/index.js';
import { getWorld } from '../world.js';
import { COUNTRIES, IDEOLOGIES } from '../../data/countries.js';
import { ideologyOf } from './parties.js';
import { hasWar, atWar } from '../army/war.js';
import { worldTension } from '../overview.js';
const IDEO_N = Object.fromEntries(Object.entries(IDEOLOGIES).map(([k, v]) => [k, v.name]));
import { I } from '../industry/constants.js';
import { POL } from './constants.js';
import { aiMult } from '../ai/core.js';
import { focusMods, NO_FOCUS_MODS } from '../nat/core.js';
import { spiritMods, NO_SPIRIT_MODS } from '../nat/spirits.js';
import { CONT_FOCUSES } from '../../data/nat/continuous.js';

export const NO_POL = Object.freeze({ stab: 0, ws: 0, cons: 0, build: 0, prod: 0, extract: 0, imp: 0, man: 0, research: 0, mob: 0 });   // P19: mob = rychlost mobilizace
const cache = new WeakMap();   // laws → (adv → bonusy)

/** Součet bonusů zákonů a poradců země (mezipaměť podle objektů `laws` a `adv`). */
export function polMods(own) {
  if (!own) return NO_POL;
  let byAdv = cache.get(own.laws);
  if (!byAdv) { byAdv = new WeakMap(); cache.set(own.laws, byAdv); }
  let m = byAdv.get(own.adv);
  if (m) return m;
  m = { ...NO_POL };
  const add = (mod) => { if (mod) for (const k in mod) m[k] += mod[k]; };
  for (const cat in own.laws) add(LAWS[cat]?.[own.laws[cat]]?.mod);
  for (const slot of ADV_SLOT_IDS) add(ADVISORS[own.adv[slot]]?.mod);
  byAdv.set(own.adv, m);
  return m;
}

export const polOf = (state, o) => state.pol.own[o] || null;
const withFocus = new WeakMap();   // základní bonusy → (done cílů → součet)
/** Bonusy zákonů, poradců a hotových národních cílů země (bez duchů). */
function baseModsOf(state, o) {
  const base = polMods(state.pol.own[o]);
  const fm = focusMods(state.nat?.own[o]?.done);
  if (fm === NO_FOCUS_MODS) return base;
  let byDone = withFocus.get(base);
  if (!byDone) { byDone = new WeakMap(); withFocus.set(base, byDone); }
  const done = state.nat.own[o].done;
  let m = byDone.get(done);
  if (!m) { m = { ...base }; for (const k in fm) m[k] = (m[k] || 0) + fm[k]; byDone.set(done, m); }
  return m;
}
const withSpirit = new WeakMap();   // bonusy bez duchů → (objekt duchů → součet)
/** Bonusy zákonů, poradců, hotových národních cílů a národních duchů země (M74; bez průběžného cíle). */
function spiritModsOf(state, o) {
  const base = baseModsOf(state, o);
  const sp = state.nat?.own[o]?.sp, sm = spiritMods(sp);
  if (sm === NO_SPIRIT_MODS) return base;
  let bySp = withSpirit.get(base);
  if (!bySp) { bySp = new WeakMap(); withSpirit.set(base, bySp); }
  let m = bySp.get(sp);
  if (!m) { m = { ...base }; for (const k in sm) m[k] = (m[k] || 0) + sm[k]; bySp.set(sp, m); }
  return m;
}
const withCont = new WeakMap();   // bonusy bez průběžného cíle → Map(id cíle → součet)
/** Všechny bonusy země: zákony, poradci, hotové cíle, národní duchové a průběžný cíl (M85). */
export function polModsOf(state, o) {
  return withLeader(state, o, withFac(state, o, contModsOf(state, o)));
}
const withLeaderCache = new WeakMap();   // P1: základ → bonusy s vlastností vůdce
/** Vlastnost vůdce (LEADER_TRAITS) platí, dokud vládne výchozí strana (`gov` nezměněn). */
export function leaderTraitOf(state, o) {
  const tag = getWorld().owners[o]?.tag, T = tag && LEADER_TRAITS[tag], own = state.pol?.own[o];
  if (!T || !own || (own.gov && own.gov !== COUNTRIES[tag]?.ideology)) return null;
  return T;
}
function withLeader(state, o, base) {
  const T = leaderTraitOf(state, o);
  if (!T) return base;
  let m = withLeaderCache.get(base);
  if (!m) { m = { ...base }; for (const k in T.mod) m[k] = (m[k] || 0) + T.mod[k]; withLeaderCache.set(base, m); }
  return m;
}
function contModsOf(state, o) {
  const base = spiritModsOf(state, o);
  const id = state.nat?.own[o]?.cont, C = id ? CONT_FOCUSES[id] : null;
  if (!C) return base;
  let byId = withCont.get(base);
  if (!byId) { byId = new Map(); withCont.set(base, byId); }
  let m = byId.get(id);
  if (!m) { m = { ...base }; for (const k in C.mod) m[k] = (m[k] || 0) + C.mod[k]; byId.set(id, m); }
  return m;
}
const withFacCache = new WeakMap();   // S10: základ → Map(klíč splněných cílů bloku → bonusy)
function withFac(state, o, base) {
  const key = facModsKey(state, o);
  if (!key) return base;
  let byKey = withFacCache.get(base);
  if (!byKey) { byKey = new Map(); withFacCache.set(base, byKey); }
  let m = byKey.get(key);
  if (!m) { m = { ...base }; const f = facModsOf(state, o); for (const k in f) m[k] = (m[k] || 0) + f[k]; byKey.set(key, m); }
  return m;
}

/** Násobek výstupu továren a staveb ze stability. */
export const stabMult = (stab) => 1 + (stab - 0.5) * POL.STAB_OUT;
/** Celkový násobek výroby a staveb země: bonus výroby × stabilita. */
export const outMult = (state, o) => { const own = state.pol.own[o]; return own ? (1 + polModsOf(state, o).prod) * stabMult(own.stab) * aiMult(state, o) : 1; };
/** Násobek měsíčního přírůstku lidské síly: odvod a poradci × podpora války. */
export const manMult = (state, o) => { const own = state.pol.own[o]; return own ? Math.max(0, 1 + polModsOf(state, o).man - mobPending(state, o)) * (POL.WS_MAN_BASE + POL.WS_MAN_SLOPE * own.ws) * aiMult(state, o, 'man') : 1; };   // F3: obtížnost (Elitní +15 % lidské síly AI)
/** P19: rychlost mobilizace – za kolik hodin se zvýšení odvodu plně projeví (`POL.MOB_DAYS`; bonus `mob` ji zrychluje). */
export const mobHours = (state, o) => (POL.MOB_DAYS * 24) / Math.max(0.25, 1 + polModsOf(state, o).mob);
/** P19: část bonusu lidské síly z odvodu, která se po zvýšení zákona ještě nerozjela (0 = plně mobilizováno). */
export function mobPending(state, o) {
  const m = state.pol.own[o] && state.pol.own[o].mob;
  return m ? m.d * Math.max(0, 1 - (state.tick - m.t) / mobHours(state, o)) : 0;
}
/** P19: stav země `own` po změně zákona `cat` na `id`; zvýšení odvodu se rozjíždí postupně (`mob` = { d: bonus, který se rozjíždí, t: hodina změny }). */
export function withLaw(state, o, own, cat, id) {
  const laws = { ...own.laws, [cat]: id };
  if (cat !== 'con' || own.laws.con === id) return { ...own, laws };
  const d = Math.round((mobPending(state, o) + (LAWS.con[id]?.mod?.man || 0) - (LAWS.con[own.laws.con]?.mod?.man || 0)) * 1e4) / 1e4;
  const { mob, ...rest } = own;
  void mob;
  return d > 0 ? { ...rest, laws, mob: { d, t: state.tick } } : { ...rest, laws };
}
/** Podíl spotřebního zboží: základ země (`ind.cons`) + zákony a poradci. */
export const consOf = (state, o) => Math.min(I.CONS_MAX, Math.max(0, state.ind.cons[o] + polModsOf(state, o).cons));

/** P13: postoj ve válce – 'off' (vede válku, kterou sama vyhlásila), 'def' (napadená a sama neútočí), jinak ''. Útočník = klíč `a>b` v `dip.goal`. */
export function warStance(state, o) {
  let def = false;
  for (const k in state.dip.goal) {
    const i = k.indexOf('>'), a = +k.slice(0, i), b = +k.slice(i + 1);
    if (a !== o && b !== o) continue;
    if (!atWar(state.mil, a, b)) continue;
    if (a === o) return 'off';
    def = true;
  }
  return def ? 'def' : '';
}

/** P12: denní příjem politické moci podle stability (při 50 % základ, stabilní země víc, nestabilní méně). */
export const ppIncome = (stab) => POL.PP_BASE * (1 + POL.PP_STAB * (stab - 0.5));

/** Kontext pro pravidla zákonů (P8): ideologie vlády a zda země válčí. */
export function lawCtx(state, o) {
  return { ideo: ideologyOf(state, o), war: hasWar(state.mil, o), wt: worldTension(state) };
}

/** Proč zákon nejde změnit (český text), nebo null. `ctx` z `lawCtx` (bez něj se pravidla ideologie a války nekontrolují). */
export function lawBlock(own, cat, id, ctx) {
  const law = LAWS[cat]?.[id];
  if (!law) return 'Neznámý zákon.';
  if (own.laws[cat] === id) return 'Už platí.';
  if (own.pp < law.pp) return `Chybí politická moc (${Math.ceil(law.pp - own.pp)}).`;
  const r = law.req;
  if (ctx) {
    if (r.war && !ctx.war) return 'Jen za války.';
    if (r.wt && !ctx.war && ctx.ideo !== 'fascism' && ctx.ideo !== 'communism' && ctx.wt < r.wt - 1e-9) return `Vyžaduje napětí ve světě ${Math.round(r.wt * 100)} % (teď ${Math.round(ctx.wt * 100)} %).`;   // P10
    if (r.ideo && !r.ideo.includes(ctx.ideo) && !(r.ideoWar && ctx.war)) return `Neodpovídá ideologii vlády (${r.ideo.map((i) => IDEO_N[i] || i).join(', ')}).`;
  }
  let ws = r.ws || 0;
  if (ctx && r.wsBy && r.wsBy[ctx.ideo] != null) ws = r.wsBy[ctx.ideo];
  if (ctx && ctx.war && r.warWs != null) ws = Math.min(ws, r.warWs);
  if (ws && own.ws < ws - 1e-9) return `Vyžaduje podporu války ${Math.round(ws * 100)} %.`;
  if (r.stab && own.stab < r.stab) return `Vyžaduje stabilitu ${Math.round(r.stab * 100)} %.`;
  return null;
}

// ---- P16: válečná únava a pocit ohrožení ----
let popCache = null;
/** Obyvatelé země v tisících (provincie jejích států; kolonie jen zlomkem jako u lidské síly). Mezipaměť podle `stateOwner`. */
export function popOf(state, o) {
  if (!popCache || popCache.so !== state.stateOwner) {
    const w = getWorld(), arr = new Float64Array(w.owners.length);
    for (let p = 1; p <= w.L; p++) { const so = state.stateOwner[w.provState[p]]; if (so) arr[so] += w.manPop[p]; }
    popCache = { so: state.stateOwner, arr };
  }
  return popCache.arr[o] || 0;
}

/** Válečná únava země za války: { cas (ztráty), share (podíl z obyvatel), ws, stab (postihy cílů) }; v míru nulová. */
export function wearinessOf(state, o) {
  const cas = (state.mil.cas && state.mil.cas[o]) || 0, pop = popOf(state, o);
  if (!cas || !pop || !hasWar(state.mil, o)) return { cas, share: 0, ws: 0, stab: 0 };
  const share = cas / (pop * 1000), k = 1 - Math.exp(-share / POL.WW_X0);
  return { cas, share, ws: POL.WW_WS * k, stab: POL.WW_STAB * k };
}

/** Pocit ohrožení: demokracie v míru získává podporu války, když napětí ve světě překročí práh (0, jinak). */
export function threatWs(state, o) {
  if (ideologyOf(state, o) !== 'democracy' || hasWar(state.mil, o)) return 0;
  const wt = worldTension(state);
  return wt > POL.THREAT_FROM ? POL.THREAT_WS * (wt - POL.THREAT_FROM) / (1 - POL.THREAT_FROM) : 0;
}
