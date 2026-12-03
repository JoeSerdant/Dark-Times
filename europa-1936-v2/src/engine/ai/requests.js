// P19: AI a nové volby z dávky P19 (týdně, bez náhody): remilitarizace demilitarizovaného pásma, noční nálety strategických bombardérů,
// a bez historické AI (`freeMode`) i podmíněná kapitulace, expediční sbory loutek, žádosti o výzbroj, předání správy obsazených států
// spojencům s nárokem a zpochybnění vedení bloku. S historickou AI tyto volby nechává na kolejích, aby se nezměnil průběh války.
import { hasWar, enemiesOf } from '../army/war.js';
import { DIP } from '../dip/constants.js';
import { remilBlock, remilitarize } from '../dip/claims.js';
import { ideologyOf } from '../politics/parties.js';
import { setWingTime } from '../air/commands.js';
import { freeMode } from './free.js';
import { playerOf } from './core.js';
import { campOf } from '../dip/core.js';
import { subjectsOf } from '../dip/subjects.js';
import {
  condBlock, condSurrender, surrenderProgress, forcesBlock, requestForces, lendRequestBlock, requestLend, ctrlCandidates, giveControl, leadBlock, contestLeadership,
} from '../dip/requests.js';

const COND_AI = 0.8;   // AI nabídne podmíněnou kapitulaci až blízko kapitulace

/** Strategické bombardéry s misí bombardování létají v noci (menší ztráty), ostatní ve dne i v noci. */
function wingTimes(state, o) {
  const wings = state.air ? state.air.wings : [];
  for (let id = 1; id < wings.length; id++) {
    const wg = wings[id];
    if (wg && wg.o === o && wg.t === 'str' && wg.m === 'bomb' && !wg.dn) state = setWingTime(state, id, 2);
  }
  return state;
}

export function aiRequests(state, o) {
  if ((Math.floor(state.tick / 24) + o) % 7 !== 3) return state;
  const war = hasWar(state.mil, o), free = freeMode(state);
  // remilitarizace: ve válce vždy, v míru jen nedemokracie bez historické AI s rezervou politické moci
  if (!remilBlock(state, o) && (war || (free && ideologyOf(state, o) !== 'democracy' && state.pol.own[o].pp >= DIP.REMIL_PP + 100))) state = remilitarize(state, o);
  if (war) state = wingTimes(state, o);
  if (!free) return state;
  const pl = playerOf(state);
  if (war) {
    // podmíněná kapitulace (ne vůči hráči – o té rozhoduje hráč sám nabídkou)
    if (surrenderProgress(state, o) >= COND_AI && !condBlock(state, o) && !enemiesOf(state.mil, o).includes(pl)) return condSurrender(state, o);
    for (const p of subjectsOf(state, o)) if (!forcesBlock(state, o, p)) { state = requestForces(state, o, p, 4); break; }
    for (const g of campOf(state, o)) if (g !== o && g !== pl && !lendRequestBlock(state, o, g)) { state = requestLend(state, o, g); break; }
    let gave = 0;
    for (const t of campOf(state, o)) {
      if (t === o || gave >= 2) continue;
      for (const s of ctrlCandidates(state, o, t)) { if (gave >= 2) break; const n = giveControl(state, o, t, s); if (n !== state) { state = n; gave++; } }
    }
  } else if (!leadBlock(state, o)) state = contestLeadership(state, o);
  return state;
}
