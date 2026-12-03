// P19: další diplomatické akce (jako v HOI4): žádost o výzbroj od přítele, expediční sbor od loutky, předání a žádost o správu
// obsazeného státu mezi spolubojovníky, zpochybnění vedení bloku a podmíněná kapitulace. AI odpovídá hned podle pravidel, bez náhody.
import { getWorld } from '../world.js';
import { logAdd } from '../log.js';
import { atWar, hasWar, enemiesOf } from '../army/war.js';
import { withCtx, evictStrangers } from '../army/commands.js';
import { setCtrl } from '../army/ctx.js';
import { canEnter } from '../army/paths.js';
import { EQUIP_IDS } from '../../data/army/index.js';
import { COUNTRIES } from '../../data/countries.js';
import { DIP } from './constants.js';
import { hasCapitulated, relOf, setRel, sameFaction, factionOf, vpHeld, pairKey } from './core.js';
import { lendFriend, lendMax, lendLease } from './lend.js';
import { volKind, volAway, sendVolunteers, recallVolunteers } from './volunteers.js';
import { isCore } from './cores.js';
import { claimsOf } from './claims.js';
import { capitulate } from './capitulate.js';
import { capLimitOf } from './day.js';
import { tallyOwners } from '../industry/core.js';
import { isCivilWar } from '../civil/index.js';

const ok = (o) => Number.isInteger(o) && o >= 1 && o < getWorld().owners.length;
const patch = (state, p) => ({ ...state, dip: { ...state.dip, ...p, ver: state.dip.ver + 1 } });
const payPP = (state, o, n) => { const own = state.pol.own.slice(); own[o] = { ...own[o], pp: own[o].pp - n }; return { ...state, pol: { ...state.pol, own } }; };
const ppLack = (state, o, n) => (state.pol.own[o].pp < n ? `Chybí politická moc (${Math.ceil(n - state.pol.own[o].pp)}).` : null);
const isMajor = (o) => (COUNTRIES[getWorld().owners[o].tag]?.tier ?? 3) === 1;
const playerOf = (state) => (state.player ? getWorld().ownerIdx[state.player] || 0 : 0);

// ------------------------------------------------------------ žádost o výzbroj
/** Co by `g` zemi `r` na žádost poslala: druh výzbroje s největší zásilkou { eq, n }, nebo null. Dárce ve válce pošle polovinu. */
export function lendOffer(state, r, g) {
  if (!ok(r) || !ok(g) || r === g) return null;
  let best = null;
  for (const eq of EQUIP_IDS) {
    const gs = state.mil.stock[g]?.[eq] || 0, rs = state.mil.stock[r]?.[eq] || 0;
    if (gs <= rs) continue;
    let n = Math.min(Math.floor(lendMax(state, g, eq) * DIP.REQ_LEND_SHARE), Math.floor((gs - rs) / 3));
    if (hasWar(state.mil, g)) n = Math.floor(n / 2);
    if (n >= 1 && (!best || n > best.n)) best = { eq, n };
  }
  return best;
}

/** Proč `r` nemůže požádat `g` o výzbroj (český text), nebo null. */
export function lendRequestBlock(state, r, g) {
  if (!ok(r) || !ok(g) || r === g) return 'Neplatná země.';
  if (hasCapitulated(state, r) || hasCapitulated(state, g)) return 'Kapitulovaná země nic neposílá ani nežádá.';
  if (atWar(state.mil, r, g)) return 'Země jsou ve válce.';
  if (!lendFriend(state, g, r)) return 'Výzbroj vám pošle jen spojenec v bloku, pán nebo loutka.';
  if (g === playerOf(state)) return 'O výzbroji rozhoduje hráč sám.';
  const lack = ppLack(state, r, DIP.REQ_LEND_PP);
  if (lack) return lack;
  if (!sameFaction(state, r, g) && relOf(state, g, r) < DIP.REQ_LEND_REL) return `Vyhoví až při vztahu ${DIP.REQ_LEND_REL}.`;
  if (!lendOffer(state, r, g)) return 'Země nemá nic, co by mohla postrádat.';
  return null;
}

/** Požádá přítele o výzbroj: stojí politickou moc a trochu vztahu; přítel pošle, co postrádá (`lendOffer`). */
export function requestLend(state, r, g) {
  if (lendRequestBlock(state, r, g)) return state;
  const x = lendOffer(state, r, g);
  const s = lendLease(state, g, r, x.eq, x.n);
  if (s === state) return state;
  return patch(payPP(s, r, DIP.REQ_LEND_PP), { rel: setRel(s.dip.rel, g, r, -DIP.REQ_LEND_COST - DIP.LEND_REL) });
}

// ------------------------------------------------------------ expediční sbor loutky
const ownDivs = (state, o) => { let n = 0; for (const d of state.mil.divs) if (d && d.o === o && !d.vo) n++; return n; };

