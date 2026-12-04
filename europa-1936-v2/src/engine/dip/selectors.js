// Dotazy na diplomacii pro rozhraní a AI (čisté, bez změn stavu).
import { embargoes, embargoBlock } from './embargo.js';   // P18
import { facVote, kickBlock, facProgress, facGoalBlock } from './facgoals.js';
import { FAC_GOAL_IDS } from '../../data/dip/facgoals.js';
import { getWorld } from '../world.js';
import { DIP } from './constants.js';
import { WARGOALS, WARGOAL_IDS } from '../../data/dip/wargoals.js';
import { relOf, factionOf, sameFaction, warScore, vpHeld, hasCapitulated, isDormant } from './core.js';
import { atWar, hasWar } from '../army/war.js';
import { overlordOf, autonomyOf, autonomyLevel, autonomyBlock } from './subjects.js';
import { lendFriend } from './lend.js';
import { guarantees, guaranteeBlock } from './guarantee.js';
import { hasAccess, grants, accessBlock, grantBlock } from './access.js';
import { demandSpec, demandBlock, demandForce } from './demand.js';
import { HIST_DEMANDS } from '../../data/dip/demands.js';
import { exileHost } from './exile.js';
import { pactOf, pactBlock, pactAccepts, breakBlock, improveBlock, pactOffers } from './pact.js';

/** Pakt o neútočení se zemí `t` pro rozhraní: { days (jak dlouho platí), breakBlock } nebo null. */
const pactView = (state, o, t) => { const p = pactOf(state, o, t); return p ? { days: Math.floor((state.tick - p.t) / 24), breakBlock: breakBlock(state, o, t) } : null; };
import { warBlock, justReady, peaceBlock, inviteBlock, justTensionBlock, joinFactionBlock } from './commands.js';
import { threatOf } from './threat.js';   // P24
import { volKind, volCap, coBelligerent, volAway } from './volunteers.js';
import { attBlock } from './attache.js';
import { licOffers } from './licence.js';
import { hasDock, dockGrants, dockBlock, grantDockBlock } from './dock.js';   // P19
import { lendOffer, lendRequestBlock, forcesBlock, ctrlCandidates, askCtrlBlock, leadBlock, condBlock, surrenderProgress } from './requests.js';   // P19

const idxOf = (o) => (typeof o === 'string' ? getWorld().ownerIdx[o] : o);

