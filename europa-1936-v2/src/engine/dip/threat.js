// P24: hrozby a spojenectví proti společnému nepříteli. Hrozba (0–100) říká, jak moc země `o` ohrožuje země `x`: válka,
// ospravedlňování války, ultimátum, útočná válka proti sousedovi či spojenci, agresivní velmoc za hranicí. Společný nepřítel dvou zemí
// je ten, kdo ohrožuje obě (menší z obou hrozeb). Zvyšuje ochotu přijmout pozvání do bloku a vedoucího bloku přijmout žádost o vstup
// (`askJoin`). Čisté funkce bez náhody; nemění tvar stavu.
import { getWorld } from '../world.js';
import { COUNTRIES } from '../../data/countries.js';
import { aggrOf } from '../../data/ai/personality.js';
import { adjacency } from '../army/geo.js';
import { atWar, enemiesOf } from '../army/war.js';
import { logAdd } from '../log.js';
import { ideologyOf } from '../politics/parties.js';
import { worldTension } from '../overview.js';
import { DIP } from './constants.js';
import { sameFaction, hasCapitulated } from './core.js';
import { facVote } from './facgoals.js';
import { guarantees } from './guarantee.js';

const ok = (o) => Number.isInteger(o) && o >= 1 && o < getWorld().owners.length;
const tier = (o) => COUNTRIES[getWorld().owners[o].tag]?.tier ?? 3;
const lordOf = (state, o) => (state.dip.sub && state.dip.sub[o]) || 0;

const nearCache = new WeakMap();   // ctrl → Map(země → Set sousedů po souši)
/** Sousedé země `o` po souši (podle kontroly provincií). */
export function neighborsOf(state, o) {
  let m = nearCache.get(state.ctrl);
  if (!m) { m = new Map(); nearCache.set(state.ctrl, m); }
  let set = m.get(o);
  if (set) return set;
  const w = getWorld(), adj = adjacency(w);
  set = new Set();
  for (let p = 1; p <= w.L; p++) {
    if (state.ctrl[p] !== o) continue;
    for (const e of adj[p]) { const c = state.ctrl[e.to]; if (e.kind !== 2 && c && c !== o) set.add(c); }
  }
  m.set(o, set);
  return set;
}

/** Jsou si země přáteli (blok, pán a loutka)? Přítel hrozbou není. */
const friendly = (state, a, b) => sameFaction(state, a, b) || lordOf(state, a) === b || lordOf(state, b) === a || (lordOf(state, a) && lordOf(state, a) === lordOf(state, b));

/** Země, proti kterým `x` vede útočnou válku (má proti nim válečný cíl). */
function victimsOf(state, x) {
  const out = [];
  for (const y of enemiesOf(state.mil, x)) if (state.dip.goal[`${x}>${y}`] && !hasCapitulated(state, y)) out.push(y);
  return out;
}

/** Jak moc země `x` ohrožuje zemi `o` (0–100). */
export function threatOf(state, o, x) {
  if (!ok(o) || !ok(x) || o === x || hasCapitulated(state, x) || hasCapitulated(state, o) || friendly(state, o, x)) return 0;
  if (atWar(state.mil, o, x)) return DIP.THREAT_WAR;
  let v = 0;
  if (state.dip.just.some((j) => j.a === x && j.b === o)) v = DIP.THREAT_JUST;
  if (v < DIP.THREAT_ULT && (state.dip.ult || []).some((u) => u.a === x && u.b === o && state.tick - u.t < 24 * 365)) v = DIP.THREAT_ULT;
  if (v < DIP.THREAT_NEAR_WAR) {
    const near = neighborsOf(state, o);
    for (const y of victimsOf(state, x)) {
      if (y === o || !(near.has(y) || sameFaction(state, o, y) || guarantees(state, o, y))) continue;
      v = DIP.THREAT_NEAR_WAR;
      break;
    }
  }
  if (v < DIP.THREAT_NEAR && tier(x) === 1 && aggrOf(getWorld().owners[x].tag) > 1 && ideologyOf(state, x) !== ideologyOf(state, o) && neighborsOf(state, o).has(x)) {
    v = Math.round(DIP.THREAT_NEAR * (1 + worldTension(state)));
  }
  return v;
}