/** Divize loutky `pup`, které může pán `ov` převzít jako expediční sbor (mimo boj, na území, kam pán smí), nejvýš `n`. */
export function forcesFree(state, ov, pup, n = 99) {
  const lim = Math.floor((ownDivs(state, pup) + volAway(state, pup, ov).length) * DIP.REQF_SHARE) - volAway(state, pup, ov).length;
  const out = [], divs = state.mil.divs;
  for (let id = 1; id < divs.length && out.length < Math.min(n, lim); id++) {
    const d = divs[id];
    if (d && d.o === pup && !d.vo && !d.b && canEnter(state.mil, ov, state.ctrl[d.p], state.dip)) out.push(id);
  }
  return out;
}

/** Proč pán `ov` nemůže požádat loutku `pup` o expediční sbor (český text), nebo null. */
export function forcesBlock(state, ov, pup) {
  if (!ok(ov) || !ok(pup) || state.dip.sub[pup] !== ov) return 'Není to vaše loutka.';
  if (!hasWar(state.mil, ov)) return 'O expediční sbor lze žádat jen ve válce.';
  if (volKind(state, pup, ov) !== 'exp') return 'Loutka s vámi nebojuje.';
  const lack = ppLack(state, ov, DIP.REQF_PP);
  if (lack) return lack;
  if (!forcesFree(state, ov, pup).length) return `Loutka nemá volné divize (dává nejvýš ${Math.round(DIP.REQF_SHARE * 100)} % armády).`;
  return null;
}

/** Pán převezme velení nad částí divizí loutky (nejvýš `n`); autonomie loutky vzroste. */
export function requestForces(state, ov, pup, n = 99) {
  if (forcesBlock(state, ov, pup)) return state;
  const s = sendVolunteers(state, pup, ov, forcesFree(state, ov, pup, n));
  if (s === state) return state;
  const au = s.dip.au.slice();
  au[pup] = Math.min(100, (au[pup] || 0) + DIP.REQF_AU);
  return patch(payPP(s, ov, DIP.REQF_PP), { au });
}

/** Vrátí expediční sbor loutce (zdarma). */
export const releaseForces = (state, ov, pup) => recallVolunteers(state, pup, ov);

// ------------------------------------------------------------ správa obsazených států
/** Smí `from` předat správu státu `s` spolubojovníkovi `to`? (český text, nebo null) */
export function giveCtrlBlock(state, from, to, s) {
  const w = getWorld();
  if (!ok(from) || !ok(to) || from === to || !(s > 0 && s < w.states.length)) return 'Neplatná volba.';
  const own = state.stateOwner[s];
  if (state.ctrl[w.states[s].cap] !== from) return 'Hlavní provincii státu nespravujete.';
  if (!own || own === from || !atWar(state.mil, from, own)) return 'Předat lze jen obsazený stát nepřítele.';
  if (!atWar(state.mil, to, own)) return 'Příjemce s vlastníkem státu neválčí.';
  if (atWar(state.mil, from, to) || hasCapitulated(state, to)) return 'Příjemce není spolubojovník.';
  return null;
}

/** Předá správu provincií státu `s`, které `from` drží, spolubojovníkovi `to`; cizí jednotky bez přístupu odejdou. */
export function giveControl(state, from, to, s) {
  if (giveCtrlBlock(state, from, to, s)) return state;
  const w = getWorld();
  let n = withCtx(state, (ctx) => {
    for (const p of w.states[s].v) if (ctx.ctrl[p] === from) setCtrl(ctx, p, to);
    evictStrangers(ctx);
  });
  n = patch(n, { rel: setRel(n.dip.rel, to, from, DIP.ACC_REL_GAIN) });
  return logAdd(n, { k: 'ctrl', a: from, b: to, s });
}

/** Přijme `h` žádost `r` o správu státu `s`? Jen spojenec v bloku a jen stát, na který má žadatel jádro nebo nárok. */
const ctrlAccepts = (state, h, r, s) => sameFaction(state, h, r) && (isCore(state, r, s) || claimsOf(state, r).includes(s));

/** Proč `r` nemůže požádat `h` o správu státu `s` (český text), nebo null. */
export function askCtrlBlock(state, r, h, s) {
  const b = giveCtrlBlock(state, h, r, s);
  if (b) return b === 'Hlavní provincii státu nespravujete.' ? 'Země hlavní provincii státu nespravuje.' : b;
  if (h === playerOf(state)) return 'O správě rozhoduje hráč sám.';
  const lack = ppLack(state, r, DIP.CTRL_PP);
  if (lack) return lack;
  if (!ctrlAccepts(state, h, r, s)) return 'Odmítne: stát předá jen spojenec v bloku a jen tomu, kdo má na stát jádro nebo nárok.';
  return null;
}

