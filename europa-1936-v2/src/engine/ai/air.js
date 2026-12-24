// AI: letectvo (M30). Používá stejné příkazy jako hráč: build (letiště), addLine / setLineFactories (letecké linky), formWing, setMission.
import { getWorld } from '../world.js';
import { PLANES, PLANE_IDS } from '../../data/air/planes.js';
import { freeMode } from './free.js';
import { isUnlocked } from '../research/core.js';
import { build, addLine, setLineFactories } from '../industry/commands.js';
import { industryOf } from '../industry/selectors.js';
import { slotsOf, slotsUsed } from '../industry/core.js';
import { I } from '../industry/constants.js';
import { hasWar, enemiesOf } from '../army/war.js';
import { formWing, setMission } from '../air/commands.js';
import { basesOf, afbOf, radarOf, stateKm, wingsOf } from '../air/core.js';
import { frontEdges } from '../army/selectors.js';
import { AIR } from '../air/constants.js';
import { nukeView, dropNuke } from '../air/nuke.js';
import { fuelRatio, FUEL } from '../fuel/index.js';
import { AI } from './constants.js';

/** Stát země `o`, kde má smysl postavit letiště (už má letiště < max, nejvíc vítězných bodů). */
function baseState(state, o) {
  const w = getWorld();
  let best = 0, bk = -1;
  for (let s = 1; s < w.states.length; s++) {
    if (state.stateOwner[s] !== o || state.ctrl[w.states[s].cap] !== o) continue;
    const lvl = afbOf(state.ind, s);
    if (lvl >= AIR.BASE_MAX || state.ind.build.some((b) => b.s === s && b.k === 'afb')) continue;
    const vp = w.states[s].v.reduce((a, p) => a + w.vp[p], 0);
    const k = vp * 10 + (lvl ? 5 : 0) + w.states[s].p / 1000;
    if (k > bk) { bk = k; best = s; }
  }
  return best;
}

/** Stát země `o`, kde se hodí radar (M50): už má letiště a radar < 2, nejvíc vítězných bodů; 0 = žádný. */
function radarState(state, o) {
  const w = getWorld();
  let best = 0, bk = -1;
  for (let s = 1; s < w.states.length; s++) {
    if (state.stateOwner[s] !== o || state.ctrl[w.states[s].cap] !== o || !afbOf(state.ind, s) || radarOf(state.ind, s) >= 2) continue;
    if (state.ind.build.some((b) => b.s === s && b.k === 'radar')) continue;
    const k = w.states[s].v.reduce((a, p) => a + w.vp[p], 0) * 10 + afbOf(state.ind, s);
    if (k > bk) { bk = k; best = s; }
  }
  return best;
}

/** Stát s frontou (provincie hranicí s nepřítelem) nejbližší základně `from` a v doletu `range`; 0 = žádný. */
/** P19: stát v doletu s nejvíc vlastními divizemi bez zásob (zásobování ze vzduchu), nebo 0. */
function lowSupplyState(state, o, from, range) {
  const w = getWorld(), cnt = new Map();
  for (const d of state.mil.divs) if (d && d.o === o && d.sup < 0.6) { const s = w.provState[d.p]; cnt.set(s, (cnt.get(s) || 0) + 1); }
  let best = 0, bn = 0;
  for (const [s, n] of cnt) if (n > bn && stateKm(from, s) <= range) { bn = n; best = s; }
  return best;
}

/**
 * O2: státy s frontou země `o` (vlastní provincie u nepřítele) v pořadí hran fronty, bez opakování – paměť podle hran fronty, kontroly a válek
 * (opakovaný stát nemůže být blíž než poprvé, výsledek hledání nejbližšího je stejný jako při průchodu všemi hranami).
 */
