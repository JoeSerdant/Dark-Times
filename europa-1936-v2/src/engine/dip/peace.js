// P19: rozšíření mírové konference a kapitulace (jako v HOI4 od By Blood Alone):
//  – akce nad státem poraženého během dražby: demilitarizace (pásmo na `DMZ_YEARS` let), demontáž průmyslu (polovina továren státu
//    přejde do států účastníka) a těžební práva (suroviny státu na `RIGHTS_YEARS` let těží účastník);
//  – válečné reparace: poražený odvádí vítězi podíl civilních továren na `REP_YEARS` let;
//  – vynucená vláda: hlavní vítěz místo loutky nebo anexe dosadí poraženému vlastní ideologii a země zůstane samostatná;
//  – kořist: při kapitulaci přejde část skladu výzbroje a paliva poraženého na zemi, která dobyla nejvíc.
import { getWorld } from '../world.js';
import { DIP } from './constants.js';
import { logAdd } from '../log.js';
import { addDmz, isDmz } from './claims.js';
import { slotsOf, slotsUsed } from '../industry/core.js';
import { pushParty, ideologyOf, changeGov } from '../politics/parties.js';

export const CONF_ACTS = {
  demil: { n: 'Demilitarizace', info: 'Stát se stane demilitarizovaným pásmem: poražený v něm nesmí stavět vojenské stavby.' },
  dis: { n: 'Demontáž průmyslu', info: 'Polovina civilních a vojenských továren státu přejde do vašich států s volnými sloty.' },
  rights: { n: 'Těžební práva', info: 'Suroviny státu budete na několik let těžit vy.' },
};

const patchDip = (state, p) => ({ ...state, dip: { ...state.dip, ...p, ver: state.dip.ver + 1 } });
const patchInd = (state, p) => ({ ...state, ind: { ...state.ind, ...p, ver: state.ind.ver + 1 } });
const confOf = (state, id) => state.dip.conf.find((c) => c.id === id);
const setRec = (state, id, p) => patchDip(state, { conf: state.dip.conf.map((x) => (x.id === id ? { ...x, ...p } : x)) });
const playerOf = (state) => (state.player ? getWorld().ownerIdx[state.player] : 0);
const facIn = (state, s) => { const e = state.ind.st[s] || {}; return (e.civ || 0) + (e.mil || 0); };
const resIn = (state, s) => { const e = state.ind.st[s] || {}; let n = 0; for (const r in e.res || {}) n += e.res[r]; return n; };
const valueOf = (state, s) => { const w = getWorld(), e = state.ind.st[s] || {}; let v = 1 + 2 * ((e.civ || 0) + (e.mil || 0) + (e.dok || 0)); for (const p of w.states[s].v) v += w.vp[p]; return v; };

/** Drží někdo těžební práva ke státu `s`? Vrací { o, t } nebo null. */
export const rightsOf = (state, s) => (state.ind.rr && state.ind.rr[s]) || null;

/** Cena akce `a` nad státem `s` poraženého pro účastníka `c` v konferenci `rec` (body), nebo null, když akce nejde. */
export function actCost(state, rec, c, s, a) {
  if (!rec || rec.ph !== 'bid' || !CONF_ACTS[a] || state.stateOwner[s] !== rec.loser || !(rec.order || []).includes(c)) return null;
  if (a === 'demil' && isDmz(state, s)) return null;
  if (a === 'dis' && facIn(state, s) < 2) return null;
  if (a === 'rights' && (!resIn(state, s) || rightsOf(state, s))) return null;
  const k = a === 'demil' ? DIP.CONF_DEMIL : a === 'dis' ? DIP.CONF_DIS : DIP.CONF_RIGHTS;
  return Math.max(1, Math.ceil(valueOf(state, s) * k));
}