/** Požádá spolubojovníka o správu státu: stojí politickou moc, vstřícný spojenec ji předá hned. */
export function askControl(state, r, h, s) {
  if (askCtrlBlock(state, r, h, s)) return state;
  return giveControl(payPP(state, r, DIP.CTRL_PP), h, r, s);
}

/** Obsazené státy nepřátel, které `from` spravuje a které by šly předat `to` (na které má `to` jádro nebo nárok). */
export function ctrlCandidates(state, from, to) {
  const w = getWorld(), out = [];
  if (!ok(from) || !ok(to) || from === to) return out;
  const cl = new Set(claimsOf(state, to));
  for (let s = 1; s < w.states.length; s++) {
    if (state.ctrl[w.states[s].cap] !== from || !(cl.has(s) || isCore(state, to, s))) continue;
    if (!giveCtrlBlock(state, from, to, s)) out.push(s);
  }
  return out;
}

// ------------------------------------------------------------ vedení bloku
const facOf = (state, o) => { const t = tallyOwners(state)[o]; return t ? t.civ + t.mil : 0; };

/** Proč `o` nemůže zpochybnit vedení svého bloku (český text), nebo null. */
export function leadBlock(state, o) {
  if (!ok(o)) return 'Neplatná země.';
  const f = factionOf(state, o);
  if (!f) return 'Nejste v žádném bloku.';
  if (f.ldr === o) return 'Blok už vedete.';
  if (hasCapitulated(state, o) || state.dip.sub[o]) return 'Loutka ani kapitulovaná země blok nevede.';
  if (f.ldr === playerOf(state)) return 'Vedení hráčova bloku AI nezpochybňuje.';
  const a = facOf(state, o), b = facOf(state, f.ldr);
  if (a < b * DIP.LEAD_RATIO) return `Potřebujete aspoň ${DIP.LEAD_RATIO}× víc továren než vedoucí (máte ${a}, vedoucí ${b}).`;
  return ppLack(state, o, DIP.LEAD_PP);
}

/** Převezme vedení bloku: stojí politickou moc a vztah sesazeného vedoucího. */
export function contestLeadership(state, o) {
  if (leadBlock(state, o)) return state;
  const id = state.dip.fac[o], f = state.dip.facs[id], old = f.ldr;
  const facs = state.dip.facs.slice();
  facs[id] = { ...f, ldr: o };
  const s = patch(payPP(state, o, DIP.LEAD_PP), { facs, rel: setRel(state.dip.rel, old, o, -DIP.LEAD_REL) });
  return logAdd(s, { k: 'leader', o, x: old });
}

// ------------------------------------------------------------ podmíněná kapitulace
/** Postup ke kapitulaci 0–1 (podíl území v rukou nepřítele vůči hranici kapitulace země). */
export function surrenderProgress(state, o) {
  if (!ok(o)) return 0;
  return Math.min(1, vpHeld(state, o).share / Math.max(0.01, capLimitOf(o).share));
}

/** Proč `o` nemůže nabídnout podmíněnou kapitulaci (český text), nebo null. */
export function condBlock(state, o) {
  if (!ok(o) || hasCapitulated(state, o)) return 'Země už kapitulovala.';
  if (!hasWar(state.mil, o)) return 'Nejste ve válce.';
  const foes = enemiesOf(state.mil, o);
  if (foes.some((e) => isCivilWar(state, o, e))) return 'Občanská válka končí jen na bojišti.';
  if (state.dip.sub[o] && atWar(state.mil, state.dip.sub[o], foes[0])) return 'Loutka o kapitulaci nerozhoduje.';
  if (isMajor(o) && foes.some((e) => isMajor(e))) return 'Velmoci spolu bojují až do kapitulace.';
  const p = surrenderProgress(state, o);
  if (p < DIP.COND_MIN) return `Nabídnout lze až od ${Math.round(DIP.COND_MIN * 100)} % cesty ke kapitulaci (teď ${Math.round(p * 100)} %).`;
  for (const e of foes) {   // útočník (válka s cílem) chce rychlé tažení dokončit – podmínky přijme až po čase jako bílý mír (M66)
    const since = state.dip.since[pairKey(o, e)];
    if (state.dip.goal[`${e}>${o}`] && since != null && (state.tick - since) / 24 < DIP.WAR_LOCK_DAYS) return `Útočník chce válku dokončit a podmínky zatím odmítá (prvních ${DIP.WAR_LOCK_DAYS} dní války).`;
  }
  return null;
}

/**
 * Podmíněná kapitulace: země odstoupí státy, které nepřítel obsadil, a válka pro ni skončí; zbytek země zůstane samostatný
 * (územní mír jako po příměří, bez exilu a bez konference). Protivníci, kteří vyhrávají, ji přijmou vždy.
 */
export function condSurrender(state, o) {
  if (condBlock(state, o)) return state;
  const n = capitulate(state, o, { armistice: true, peace: true, noExile: true });
  return n === state ? state : logAdd(n, { k: 'condsur', o });
}
