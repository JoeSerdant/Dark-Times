// P19: admirálové (jako v HOI4): admirál velí jedné flotile, zvyšuje její palbu (`NAV.ADM_FIRE` za úroveň) a snižuje její ztráty
// (`NAV.ADM_DEF`). Úroveň 1–5 roste zkušenostmi z bitev a misí (další úroveň potřebuje tolik zkušeností, kolik je současná úroveň).
// Najmutí stojí politickou moc, každý další admirál země je dražší. Stav: `nav.adm` = [{ id, o, nm, sk, xp, f }] (f = index flotily,
// 0 = bez flotily). Jména historických admirálů z dat, schopnosti vlastní; náhoda jen z hashe (`rand01`), ne ze `state.rng`.
import { getWorld } from '../world.js';
import { COUNTRIES } from '../../data/countries.js';
import { NATIONAL, NAMES } from '../../data/army/index.js';
import { HIST_ADMIRALS } from '../../data/navy/admirals.js';
import { NAV } from './constants.js';
import { rand01 } from '../nat/core.js';
import { logAddMany } from '../log.js';

const listOf = (state) => state.nav.adm || [];
const patchAdm = (state, adm) => ({ ...state, nav: { ...state.nav, adm, ver: state.nav.ver + 1 } });
const valid = (state, o) => Number.isInteger(o) && o >= 1 && o < getWorld().owners.length && !!state.nav.pool[o] && !state.dip.cap[o];
const playerOf = (state) => (state.player ? getWorld().ownerIdx[state.player] : 0);

/** Admirálové země `o`. */
export const admiralsOf = (state, o) => listOf(state).filter((a) => a.o === o);
/** Admirál podle id, nebo null. */
export const admiralById = (state, id) => listOf(state).find((a) => a.id === id) || null;
/** Admirál flotily `i`, nebo null. */
export const admiralOfFleet = (state, i) => (i ? listOf(state).find((a) => a.f === i) || null : null);

/** Map index flotily → úroveň jejího admirála (pro boj). */
export function admiralSkills(state) {
  const m = new Map();
  for (const a of listOf(state)) if (a.f) m.set(a.f, a.sk);
  return m;
}

/** Jméno nového admirála země `o`: nejdřív nepoužité historické, pak vymyšlené podle kultury. */
function admiralName(o, used, rnd) {
  const tag = getWorld().owners[o].tag;
  for (const nm of HIST_ADMIRALS[tag] || []) if (!used.has(nm)) return nm;
  const pool = NAMES[NATIONAL[tag]?.cult] || NAMES.de;
  let nm = '';
  for (let t = 0; t < 12; t++) {
    nm = `${pool.first[Math.floor(rnd() * pool.first.length)]} ${pool.last[Math.floor(rnd() * pool.last.length)]}`;
    if (!used.has(nm)) break;
  }
  return nm;
}

/** Počáteční admirálové: velmoci tři, střední mocnosti dva, ostatní země s flotilou jeden; zatím bez flotily. */
export function startAdmirals(w, fleets) {
  const out = [];
  for (let o = 1; o < w.owners.length; o++) {
    if (!fleets.some((f) => f && f.o === o)) continue;
    const tier = COUNTRIES[w.owners[o].tag]?.tier ?? 3;
    const base = tier <= 1 ? 3 : tier === 2 ? 2 : 1, used = new Set();
    for (let k = 0; k < (tier <= 1 ? 3 : tier === 2 ? 2 : 1); k++) {
      let j = 0;
      const rnd = () => rand01(0, o, `adm${k}:${j++}`);
      const nm = admiralName(o, used, rnd);
      used.add(nm);
      out.push({ id: out.length + 1, o, nm, sk: Math.min(4, Math.max(1, base - (k ? 1 : 0) + (rnd() < 0.35 ? 1 : 0))), xp: 0, f: 0 });
    }
  }
  return out;
}

/** Cena najmutí dalšího admirála země `o` v politické moci. */
export const admiralCost = (state, o) => NAV.ADM_PP + NAV.ADM_STEP * admiralsOf(state, o).length;