/** Přesune `n` továren druhu `kind` ze státu `s` do států země `c` s volnými sloty (nejdřív hlavní město); co se nevejde, zanikne. */
function moveFactories(state, s, c, kind, n) {
  const w = getWorld();
  let st = state.ind.st.slice();
  st[s] = { ...st[s], [kind]: Math.max(0, (st[s][kind] || 0) - n) };
  let ind = { ...state.ind, st };
  const capS = w.provState[w.owners[c].cap];
  const mine = [];
  for (let x = 1; x < w.states.length; x++) if (state.stateOwner[x] === c && state.ctrl[w.states[x].cap] === c && st[x]) mine.push(x);
  mine.sort((a, b) => (a === capS ? -1 : b === capS ? 1 : a - b));
  let left = n;
  for (const x of mine) {
    while (left > 0 && slotsUsed(ind, x) < slotsOf(ind, x)) {
      st = ind.st === st ? st : ind.st.slice();
      st[x] = { ...st[x], [kind]: (st[x][kind] || 0) + 1 };
      ind = { ...ind, st };
      left--;
    }
    if (!left) break;
  }
  return { ...state, ind: { ...ind, ver: state.ind.ver + 1 } };
}

/** Provede akci `a` účastníka `c` nad státem `s` (bez kontroly tahu); body se odečtou. */
export function doAct(state, id, c, s, a) {
  const rec = confOf(state, id), cost = actCost(state, rec, c, s, a);
  if (cost == null || cost > (rec.pts[c] || 0)) return state;
  let n = state;
  if (a === 'demil') n = addDmz(n, [s], DIP.DMZ_YEARS);
  else if (a === 'dis') {
    const e = n.ind.st[s] || {};
    const civ = Math.floor((e.civ || 0) * DIP.DIS_SHARE), mil = Math.floor((e.mil || 0) * DIP.DIS_SHARE);
    if (civ) n = moveFactories(n, s, c, 'civ', civ);
    if (mil) n = moveFactories(n, s, c, 'mil', mil);
  } else if (a === 'rights') n = patchInd(n, { rr: { ...(n.ind.rr || {}), [s]: { o: c, t: n.tick + DIP.RIGHTS_YEARS * 365 * 24 } } });
  const r2 = confOf(n, id);
  n = setRec(n, id, { pts: { ...r2.pts, [c]: r2.pts[c] - cost }, log: [...r2.log, { c, s, a }] });
  return logAdd(n, { k: 'confact', o: c, x: rec.loser, y: a, s });
}

/** Tah AI, když už nemá co vzít: menší vítěz (ne hlavní, ten rozhoduje o zbytku země) utratí body za demontáž nebo těžební práva. */
export function aiAct(state, rec, c) {
  if (!rec || c === rec.top) return null;
  let best = null, bv = 0;
  for (let s = 1; s < getWorld().states.length; s++) {
    if (state.stateOwner[s] !== rec.loser) continue;
    for (const a of ['dis', 'rights']) {
      const cost = actCost(state, rec, c, s, a);
      if (cost == null || cost > rec.pts[c]) continue;
      const v = (a === 'dis' ? facIn(state, s) * 2 : resIn(state, s) / 4) / cost;
      if (v > bv) { bv = v; best = { s, a }; }
    }
  }
  return best;
}

/** Akce hráče na tahu v konferenci (`a` = demil | dis | rights); po ní hrají AI (jako u převzetí státu). */
export function confAct(state, id, s, a, run) {
  const rec = confOf(state, id), me = playerOf(state);
  if (!rec || rec.ph !== 'bid' || rec.turn !== me) return state;
  const n = doAct(state, id, me, s, a);
  return n === state || !run ? n : run(n, id, me);
}

/** Akce nad státy poraženého pro hráče: [{ s, name, acts: [{ a, cost, block }] }] (pro rozhraní). */
export function confActs(state, id) {
  const rec = confOf(state, id), me = playerOf(state), w = getWorld();
  if (!rec || rec.ph !== 'bid') return [];
  const mine = rec.turn === me, pts = rec.pts[me] || 0, out = [];
  for (let s = 1; s < w.states.length; s++) {
    if (state.stateOwner[s] !== rec.loser) continue;
    const acts = Object.keys(CONF_ACTS).map((a) => {
      const cost = actCost(state, rec, me, s, a);
      return { a, cost, block: cost == null ? 'Tuto akci nad státem nelze provést.' : !mine ? 'Nejste na tahu.' : cost > pts ? `Chybí body (${cost - pts}).` : null };
    }).filter((x) => x.cost != null);
    if (acts.length) out.push({ s, name: w.states[s].n, acts });
  }
  return out;
}