const frontMemo = new WeakMap();
function frontStates(state, o) {
  const edges = frontEdges(state);
  let m = frontMemo.get(edges);
  if (!m || m.ctrl !== state.ctrl || m.wars !== state.mil.wars) { m = { ctrl: state.ctrl, wars: state.mil.wars, by: new Map() }; frontMemo.set(edges, m); }
  let list = m.by.get(o);
  if (!list) {
    const w = getWorld(), foes = new Set(enemiesOf(state.mil, o)), seen = new Set();
    list = [];
    const add = (mine, theirs) => {
      if (state.ctrl[mine] !== o || !foes.has(state.ctrl[theirs])) return;
      const st = w.provState[mine];
      if (!seen.has(st)) { seen.add(st); list.push(st); }
    };
    for (const k of edges) { const a = Math.floor(k / 4096), b = k % 4096; add(a, b); add(b, a); }
    m.by.set(o, list);
  }
  return list;
}

export function frontState(state, o, from, range) {
  let best = 0, bk = Infinity;
  for (const s of frontStates(state, o)) {
    const km = stateKm(from, s);
    if (km <= range && km < bk) { bk = km; best = s; }
  }
  return best;
}

/** O2: nepřátelské státy země `o` v pořadí indexu – paměť podle vlastníků států a válek. */
const foeMemo = new WeakMap();
function foeStates(state, o) {
  let m = foeMemo.get(state.stateOwner);
  if (!m || m.wars !== state.mil.wars) { m = { wars: state.mil.wars, by: new Map() }; foeMemo.set(state.stateOwner, m); }
  let list = m.by.get(o);
  if (!list) {
    const w = getWorld(), foes = new Set(enemiesOf(state.mil, o));
    list = [];
    for (let s = 1; s < w.states.length; s++) if (foes.has(state.stateOwner[s])) list.push(s);
    m.by.set(o, list);
  }
  return list;
}

/** Nepřátelský stát v doletu s nejvíc továrnami (cíl bombardování); 0 = žádný. */
export function bombTarget(state, o, from, range) {
  const w = getWorld();
  let best = 0, bk = -1;
  for (const s of foeStates(state, o)) {
    if (stateKm(from, s) > range) continue;
    const e = state.ind.st[s];
    const k = e.civ + e.mil * 1.5 + 0.01 * w.states[s].p;
    if (k > bk) { bk = k; best = s; }
  }
  return best;
}

