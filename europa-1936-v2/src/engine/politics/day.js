// Denní krok politiky (M21): politická moc, přiblížení stability a podpory války k cílům, AI-lite zemí bez hráče (zákony za války, poradci).
import { getWorld } from '../world.js';
import { LAWS, LAW_CATS, ADVISORS, ADV_SLOT_IDS, ADVISOR_IDS } from '../../data/politics/index.js';
import { hasWar } from '../army/war.js';
import { tallyOwners } from '../industry/core.js';
import { POL } from './constants.js';
import { polModsOf, lawBlock, lawCtx, ppIncome, warStance, wearinessOf, threatWs, withLaw, mobHours } from './core.js';
import { polBase } from './setup.js';
import { partiesDay, ideologyOf, startIdeology } from './parties.js';
import { POL_IDEO } from '../../data/politics/national.js';
import { electionsDay } from './elections.js';
import { personaOf } from '../ai/persona.js';
import { advOptions, advBlock } from './advisors.js';
import { rand01 } from '../nat/core.js';
import { ADV_SLOTS } from '../../data/politics/advisors.js';

const step = (v, target, d) => (v < target ? Math.min(target, v + d) : Math.max(target, v - d));
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/** Rozdíl základu stability a podpory války nové vlády proti výchozí (0, dokud k převratu nedošlo). */
function govBase(state, o) {
  const g = ideologyOf(state, o), s0 = startIdeology(o);
  if (g === s0) return { stab: 0, ws: 0 };
  return { stab: (POL_IDEO[g]?.stab ?? 0) - (POL_IDEO[s0]?.stab ?? 0), ws: (POL_IDEO[g]?.ws ?? 0) - (POL_IDEO[s0]?.ws ?? 0) };
}

/** Cíle stability a podpory války země. */
export function targetsOf(state, o, own, occ) {
  const b = polBase(getWorld().owners[o].tag), m = polModsOf(state, o);
  const g = govBase(state, o);   // M72: po převratu platí základ nové vlády
  const ww = wearinessOf(state, o);   // P16: válečná únava ze ztrát
  const stab = clamp01(b.stab + g.stab + m.stab - Math.min(POL.OCC_MAX, occ * POL.OCC_STAB) - ww.stab);
  const st = hasWar(state.mil, o) ? warStance(state, o) : null;   // P13: útočná / obranná válka
  const ws = clamp01(b.ws + g.ws + m.ws + (st === null ? 0 : POL.WAR_WS + (st === 'off' ? POL.OFF_WS : st === 'def' ? POL.DEF_WS : 0)) - ww.ws + threatWs(state, o));
  return { stab, ws };
}

/** AI-lite: za války zvýší zákon ekonomiky nebo odvodu (nejlevnější dostupný krok vpřed), jinak najme nejlevnějšího poradce do prázdného slotu. */
/**
 * P11: zákon, na který AI šetří politickou moc – první z přání (válka: další krok ekonomiky a odvodu; diktatury propaganda;
 * válka: přesčasy / pracovní povinnost, demokracie cenzura), kterému brání jen nedostatek moci. `{ cat, id, pp }` nebo null.
 */
export function aiLawWish(state, o) {
  const own = state.pol.own[o], ctx = lawCtx(state, o), rich = { ...own, pp: Infinity };
  const fc = ctx.ideo === 'fascism' || ctx.ideo === 'communism', want = [];
  if (ctx.war) for (const cat of ['eco', 'con']) {
    const order = LAW_CATS[cat].order, id = order[order.indexOf(own.laws[cat]) + 1];
    if (id && LAWS[cat][id].ai !== false) want.push([cat, id]);
  }
  if (fc) want.push(['prs', 'prop']);
  if (ctx.war) { want.push(['lab', fc ? 'forced' : 'over']); if (ctx.ideo === 'democracy') want.push(['prs', 'cens']); }
  for (const [cat, id] of want) if (!lawBlock(rich, cat, id, ctx) && own.pp < LAWS[cat][id].pp) return { cat, id, pp: LAWS[cat][id].pp };
  return null;
}

/** P11: kolik politické moci AI drží stranou pro zákon (0 = nic). Volitelné výdaje AI ji nechávají být. */
export function aiReserve(state, o) {
  const w = aiLawWish(state, o);
  return w ? w.pp : 0;
}