/** Vynucená vláda (fáze rozhodnutí o zbytku): poražený přijme ideologii vítěze a zůstane samostatný. */
export function confGov(state, id) {
  const c = confOf(state, id);
  if (!c || c.ph === 'bid' || ideologyOf(state, c.loser) === ideologyOf(state, c.victor)) return state;
  const i = ideologyOf(state, c.victor);
  let n = changeGov(pushParty(state, c.loser, i, 40), c.loser, i);
  const cap = n.dip.cap.slice(); cap[c.loser] = 0;
  n = patchDip(n, { cap, conf: n.dip.conf.filter((x) => x.id !== id) });
  return logAdd(n, { k: 'forcegov', o: c.victor, x: c.loser });
}

/** Válečné reparace (fáze rozhodnutí o zbytku): poražený zůstane samostatný a odvádí vítězi podíl civilních továren. */
export function confReparations(state, id) {
  const c = confOf(state, id);
  if (!c || c.ph === 'bid') return state;
  const cap = state.dip.cap.slice(); cap[c.loser] = 0;
  let n = patchDip(state, { cap, conf: state.dip.conf.filter((x) => x.id !== id) });
  n = patchInd(n, { rep: [...(n.ind.rep || []).filter((r) => r.a !== c.loser), { a: c.loser, b: c.victor, t: n.tick + DIP.REP_YEARS * 365 * 24 }] });
  return logAdd(n, { k: 'reparations', o: c.victor, x: c.loser });
}

/** Kořist při kapitulaci: země `top` získá podíl skladu výzbroje a paliva poraženého `loser`. */
export function lootOnFall(state, loser, top) {
  if (!top || top === loser) return state;
  let n = state;
  const st = state.mil.stock && state.mil.stock[loser];
  if (st) {
    const a = { ...st }, b = { ...(state.mil.stock[top] || {}) };
    let any = false;
    for (const e in st) { const k = Math.floor((st[e] || 0) * DIP.LOOT); if (k > 0) { a[e] -= k; b[e] = (b[e] || 0) + k; any = true; } }
    if (any) { const stock = state.mil.stock.slice(); stock[loser] = a; stock[top] = b; n = { ...n, mil: { ...n.mil, stock, ver: n.mil.ver + 1 } }; }
  }
  const fl = n.ind.fuel;
  if (fl && fl[loser] && fl[top] && fl[loser].s > 0) {
    const k = fl[loser].s * DIP.LOOT, fuel = fl.slice();
    fuel[loser] = { ...fl[loser], s: fl[loser].s - k };
    fuel[top] = { ...fl[top], s: fl[top].s + k };
    n = patchInd(n, { fuel });
  }
  return n === state ? state : logAdd(n, { k: 'loot', o: top, x: loser });
}

/** Denně: konec těžebních práv a reparací (lhůta, zánik nebo kapitulace stran, změna vlastníka státu). */
export function peaceDay(state) {
  const rr = state.ind.rr, rep = state.ind.rep;
  let nrr = rr, nrep = rep;
  if (rr) for (const k in rr) {
    const r = rr[k];
    if (r.t <= state.tick || state.dip.cap[r.o] || state.stateOwner[k] === r.o) { if (nrr === rr) nrr = { ...rr }; delete nrr[k]; }
  }
  if (rep && rep.length) nrep = rep.filter((r) => r.t > state.tick && !state.dip.cap[r.a] && !state.dip.cap[r.b]);
  if (nrr === rr && (!rep || nrep.length === rep.length)) return state;
  return patchInd(state, { ...(nrr !== rr ? { rr: nrr } : {}), ...(rep && nrep.length !== rep.length ? { rep: nrep } : {}) });
}