export function aiAir(state, o) {
  const war = hasWar(state.mil, o);
  if (war && state.air.nuke && state.air.nuke[o] && state.air.nuke[o].n > 0) {   // M82: hotovou bombu AI svrhne na nepřátelský stát s nejvíc továrnami v dosahu
    const t = nukeView(state, o).targets.find((x) => !x.block && x.fac >= AI.NUKE_MIN_FAC);
    if (t) return dropNuke(state, o, t.s);
  }
  let sum = industryOf(state, o);
  const air = state.air;
  const have = {};
  for (const t of PLANE_IDS) have[t] = PLANES[t].carrier ? 0 : (air.pool[o][t] || 0);   // M90: palubní letouny nepotřebují letiště
  for (const wg of wingsOf(air.wings, o)) have[wg.t] += wg.n;
  const total = PLANE_IDS.reduce((a, t) => a + have[t], 0);
  const bases = basesOf(state, o);
  const cap = bases.reduce((a, b) => a + b.cap, 0);
  // letiště: když kapacita nestačí na letadla v rezervě a ve výrobě
  const queued = sum.build.filter((b) => b.k === 'afb').length;
  if (total + 20 > cap && !queued && sum.build.length < AI.QUEUE && sum.civ > 0) {
    const s = baseState(state, o);
    if (s) state = build(state, s, 'afb');
  }
  // radar: ve válce nebo s aspoň 40 letadly, jeden po druhém
  if ((war || total >= 40) && !sum.build.some((b) => b.k === 'radar') && sum.build.length < AI.QUEUE && sum.civ > 0) {
    const s = radarState(state, o);
    if (s) state = build(state, s, 'radar');
  }
  // linky: podíl vojenských továren na letadla; po jedné továrně za den ubere největší pozemní lince
  sum = industryOf(state, o);
  const airFac = sum.lines.filter((l) => l.air).reduce((a, l) => a + l.fac, 0);
  const target = Math.floor(sum.mil * (war ? AI.AIR_SHARE_WAR : AI.AIR_SHARE) + 0.5);
  if (airFac < target && cap > total) {
    const want = PLANE_IDS.filter((t) => !PLANES[t].carrier && (!PLANES[t].free || freeMode(state)) && isUnlocked(state, o, PLANES[t].unlock)).sort((a, b) => {   // P19: nové typy jen ve volné hře
      const k = (t) => (have[t] + 8 * sum.lines.filter((l) => l.eq === t).reduce((x, l) => x + l.fac, 0)) / (t === 'sti' ? 1.4 : t === 'str' ? 0.3 : 1);
      return k(a) - k(b);
    })[0];
    if (want) {
      if (sum.milFree < 1) {
        const big = sum.lines.filter((l) => !l.naval && !l.air).sort((a, b) => b.fac - a.fac)[0];
        if (big && big.fac > 1) state = setLineFactories(state, big.id, big.fac - 1);
      }
      const cur = industryOf(state, o);
      const line = cur.lines.find((l) => l.eq === want && l.fac < I.LINE_MAX_FAC);
      const next = cur.milFree > 0 ? (line ? setLineFactories(state, line.id, line.fac + 1) : addLine(state, o, want, 1)) : state;
      state = next;
    }
  }
  // křídla: rezerva se sestaví do křídel na letišti s největším volným místem
  for (const t of PLANE_IDS) {
    const n = state.air.pool[o][t] || 0;
    if (n < 12 || PLANES[t].carrier) continue;   // M90: palubní letouny doplňují paluby, ne křídla
    const b = basesOf(state, o).sort((x, y) => y.free - x.free)[0];
    if (b && b.free >= 12) state = formWing(state, o, t, Math.min(n, b.free, 120), b.s);
  }
  // mise: křídla bez mise (nebo s neplatným cílem) dostanou úkol
  const dry = fuelRatio(state, o) < FUEL.LOW;   // M87: při vážném nedostatku paliva se nebombarduje
  for (const wg of wingsOf(state.air.wings, o)) {
    const range = PLANES[wg.t].range;
    if (dry && wg.m === 'bomb') { state = setMission(state, wg.id, null); continue; }   // M87: bez paliva bombardéry nelétají
    if (wg.m) {
      // bombardování končí mírem; podpora a hlídky se přehodnotí, když fronta zmizí
      if (wg.m === 'bomb' && state.stateOwner[wg.to] && hasWar(state.mil, o)) continue;
      if (wg.m === 'cas' && war) continue;
      if ((wg.m === 'nav' || wg.m === 'int' || wg.m === 'port') && war) continue;   // S9: i úder na přístav   // F4c: úder na lodě a stíhání řídí aiAirMissions
    }
    let next = state;
    if (wg.t === 'sti' || wg.t === 'tst') {   // P19: těžký stíhač jako stíhač
      const z = war ? frontState(state, o, wg.s, range) : 0;
      next = setMission(state, wg.id, 'air', z || wg.s);
    } else if (war && (wg.t === 'bit' || wg.t === 'tac')) {
      const z = frontState(state, o, wg.s, range);
      next = z ? setMission(state, wg.id, 'cas', z) : state;
      if (next === state && wg.t === 'tac' && !dry) { const b = bombTarget(state, o, wg.s, range); if (b) next = setMission(state, wg.id, 'bomb', b); }
    } else if (war && wg.t === 'str' && !dry) {
      const b = bombTarget(state, o, wg.s, range);
      if (b) next = setMission(state, wg.id, 'bomb', b);
    } else if (war && wg.t === 'trn') {   // P19: zásobování ze vzduchu divizím bez zásob
      const z = lowSupplyState(state, o, wg.s, range);
      next = z ? setMission(state, wg.id, 'sup', z) : wg.m ? setMission(state, wg.id, null) : state;
    } else if (war && wg.t === 'prz') {   // P19: průzkum nad frontou
      const z = frontState(state, o, wg.s, range);
      next = z ? setMission(state, wg.id, 'rec', z) : state;
    } else if (!war && freeMode(state)) {   // P19: ve volné hře letectvo v míru cvičí (zkušenosti letectva)
      if (wg.m !== 'tr') next = setMission(state, wg.id, 'tr', wg.s);
    } else if (wg.m && !war) next = setMission(state, wg.id, null);
    state = next;
  }
  return state;
}
