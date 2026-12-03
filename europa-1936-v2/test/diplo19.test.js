// P19: kotviště, žádost o výzbroj, expediční sbor loutky, předání a žádost o správu státu, vedení bloku, podmíněná kapitulace a AI.
import { describe, it, expect } from 'vitest';
import {
  createGame, getWorld, declareWar, validateState, DIP, hasDock, dockBlock, requestDock, revokeDock, grantDock, dockDay, repairSeas, homeSeas,
  lendOffer, lendRequestBlock, requestLend, forcesBlock, requestForces, releaseForces, giveCtrlBlock, giveControl, askCtrlBlock, askControl, ctrlCandidates,
  leadBlock, contestLeadership, surrenderProgress, condBlock, condSurrender, addClaims, relOf, atWar, vpHeld, capLimitOf,
} from '../src/engine/index.js';
import { aiRequests } from '../src/engine/ai/requests.js';
import { setRel } from '../src/engine/dip/core.js';

const W = getWorld();
const idx = (t) => W.ownerIdx[t];
const statesOf = (s, o) => { const out = []; for (let x = 1; x < W.states.length; x++) if (s.stateOwner[x] === o) out.push(x); return out; };
const withPP = (s, o, pp) => { const own = s.pol.own.slice(); own[o] = { ...own[o], pp }; return { ...s, pol: { ...s.pol, own } }; };
const occupy = (s, o, states) => { const ctrl = s.ctrl.slice(); for (const st of states) for (const p of W.states[st].v) ctrl[p] = o; return { ...s, ctrl }; };
const s0 = createGame({ player: null });
const [GER, SWE, FRA, POL, JAP, MAN, CHI, SOV, CZE, ROM] = ['GER', 'SWE', 'FRA', 'POL', 'JAP', 'MAN', 'CHI', 'SOV', 'CZE', 'ROM'].map(idx);

describe('kotviště', () => {
  it('blok a loutky ho mají vždy, jiné země na žádost; opravy pak i v cizích přístavech', () => {
    expect(hasDock(s0.dip, FRA, POL)).toBe(true);    // blok
    expect(hasDock(s0.dip, JAP, MAN)).toBe(true);    // pán a loutka
    expect(hasDock(s0.dip, GER, SWE)).toBe(false);
    expect(dockBlock(s0, GER, SWE)).toMatch(/politická moc/i);
    expect(dockBlock(withPP(s0, GER, 50), GER, SWE)).toMatch(/vztah/);
    const s = withPP({ ...s0, dip: { ...s0.dip, rel: setRel(s0.dip.rel, GER, SWE, 60) } }, GER, 50);
    expect(dockBlock(s, GER, SWE)).toBeNull();
    const t = requestDock(s, GER, SWE);
    expect(hasDock(t.dip, GER, SWE)).toBe(true);
    expect(t.pol.own[GER].pp).toBe(50 - DIP.DOCK_PP);
    expect(t.log.items.some((e) => e.k === 'dock' && e.a === SWE && e.b === GER)).toBe(true);
    const seas = repairSeas(t, GER);
    expect(seas.size).toBeGreaterThan(homeSeas(t, GER).size);
    expect(requestDock(t, GER, SWE)).toBe(t);       // už má
    expect(hasDock(revokeDock(t, SWE, GER).dip, GER, SWE)).toBe(false);
    expect(validateState(t)).toBeNull();
  });
  it('válka kotviště zruší', () => {
    const t = grantDock(s0, SWE, GER);
    expect(hasDock(t.dip, GER, SWE)).toBe(true);
    const u = dockDay(declareWar(t, 'GER', 'SWE'));
    expect(hasDock(u.dip, GER, SWE)).toBe(false);
  });
});

describe('žádost o výzbroj', () => {
  it('spojenec v bloku pošle, co postrádá; žadatel platí politickou moc', () => {
    const s = withPP(s0, POL, 50);
    const x = lendOffer(s, POL, FRA);
    expect(x).toBeTruthy();
    expect(lendRequestBlock(s, POL, FRA)).toBeNull();
    const t = requestLend(s, POL, FRA);
    expect(t.mil.stock[POL][x.eq]).toBe((s.mil.stock[POL][x.eq] || 0) + x.n);
    expect(t.mil.stock[FRA][x.eq]).toBe(s.mil.stock[FRA][x.eq] - x.n);
    expect(t.pol.own[POL].pp).toBe(50 - DIP.REQ_LEND_PP);
    expect(requestLend(s, GER, FRA)).toBe(s);        // není přítel
    expect(lendRequestBlock(s, GER, FRA)).toMatch(/spojenec/);
  });
});