function aiMove(state, o, own) {
  if (hasWar(state.mil, o)) {
    const ctx = lawCtx(state, o);
    for (const cat of ['eco', 'con']) {
      const order = LAW_CATS[cat].order, at = order.indexOf(own.laws[cat]);
      for (let i = order.length - 1; i > at; i--) {
        if (LAWS[cat][order[i]].ai !== false && !lawBlock(own, cat, order[i], ctx)) return withLaw(state, o, { ...own, pp: own.pp - LAWS[cat][order[i]].pp }, cat, order[i]);   // P19: rychlost mobilizace
      }
    }
  }
  const wish = aiLawWish(state, o);   // P11: šetří na důležitý zákon – poradce najme, jen když po zaplacení na zákon zbude
  for (const slot of ADV_SLOT_IDS) {
    if (own.adv[slot]) continue;
    let opts = advOptions(state, o, slot).filter((id) => !advBlock(state, o, id)).sort((a, b) => ADVISORS[a].pp - ADVISORS[b].pp || (a < b ? -1 : 1));
    if (ADV_SLOTS[slot].hc && opts.length) {   // F4: náčelníka generálního štábu volí AI podle stylu velení, ostatní náčelníky podle země
      const want = slot === 'army' ? personaOf(state, o).hc : null;
      const wt = want && ADVISORS[want] && ADVISORS[want].trait, pick = want && (opts.includes(want) ? want : opts.find((x) => ADVISORS[x].trait === wt));
      opts = [pick || opts[Math.floor(rand01(0, o, `nacelnik:${slot}`) * opts.length)]];
    }
    if (opts.length && own.pp >= ADVISORS[opts[0]].pp + 50 && !(wish && own.pp - ADVISORS[opts[0]].pp < wish.pp)) return { ...own, pp: own.pp - ADVISORS[opts[0]].pp, adv: { ...own.adv, [slot]: opts[0] } };
  }
  // P10: nové zákony – diktatury propagandu, za války přesčasy nebo pracovní povinnost a demokracie cenzuru
  const ctx = lawCtx(state, o), fc = ctx.ideo === 'fascism' || ctx.ideo === 'communism', want = [];
  if (fc) want.push(['prs', 'prop']);
  if (ctx.war) { want.push(['lab', fc ? 'forced' : 'over']); if (ctx.ideo === 'democracy') want.push(['prs', 'cens']); }
  for (const [cat, id] of want) {
    if (own.laws[cat] === id || lawBlock(own, cat, id, ctx)) continue;   // P11: hned, jak AI na zákon našetří
    return withLaw(state, o, { ...own, pp: own.pp - LAWS[cat][id].pp }, cat, id);
  }
  return null;
}

export function politicsDay(state) {
  const w = getWorld();
  const player = state.player ? w.ownerIdx[state.player] : 0;
  const tally = tallyOwners(state);
  let arr = state.pol.own, copy = false, structural = false;
  for (let o = 1; o < arr.length; o++) {
    const cur = arr[o];
    if (!cur) continue;
    let next = cur;
    if (o !== player) { const mv = aiMove(state, o, cur); if (mv) { next = mv; structural = true; } }
    if (next.mob && state.tick - next.mob.t >= mobHours(state, o)) { const { mob, ...rest } = next; void mob; next = rest; }   // P19: mobilizace dokončena
    const t = targetsOf(state, o, next, tally[o].occ);
    const stab = step(next.stab, t.stab, POL.DRIFT), ws = step(next.ws, t.ws, POL.DRIFT);
    const pp = Math.min(POL.PP_MAX, next.pp + ppIncome(next.stab));   // P12: příjem podle stability
    if (stab !== next.stab || ws !== next.ws || pp !== next.pp || next !== cur) {
      if (!copy) { arr = arr.slice(); copy = true; }
      arr[o] = { ...next, stab, ws, pp };
    }
  }
  const s = copy ? { ...state, pol: { ver: state.pol.ver + (structural ? 1 : 0), own: arr } } : state;
  return electionsDay(partiesDay(s, (o) => hasWar(s.mil, o)));   // M72: podpora stran a převraty; F4: volby v demokraciích
}