/** Proč země `o` nemůže najmout admirála (česky), nebo null. */
export function hireAdmiralBlock(state, o) {
  if (!valid(state, o)) return 'Nelze.';
  if (admiralsOf(state, o).length >= NAV.FLEET_MAX) return `Země má už nejvýš ${NAV.FLEET_MAX} admirálů.`;
  const c = admiralCost(state, o);
  return state.pol.own[o].pp < c ? `Chybí politická moc (${Math.ceil(c - state.pol.own[o].pp)}).` : null;
}

/** Najme admirála země `o` (bez flotily). */
export function hireAdmiral(state, o) {
  if (hireAdmiralBlock(state, o)) return state;
  const list = listOf(state), cost = admiralCost(state, o);
  const id = list.reduce((m, a) => Math.max(m, a.id), 0) + 1;
  let j = 0;
  const rnd = () => rand01(state.tick, o, `admh${id}:${j++}`);
  const nm = admiralName(o, new Set(admiralsOf(state, o).map((a) => a.nm)), rnd);
  const pol = state.pol.own.slice();
  pol[o] = { ...pol[o], pp: pol[o].pp - cost };
  return { ...patchAdm(state, [...list, { id, o, nm, sk: rnd() < 0.3 ? 2 : 1, xp: 0, f: 0 }]), pol: { ...state.pol, own: pol } };
}

/** Proč nejde admirála `id` přidělit flotile `fid` (0 = odvolat z flotily), nebo null. */
export function assignAdmiralBlock(state, id, fid) {
  const a = admiralById(state, id);
  if (!a) return 'Admirál neexistuje.';
  if (!fid) return a.f ? null : 'Admirál nevelí žádné flotile.';
  const f = Number.isInteger(fid) && fid > 0 ? state.nav.fleets[fid] : null;
  if (!f || f.o !== a.o) return 'Flotila nepatří zemi admirála.';
  return a.f === fid ? 'Admirál už této flotile velí.' : null;
}

/** Přidělí admirála `id` flotile `fid` (dosavadní admirál flotily je volný); `fid` 0 admirála z flotily odvolá. */
export function assignAdmiral(state, id, fid) {
  if (assignAdmiralBlock(state, id, fid)) return state;
  return patchAdm(state, listOf(state).map((a) => (a.id === id ? { ...a, f: fid || 0 } : fid && a.f === fid ? { ...a, f: 0 } : a)));
}

/** Propustí admirála `id`. */
export function dismissAdmiral(state, id) {
  return admiralById(state, id) ? patchAdm(state, listOf(state).filter((a) => a.id !== id)) : state;
}

/** Zkušenosti `x` admirálům flotil `ids` (Set indexů); povýšení se zapíše do deníku jen hráči. */
export function admiralXp(state, ids, x) {
  const list = state.nav.adm;
  if (!list || !list.length || !ids.size) return state;
  const me = playerOf(state), ups = [];
  let changed = false;
  const out = list.map((a) => {
    if (!a.f || !ids.has(a.f) || a.sk >= NAV.ADM_MAX_SK) return a;
    changed = true;
    let { sk, xp } = a;
    xp += x;
    if (xp >= sk) { xp -= sk; sk += 1; if (a.o === me) ups.push({ k: 'admup', o: a.o, x: a.nm, y: sk }); }
    return { ...a, sk, xp: sk >= NAV.ADM_MAX_SK ? 0 : Math.round(xp * 1e4) / 1e4 };
  });
  return changed ? logAddMany(patchAdm(state, out), ups) : state;
}

/** Denně: admirál zrušené nebo cizí flotily je volný; admirálové flotil na misi získávají zkušenosti. */
export function admiralsDay(state) {
  const list = state.nav.adm;
  if (!list || !list.length) return state;
  const fleets = state.nav.fleets, mis = new Set();
  let n = state;
  if (list.some((a) => a.f && (!fleets[a.f] || fleets[a.f].o !== a.o))) n = patchAdm(state, list.map((a) => (a.f && (!fleets[a.f] || fleets[a.f].o !== a.o) ? { ...a, f: 0 } : a)));
  for (const a of n.nav.adm) if (a.f && fleets[a.f].m) mis.add(a.f);
  return admiralXp(n, mis, NAV.ADM_XP_MIS);
}

/** Přehled pro rozhraní: admirálové země `o` s názvem flotily. */
export function admiralsView(state, o) {
  return admiralsOf(state, o).map((a) => ({ ...a, fleet: a.f && state.nav.fleets[a.f] ? state.nav.fleets[a.f].nm : '', need: a.sk }));
}