describe('expediční sbor loutky', () => {
  it('pán ve válce převezme část divizí loutky; autonomie vzroste; sbor lze vrátit', () => {
    let s = declareWar(declareWar(s0, 'JAP', 'CHI'), 'MAN', 'CHI');
    s = withPP(s, JAP, 50);
    expect(forcesBlock(s0, JAP, MAN)).toMatch(/válce/);
    expect(forcesBlock(s, GER, MAN)).toMatch(/loutka/);
    expect(forcesBlock(s, JAP, MAN)).toBeNull();
    const t = requestForces(s, JAP, MAN, 2);
    const lent = t.mil.divs.filter((d) => d && d.vo === MAN && d.o === JAP);
    expect(lent.length).toBeGreaterThan(0);
    expect(lent.length).toBeLessThanOrEqual(2);
    expect(t.dip.au[MAN]).toBe((s.dip.au[MAN] || 0) + DIP.REQF_AU);
    expect(t.pol.own[JAP].pp).toBe(50 - DIP.REQF_PP);
    const u = releaseForces(t, JAP, MAN);
    expect(u.mil.divs.filter((d) => d && d.vo === MAN).length).toBe(0);
    expect(validateState(t)).toBeNull();
  });
});

describe('správa obsazených států', () => {
  const base = declareWar(declareWar(s0, 'GER', 'POL'), 'SOV', 'POL');
  const pol = statesOf(base, POL);
  it('spolubojovník může dostat správu státu, který držím', () => {
    const s = occupy(base, GER, [pol[0]]);
    expect(giveCtrlBlock(s, GER, SOV, pol[0])).toBeNull();
    expect(giveCtrlBlock(s, GER, SOV, pol[1])).toMatch(/nespravujete/);
    expect(giveCtrlBlock(s, GER, SWE, pol[0])).toMatch(/neválčí/);
    const t = giveControl(s, GER, SOV, pol[0]);
    for (const p of W.states[pol[0]].v) expect(t.ctrl[p]).toBe(SOV);
    expect(t.ownerVer).toBe(s.ownerVer + 1);
    expect(t.log.items.some((e) => e.k === 'ctrl' && e.a === GER && e.b === SOV)).toBe(true);
    expect(validateState(t)).toBeNull();
  });
  it('spojenec v bloku předá na žádost stát, na který má žadatel nárok', () => {
    let s = declareWar(declareWar(s0, 'GER', 'POL'), 'GER', 'FRA');
    const gs = statesOf(s, GER)[0];
    s = withPP(occupy(s, FRA, [gs]), POL, 50);
    expect(atWar(s, POL, GER)).toBe(true);
    expect(askCtrlBlock(s, POL, FRA, gs)).toMatch(/Odmítne/);
    s = addClaims(s, POL, [gs]);
    expect(ctrlCandidates(s, FRA, POL)).toContain(gs);
    expect(askCtrlBlock(s, POL, FRA, gs)).toBeNull();
    const t = askControl(s, POL, FRA, gs);
    expect(t.ctrl[W.states[gs].cap]).toBe(POL);
    expect(t.pol.own[POL].pp).toBe(50 - DIP.CTRL_PP);
  });
});

describe('vedení bloku', () => {
  it('člen s víc továrnami převezme vedení; vztah k sesazenému klesne', () => {
    expect(leadBlock(s0, CZE)).toMatch(/vedete/);
    expect(leadBlock(s0, GER)).toMatch(/bloku/);
    let s = withPP(s0, ROM, 150);
    expect(leadBlock(s, ROM)).toMatch(/továren/);
    const rs = statesOf(s, ROM)[0], st = s.ind.st.slice();
    st[rs] = { ...st[rs], civ: (st[rs].civ || 0) + 60 };
    s = { ...s, ind: { ...s.ind, st } };
    expect(leadBlock(s, ROM)).toBeNull();
    const t = contestLeadership(s, ROM);
    expect(t.dip.facs[t.dip.fac[ROM]].ldr).toBe(ROM);
    expect(relOf(t, CZE, ROM)).toBe(relOf(s, CZE, ROM) - DIP.LEAD_REL);
    expect(t.pol.own[ROM].pp).toBe(150 - DIP.LEAD_PP);
    expect(contestLeadership(t, ROM)).toBe(t);
  });
});