/** Největší hrozba pro zemi `o`: { x, v } (x = 0, když ji nic neohrožuje). */
export function topThreat(state, o) {
  let x = 0, v = 0;
  for (let c = 1; c < getWorld().owners.length; c++) {
    const t = threatOf(state, o, c);
    if (t > v) { v = t; x = c; }
  }
  return { x, v };
}

/** Společný nepřítel zemí `a` a `b`: { x, v } s v = menší z obou hrozeb (x = 0 bez společného nepřítele). */
export function commonFoe(state, a, b) {
  let x = 0, v = 0;
  if (!ok(a) || !ok(b) || a === b) return { x, v };
  for (let c = 1; c < getWorld().owners.length; c++) {
    if (c === a || c === b) continue;
    const ta = threatOf(state, a, c);
    if (ta <= v) continue;
    const t = Math.min(ta, threatOf(state, b, c));
    if (t > v) { v = t; x = c; }
  }
  return { x, v };
}

/** Bonus skóre pozvání nebo žádosti za společného nepřítele (válka se počítá zvlášť v `inviteScore`). */
export function threatBonus(state, a, b) {
  const f = commonFoe(state, a, b);
  return f.v >= DIP.THREAT_WAR ? 0 : Math.round(f.v * DIP.INVITE_THREAT);
}

/** Proč země `o` nemůže požádat o vstup do bloku `fid` (český text), nebo null. Rozhoduje vedoucí bloku (AI) podle skóre a hlasování členů. */
export function joinBlock(state, o, fid, inviteScore) {
  if (!ok(o)) return 'Neplatná země.';
  const f = state.dip.facs[fid];
  if (!f) return 'Blok neexistuje.';
  if (state.dip.fac[o]) return 'Už jste v bloku.';
  if (hasCapitulated(state, o)) return 'Země kapitulovala.';
  if (lordOf(state, o)) return 'Loutka o spojenectví nerozhoduje.';
  const pl = state.player ? getWorld().ownerIdx[state.player] || 0 : 0;
  if (f.ldr === pl) return 'Blok vede hráč – o přijetí rozhoduje pozváním.';
  if (f.mem.length >= DIP.FAC_MAX_MEM) return 'Blok je plný.';
  if (f.mem.some((m) => atWar(state.mil, m, o))) return 'Jste ve válce s členem bloku.';
  if (state.pol.own[o].pp < DIP.JOIN_PP) return `Chybí politická moc (${Math.ceil(DIP.JOIN_PP - state.pol.own[o].pp)}).`;
  if (inviteScore(state, f.ldr, o) < DIP.INVITE_MIN) return `${getWorld().owners[f.ldr].name} žádost odmítá (vztahy${commonFoe(state, f.ldr, o).v ? '' : ', žádný společný nepřítel'}).`;
  const v = facVote(state, f.ldr, o, 'join');
  if (!v.pass) return `Členové bloku přijetí odmítli (pro ${Math.round((100 * v.yes) / Math.max(0.1, v.yes + v.no))} % hlasů).`;
  return null;
}

/** Země `o` požádá o vstup do bloku `fid`; při přijetí se stane členem (stojí `DIP.JOIN_PP` politické moci). */
export function askJoin(state, o, fid, inviteScore) {
  if (joinBlock(state, o, fid, inviteScore)) return state;
  const f = state.dip.facs[fid];
  const facs = state.dip.facs.slice();
  facs[fid] = { ...f, mem: [...f.mem, o] };
  const fac = state.dip.fac.slice();
  fac[o] = fid;
  const own = state.pol.own.slice();
  own[o] = { ...own[o], pp: own[o].pp - DIP.JOIN_PP };
  const s = { ...state, dip: { ...state.dip, facs, fac, ver: state.dip.ver + 1 }, pol: { ...state.pol, own } };
  return logAdd(s, { k: 'join', o, x: f.nm });
}
