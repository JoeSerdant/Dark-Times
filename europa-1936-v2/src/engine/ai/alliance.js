// P24: spojenectví proti společnému nepříteli (jen volná historie – historická AI drží bloky z dat, koleje se nemění).
// Jednou za `AI.ALLY_DAYS` dní (rozprostřeně podle země) země, kterou někdo ohrožuje aspoň `AI.ALLY_THREAT` (válka, ospravedlňování,
// ultimátum, útočná válka u hranic), hledá spojence stejnými příkazy jako hráč: vedoucí bloku pozve ohroženou zemi, země mimo blok
// požádá o vstup do bloku, který stojí proti stejnému nepříteli, a když žádný není, založí obrannou dohodu s jinou ohroženou zemí.
import { getWorld } from '../world.js';
import { COUNTRIES } from '../../data/countries.js';
import { AI } from './constants.js';
import { playerOf } from './core.js';
import { freeMode } from './free.js';
import { atWar } from '../army/war.js';
import { DIP } from '../dip/constants.js';
import { hasCapitulated } from '../dip/core.js';
import { threatOf, topThreat } from '../dip/threat.js';
import { inviteBlock, inviteToFaction, inviteScore, createFaction, joinFactionBlock, askToJoinFaction } from '../dip/commands.js';

const tier = (o) => COUNTRIES[getWorld().owners[o].tag]?.tier ?? 3;
const lordOf = (state, o) => (state.dip.sub && state.dip.sub[o]) || 0;

/** Země, které ohrožuje `x` a které by šly pozvat do bloku (bez hráče, loutek a členů bloků), seřazené podle hrozby a síly. */
function threatened(state, x, skip) {
  const w = getWorld(), me = playerOf(state), out = [];
  for (let t = 1; t < w.owners.length; t++) {
    if (t === x || t === me || skip.has(t) || state.dip.fac[t] || lordOf(state, t) || hasCapitulated(state, t)) continue;
    const v = threatOf(state, t, x);
    if (v >= AI.ALLY_THREAT) out.push({ t, v });
  }
  return out.sort((a, b) => b.v - a.v || tier(a.t) - tier(b.t) || a.t - b.t).map((c) => c.t);
}

/** Bloky, které stojí proti `x` (některý člen s ním válčí nebo je jím ohrožen; `x` ani jeho pán v bloku nejsou), od největšího. */
function blocsAgainst(state, x) {
  const out = [];
  state.dip.facs.forEach((f, id) => {
    if (!f || !id || f.mem.includes(x) || f.mem.includes(lordOf(state, x))) return;
    if (f.mem.some((m) => atWar(state.mil, m, x) || threatOf(state, m, x) >= AI.ALLY_THREAT)) out.push(id);
  });
  return out.sort((a, b) => state.dip.facs[b].mem.length - state.dip.facs[a].mem.length || a - b);
}

export function aiAlliances(state, o) {
  if (!freeMode(state) || (Math.floor(state.tick / 24) + o) % AI.ALLY_DAYS !== 18) return state;   // 18: dělitelné AI.QUIET_DAYS (tiché země hrají jen každý třetí den)
  if (o === playerOf(state) || lordOf(state, o) || hasCapitulated(state, o)) return state;
  const top = topThreat(state, o);
  if (!top.x || top.v < AI.ALLY_THREAT) return state;
  const w = getWorld(), id = state.dip.fac[o];
  if (id) {   // vedoucí bloku pozve jednu ohroženou zemi
    if (state.dip.facs[id].ldr !== o) return state;
    for (const t of threatened(state, top.x, new Set([o]))) {
      if (inviteBlock(state, o, t)) continue;
      return inviteToFaction(state, o, t);
    }
    return state;
  }
  for (const fid of blocsAgainst(state, top.x)) {   // žádost o vstup do bloku proti stejnému nepříteli
    if (!joinFactionBlock(state, o, fid)) return askToJoinFaction(state, o, fid);
  }
  // obranná dohoda: jen s partnerem, který pozvání přijme
  if (state.pol.own[o].pp < DIP.FAC_PP) return state;
  const partner = threatened(state, top.x, new Set([o])).find((t) => inviteScore(state, o, t) >= DIP.INVITE_MIN && !atWar(state.mil, o, t));
  if (!partner) return state;
  const s = createFaction(state, o, `Obranná dohoda – ${w.owners[o].name}`);
  return s === state ? state : inviteToFaction(s, o, partner);
}