/** Přehled diplomacie země: blok, země se vztahem, stavem a možnostmi (včetně důvodů zamčení). */
export function diplomacyOf(state, o) {
  o = idxOf(o);
  const w = getWorld();
  const fac = factionOf(state, o);
  const myTag = w.owners[o].tag, day = state.tick / 24;
  const list = [];
  const away = new Map();   // F4: vlastní divize sloužící u jiných zemí (příjemce → počet)
  let awayAll = 0;
  for (const d of state.mil.divs) if (d && d.vo === o) { away.set(d.o, (away.get(d.o) || 0) + 1); awayAll++; }
  // P24: hrozby pro hráče (země → 0–100) a společný nepřítel s každou zemí (jen přes země, které hráče ohrožují)
  const thr = [];
  for (let x = 1; x < w.owners.length; x++) { const v = threatOf(state, o, x); if (v > 0) thr.push([x, v]); }
  thr.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  const foeWith = (t) => {
    let x = 0, v = 0;
    for (const [c, mv] of thr) { if (c === t || mv <= v) continue; const k = Math.min(mv, threatOf(state, t, c)); if (k > v) { v = k; x = c; } }
    return x ? { o: x, name: w.owners[x].name, v } : null;
  };
  const cap = volCap(state, o), att = state.dip.att || [];
  for (let t = 1; t < w.owners.length; t++) {
    if (t === o || isDormant(state, t)) continue;
    const war = atWar(state.mil, o, t);
    const j = state.dip.just.find((x) => x.a === o && x.b === t);
    const wb = warBlock(state, o, t), jb = wb || justTensionBlock(state, o);   // P10: napětí pro demokracie
    list.push({
      o: t, tag: w.owners[t].tag, name: w.owners[t].name, rel: relOf(state, o, t),
      war, ally: sameFaction(state, o, t), capitulated: hasCapitulated(state, t), exile: exileHost(state, t), faction: factionOf(state, t),   // exile = hostitel exilové vlády (M83)
      just: j ? { ready: j.ready, left: Math.max(0, Math.ceil((j.ready - state.tick) / 24)), done: justReady(state, o, t) } : null,
      canJustify: !jb && !j && state.dip.just.filter((x) => x.a === o).length < DIP.JUST_MAX && state.pol.own[o].pp >= WARGOALS.tribute.pp,
      justifyBlock: jb || (j ? 'Už se ospravedlňuje.' : state.dip.just.filter((x) => x.a === o).length >= DIP.JUST_MAX ? 'Příliš mnoho ospravedlnění.' : state.pol.own[o].pp < WARGOALS.tribute.pp ? `Chybí politická moc (${Math.ceil(WARGOALS.tribute.pp - state.pol.own[o].pp)}).` : null),
      canDeclare: !wb && justReady(state, o, t),
      goals: WARGOAL_IDS.map((g) => ({ id: g, n: WARGOALS[g].n, pp: WARGOALS[g].pp, days: WARGOALS[g].days, info: WARGOALS[g].info, block: jb || (j ? 'Už se ospravedlňuje.' : state.dip.just.filter((x) => x.a === o).length >= DIP.JUST_MAX ? 'Příliš mnoho ospravedlnění.' : state.pol.own[o].pp < WARGOALS[g].pp ? `Chybí politická moc (${Math.ceil(WARGOALS[g].pp - state.pol.own[o].pp)}).` : null) })),
      garMine: guarantees(state, o, t), garTheirs: guarantees(state, t, o), garBlock: guaranteeBlock(state, o, t),
      embMine: embargoes(state, o, t), embTheirs: embargoes(state, t, o), embBlock: embargoBlock(state, o, t),   // P18
      pact: pactView(state, o, t), pactBlock: pactBlock(state, o, t), pactOdds: pactAccepts(state, o, t).ok, improveBlock: improveBlock(state, o, t),   // M75
      access: hasAccess(state.dip, o, t), accGiven: hasAccess(state.dip, t, o),   // M67: smíte na jejich území / smějí na vaše
      accDeal: grants(state, t, o), accMine: grants(state, o, t), accBlock: accessBlock(state, o, t), giveBlock: grantBlock(state, o, t),
      demands: HIST_DEMANDS.filter((d) => d.tag === myTag && d.target === w.owners[t].tag && day >= d.from).map((d) => {   // M68: ultimáta, která smí hráč vznést
        const f = demandForce(state, o, t);
        return { id: d.id, n: d.n, kind: d.kind, need: d.ratio, have: f.theirs ? f.mine / f.theirs : 99, block: demandBlock(state, o, t, demandSpec(state, d, t)) };
      }),
      friend: lendFriend(state, o, t) && !hasCapitulated(state, t) && !war,
      peaceBlock: war ? peaceBlock(state, o, t) : 'Nejste ve válce.',
      inviteBlock: fac ? inviteBlock(state, o, t) : 'Nejste v žádném bloku.',
      vote: fac && fac.ldr === o && !state.dip.fac[t] ? facVote(state, o, t, 'join') : null,   // S10: předpověď hlasování o přijetí
      kick: fac && fac.ldr === o && fac.mem.includes(t) && t !== o ? { block: kickBlock(state, o, t) } : null,   // S10: vyloučení z bloku (jen vedoucí)
      foe: foeWith(t), threat: threatOf(state, o, t),   // P24: společný nepřítel a hrozba od této země
      join: !fac && state.dip.fac[t] ? { nm: state.dip.facs[state.dip.fac[t]].nm, block: joinFactionBlock(state, o, state.dip.fac[t]) } : null,   // P24: žádost o vstup do jejího bloku
      score: war ? warScore(state, o, t) : 0,
      overlord: overlordOf(state, t), mine: overlordOf(state, t) === o,
      au: autonomyOf(state, t), auLevel: autonomyLevel(autonomyOf(state, t)), tightBlock: autonomyBlock(state, o, t, true), looseBlock: autonomyBlock(state, o, t, false),
      fighting: hasWar(state.mil, t),
      volKind: volKind(state, o, t), volAway: away.get(t) || 0, volLeft: Math.max(0, cap - awayAll), volCap: cap,   // F4: dobrovolníci / expediční sbor
      attMine: att.some((x) => x.a === o && x.b === t), attHere: att.filter((x) => x.b === t).length, attBlock: attBlock(state, o, t),   // F4: atašé
      lic: licOffers(state, o, t),   // F4: licence, které by od této země šly koupit
      dock: hasDock(state.dip, o, t), dockGiven: hasDock(state.dip, t, o), dockMine: dockGrants(state.dip, o, t), dockBlock: dockBlock(state, o, t), dockGiveBlock: grantDockBlock(state, o, t),   // P19
      lendReq: lendFriend(state, t, o) && !war ? { offer: lendOffer(state, o, t), block: lendRequestBlock(state, o, t) } : null,   // P19: žádost o výzbroj
      forces: overlordOf(state, t) === o ? { block: forcesBlock(state, o, t), away: volAway(state, t, o).length } : null,   // P19: expediční sbor loutky
      ctrlGive: !war && coBelligerent(state, o, t) ? ctrlCandidates(state, o, t) : [],   // P19: obsazené státy, které můžete předat
      ctrlAsk: !war && coBelligerent(state, o, t) ? ctrlCandidates(state, t, o).map((x) => ({ s: x, block: askCtrlBlock(state, o, t, x) })) : [],
      annexBlock: overlordOf(state, t) !== o ? 'Není to vaše loutka.' : state.pol.own[o].pp < DIP.ANNEX_PP ? `Chybí politická moc (${Math.ceil(DIP.ANNEX_PP - state.pol.own[o].pp)}).` : null,
    });
  }
  const goals = fac ? { act: (fac.g || []).map((g) => ({ id: g, ...facProgress(state, fac, g) })), done: fac.gd || [], open: FAC_GOAL_IDS.map((g) => ({ id: g, block: facGoalBlock(state, o, g), ...facProgress(state, fac, g) })) } : null;   // S10
  const threats = thr.slice(0, 3).map(([x, v]) => ({ o: x, tag: w.owners[x].tag, name: w.owners[x].name, v }));   // P24
  return { o, threats, offers: pactOffers(state, o).map((x) => ({ ...x, tag: w.owners[x.a].tag, name: w.owners[x.a].name })), faction: fac, goals, canFound: !fac && !hasCapitulated(state, o) && state.pol.own[o].pp >= DIP.FAC_PP, capitulated: hasCapitulated(state, o), held: vpHeld(state, o), list,
    lead: fac && fac.ldr !== o ? { block: leadBlock(state, o) } : null,   // P19: zpochybnění vedení bloku
    cond: hasWar(state.mil, o) && !hasCapitulated(state, o) ? { block: condBlock(state, o), p: surrenderProgress(state, o) } : null };   // P19: podmíněná kapitulace
}

export { relOf, factionOf, warScore, vpHeld };
