// P12: najímání a povyšování velitelů. Nový velitel stojí politickou moc a každý další je dražší (`state.cmd.hired[o]`);
// povýšení generála na polního maršála stojí velitelskou moc. Jméno a schopnosti stejně jako při startu (`makeGeneral`), náhoda z hashe.
import { getWorld } from '../world.js';
import { COUNTRIES } from '../../data/countries.js';
import { NATIONAL } from '../../data/army/index.js';
import { makeGeneral } from './setup.js';
import { rand01 } from '../nat/core.js';

export const GEN_HIRE = { PP: 25, STEP: 10, PROMOTE_CP: 30, AI_RESERVE: 60 };

/** Cena najmutí dalšího velitele v politické moci. */
export const hireCost = (state, o) => GEN_HIRE.PP + GEN_HIRE.STEP * ((state.cmd.hired && state.cmd.hired[o]) || 0);

const valid = (state, o) => Number.isInteger(o) && o >= 1 && o < getWorld().owners.length && !state.dip.cap[o];

/** Proč nejde najmout velitele (česky), nebo null. */
export function hireBlock(state, o) {
  if (!valid(state, o)) return 'Nelze.';
  const c = hireCost(state, o);
  return state.pol.own[o].pp < c ? `Chybí politická moc (${Math.ceil(c - state.pol.own[o].pp)}).` : null;
}

/** Najme nového generála země `o`. */
export function hireGeneral(state, o) {
  if (hireBlock(state, o)) return state;
  const tag = getWorld().owners[o].tag, cost = hireCost(state, o), n = (state.cmd.hired && state.cmd.hired[o]) || 0;
  const used = new Set();
  for (const g of state.mil.gens) if (g && g.o === o) used.add(g.nm);
  let k = 0;
  const rnd = () => rand01(state.tick, o, `hire${n}:${k++}`);
  const gen = makeGeneral(o, 'G', COUNTRIES[tag]?.tier ?? 3, NATIONAL[tag]?.cult || 'de', rnd, used);
  const hired = (state.cmd.hired || []).slice();
  hired[o] = n + 1;
  const pol = state.pol.own.slice();
  pol[o] = { ...pol[o], pp: pol[o].pp - cost };
  return { ...state, mil: { ...state.mil, gens: [...state.mil.gens, gen] }, pol: { ...state.pol, own: pol }, cmd: { ...state.cmd, hired } };
}

/** Proč nejde povýšit velitele `id` (česky), nebo null. */
export function promoteBlock(state, o, id) {
  const g = Number.isInteger(id) && id > 0 ? state.mil.gens[id] : null;
  if (!valid(state, o) || !g || g.o !== o) return 'Nelze.';
  if (g.r === 'M') return 'Už je polním maršálem.';
  return state.cmd.cp[o] < GEN_HIRE.PROMOTE_CP ? `Chybí velitelská moc (${Math.ceil(GEN_HIRE.PROMOTE_CP - state.cmd.cp[o])}).` : null;
}

/** Povýší generála `id` na polního maršála (smí vést skupinu armád). */
export function promoteGeneral(state, o, id) {
  if (promoteBlock(state, o, id)) return state;
  const gens = state.mil.gens.slice();
  gens[id] = { ...gens[id], r: 'M' };
  const cp = state.cmd.cp.slice();
  cp[o] -= GEN_HIRE.PROMOTE_CP;
  return { ...state, mil: { ...state.mil, gens }, cmd: { ...state.cmd, cp } };
}

/** AI: jednou týdně najme velitele, když má armádu bez velitele a žádného volného generála. */
export function aiHireGenerals(state, o) {
  if ((Math.floor(state.tick / 24) + o) % 7 !== 3) return state;
  const { armies, groups, gens } = state.mil;
  const busy = new Set();
  let empty = 0;
  for (const a of armies) if (a && a.o === o) { if (a.cmd) busy.add(a.cmd); else empty++; }
  for (const g of groups) if (g && g.o === o && g.cmd) busy.add(g.cmd);
  if (!empty) return state;
  for (let i = 1; i < gens.length; i++) if (gens[i] && gens[i].o === o && !busy.has(i)) return state;
  if (state.pol.own[o].pp < hireCost(state, o) + GEN_HIRE.AI_RESERVE) return state;
  return hireGeneral(state, o);
}
