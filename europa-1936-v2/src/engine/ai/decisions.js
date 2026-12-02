// AI: rozhodnutí (M35); P11: bez utrácení moci ušetřené na zákon (`aiLawWish`). Stejný příkaz jako hráč (takeDecision), jednou týdně, jen z rezervy politické moci (nad cenou ještě 40).
import { DECISIONS } from '../../data/nat/decisions.js';
import { decisionBlock, takeDecision } from '../nat/decisions.js';
import { aiLawWish } from '../politics/day.js';

export function aiDecisions(state, o) {
  if (state.tick % (24 * 7) !== 0) return state;
  const pp = state.pol.own[o].pp, wish = aiLawWish(state, o);   // P11: rozhodnutí jen z peněz, které nejsou ušetřené na zákon
  for (const d of DECISIONS) {
    if (!d.ai || pp < d.cost + 40 || (wish && pp - d.cost < wish.pp) || decisionBlock(state, o, d.id)) continue;
    return takeDecision(state, o, d.id);
  }
  return state;
}