describe('podmíněná kapitulace', () => {
  const fresh = declareWar(s0, 'GER', 'POL');
  const base = { ...fresh, tick: fresh.tick + 24 * 7 * Math.ceil(DIP.WAR_LOCK_DAYS / 7) };   // po zámku války (celé týdny – týdenní řada AI zůstane)
  const cx = (st) => W.land[W.states[st].cap].c[0];
  const pol = statesOf(base, POL).sort((a, b) => cx(a) - cx(b));
  const capS = W.provState[W.owners[POL].cap];
  /** Německo obsadí polské státy od západu (bez hlavního města), dokud postup nedosáhne `p`. */
  const upTo = (p) => {
    let s = base;
    for (const st of pol) { if (st === capS) continue; if (surrenderProgress(s, POL) >= p) break; s = occupy(s, GER, [st]); }
    return s;
  };
  it('jde až od poloviny cesty ke kapitulaci a útočník ji v prvních měsících války odmítá', () => {
    expect(condBlock(s0, POL)).toMatch(/válce/);
    expect(condBlock(base, POL)).toMatch(/Nabídnout lze až/);
    expect(condBlock(base, GER)).toBeTruthy();
    let s = fresh;
    for (const st of pol) { if (st === capS) continue; if (surrenderProgress(s, POL) >= DIP.COND_MIN) break; s = occupy(s, GER, [st]); }
    expect(condBlock(s, POL)).toBeNull();   // válka bez cíle (jen vyhlášená): zámek neplatí
    const goal = { ...s, dip: { ...s.dip, goal: { ...s.dip.goal, [`${GER}>${POL}`]: 'conquest' }, since: { ...s.dip.since, [`${Math.min(GER, POL)}-${Math.max(GER, POL)}`]: s.tick } } };
    expect(condBlock(goal, POL)).toMatch(/Útočník chce válku dokončit/);
    expect(condBlock({ ...goal, tick: goal.tick + DIP.WAR_LOCK_DAYS * 24 }, POL)).toBeNull();
  });
  it('země odstoupí obsazené státy, válka pro ni skončí a zbytek zůstane samostatný', () => {
    const s = upTo(DIP.COND_MIN);
    expect(surrenderProgress(s, POL)).toBeGreaterThanOrEqual(DIP.COND_MIN);
    expect(vpHeld(s, POL).share).toBeLessThan(capLimitOf(POL).share);
    expect(condBlock(s, POL)).toBeNull();
    const held = pol.filter((st) => s.ctrl[W.states[st].cap] === GER);
    const t = condSurrender(s, POL);
    for (const st of held) expect(t.stateOwner[st]).toBe(GER);
    expect(t.stateOwner[capS]).toBe(POL);
    expect(atWar(t, GER, POL)).toBe(false);
    expect(t.dip.cap[POL]).toBe(0);
    expect(t.log.items.some((e) => e.k === 'condsur' && e.o === POL)).toBe(true);
    expect(validateState(t)).toBeNull();
  });
  it('AI bez historické koleje nabídne podmíněnou kapitulaci blízko kapitulace, s kolejí ne', () => {
    const s = upTo(0.85);
    expect(surrenderProgress(s, POL)).toBeGreaterThanOrEqual(0.8);
    expect(vpHeld(s, POL).share).toBeLessThan(capLimitOf(POL).share);
    const t0 = { ...s, tick: s.tick + 24 * ((3 - (POL % 7) + 7) % 7) };   // den, kdy na Polsko přijde týdenní řada AI
    expect(aiRequests(t0, POL)).toBe(t0);                       // historická AI: ne
    const free = { ...t0, ai: { ...t0.ai, hist: 0 } };
    const u = aiRequests(free, POL);
    expect(atWar(u, GER, POL)).toBe(false);
  });
});
