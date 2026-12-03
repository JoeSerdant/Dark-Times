// P19 – den a noc (tma podle výšky Slunce), velké řeky, průplavy (Suez, Panama), nároky na území a demilitarizovaná pásma.
import { describe, it, expect } from 'vitest';
import { createGame, getWorld, declareWar, validateState } from '../src/engine/index.js';
import { darkAt, darkShare, darkShareState } from '../src/engine/night.js';
import { bigRiverSet, isBigRiver, riverKind } from '../src/engine/rivers.js';
import { canalsOf, canalHolder, canalClosed, routeBlock } from '../src/engine/nav/canals.js';
import { seaRoute } from '../src/engine/nav/core.js';
import { claims, claimsOn, claimsOf, addClaims, isDmz, dmzBans, dmzOf, addDmz, remilBlock, remilitarize, claimsDay } from '../src/engine/dip/claims.js';
import { relOf } from '../src/engine/dip/core.js';
import { DMZ_BAN } from '../src/data/dip/claims.js';

const W = getWorld();
const idx = (t) => W.ownerIdx[t];
const stateByName = (n) => W.states.findIndex((x) => x && x.n === n);
const BER = W.owners[idx('GER')].cap, TOK = W.owners[idx('JAP')].cap;

describe('den a noc', () => {
  it('tma je 0–1; v lednu má Berlín den i noc a v zimě víc tmy než v létě', () => {
    const hours = Array.from({ length: 24 }, (_, h) => darkAt(24 * 10 + h + 0.5, BER));
    expect(hours.every((x) => x >= 0 && x <= 1)).toBe(true);
    expect(Math.min(...hours)).toBe(0);
    expect(Math.max(...hours)).toBe(1);
    expect(darkShare(24 * 10, BER)).toBeGreaterThan(darkShare(24 * 192, BER));
    expect(darkShareState(24 * 10, W.provState[BER])).toBeCloseTo(darkShare(24 * 10, BER), 6);
  });
  it('noc se posouvá s polohou: v poledne v Berlíně je v Tokiu tma', () => {
    const noon = 24 * 10 + 12.5;
    expect(darkAt(noon, BER)).toBe(0);
    expect(darkAt(noon, TOK)).toBe(1);
  });
});

describe('řeky', () => {
  it('velké řeky jsou souměrné a mají přednost před malými; přechod moře/průliv řekou není', () => {
    const set = bigRiverSet();
    expect(set.size).toBeGreaterThan(10);
    let a = 0, b = 0;
    for (let p = 1; p <= W.L && !a; p++) W.forLandNeighbors(p, (q) => { if (!a && isBigRiver(p, q)) { a = p; b = q; } });
    expect(a).toBeGreaterThan(0);
    expect(isBigRiver(b, a)).toBe(true);
    expect(riverKind(a, b, 0)).toBe(2);
    expect(riverKind(a, b, 1)).toBe(2);
    expect(riverKind(a, b, 2)).toBe(0);
  });
});

describe('průplavy', () => {
  it('Suez a Panama spojují dvě moře a ovládá je ten, kdo drží jejich pobřeží', () => {
    const list = canalsOf();
    expect(list.map((c) => c.n)).toEqual(['Suezský průplav', 'Panamský průplav']);
    const s = createGame({ player: null });
    for (const c of list) { expect(c.a).toBeGreaterThan(W.L); expect(c.b).toBeGreaterThan(W.L); expect(canalHolder(s, c)).toBeGreaterThan(0); }
  });
  it('průplav je zavřený pro nepřátele toho, kdo ho drží (i jeho pána); trasa ho pak obejde', () => {
    const s0 = createGame({ player: null });
    const suez = canalsOf()[0], h = canalHolder(s0, suez);
    const lord = s0.dip.sub ? s0.dip.sub[h] || 0 : 0;
    const foe = idx('ITA');
    const s = declareWar(s0, 'ITA', W.owners[lord || h].tag);
    expect(canalClosed(s, foe, suez)).toBe(true);
    expect(canalClosed(s0, foe, suez)).toBe(false);
    expect(canalClosed(s, lord || h, suez)).toBe(false);
    const open = seaRoute(suez.b, new Set([suez.a]));
    const shut = seaRoute(suez.b, new Set([suez.a]), routeBlock(s, foe));
    expect(open.path.length).toBeLessThanOrEqual(2);
    expect(!shut || shut.path.length > open.path.length).toBe(true);
    expect(routeBlock(s0, foe)).toBeNull();
  });
});

describe('nároky a demilitarizovaná pásma', () => {
  const s0 = createGame({ player: null });
  const HUN = idx('HUN'), GER = idx('GER');
  it('počáteční nároky platí; vlastní stát nárokem není a po zisku státu nárok zmizí', () => {
    const sl = stateByName('Západní Slovensko'), owner = s0.stateOwner[sl];
    expect(claims(s0, HUN, sl)).toBe(true);
    expect(claimsOn(s0, HUN, owner)).toBe(true);
    expect(claimsOf(s0, HUN)).toContain(sl);
    const own = s0.stateOwner.findIndex((o, s) => s > 0 && o === HUN);
    expect(addClaims(s0, HUN, [own])).toBe(s0);
    const so = s0.stateOwner.slice(); so[sl] = HUN;
    expect(claims(claimsDay({ ...s0, stateOwner: so }), HUN, sl)).toBe(false);
  });
  it('Porýní je pásmo: zákaz vojenských staveb, remilitarizace stojí politickou moc, zhorší vztahy se sousedy a zapíše se', () => {
    const rh = dmzOf(s0, GER);
    expect(rh.length).toBeGreaterThan(2);
    expect(isDmz(s0, rh[0])).toBe(true);
    for (const k of DMZ_BAN) expect(dmzBans(s0, rh[0], k)).toBe(true);
    expect(dmzBans(s0, rh[0], 'civ')).toBe(false);
    const own = s0.pol.own.slice(); own[GER] = { ...own[GER], pp: 0 };
    const poor = { ...s0, pol: { ...s0.pol, own } };
    expect(remilBlock(poor, GER)).toMatch(/politická moc/);
    expect(remilitarize(poor, GER)).toBe(poor);
    const FRA = idx('FRA'), r = remilitarize(s0, GER, true);
    expect(dmzOf(r, GER)).toEqual([]);
    expect(relOf(r, GER, FRA)).toBeLessThan(relOf(s0, GER, FRA));
    expect(r.log.items.some((e) => e.k === 'remil' && e.o === GER)).toBe(true);
    expect(validateState(r)).toBeNull();
  });
  it('pásmo s lhůtou po jejím uplynutí zanikne', () => {
    const s = addDmz(s0, [stateByName('Západní Slovensko')], 1);
    expect(isDmz(s, stateByName('Západní Slovensko'))).toBe(true);
    const later = claimsDay({ ...s, tick: s.tick + 366 * 24 });
    expect(isDmz(later, stateByName('Západní Slovensko'))).toBe(false);
  });
});

describe('uložená hra (P19)', () => {
  it('nový stav projde kontrolou; poškozené části P19 se odmítnou s českým popisem', () => {
    const s = createGame({ player: 'GER' });
    expect(validateState(s)).toBeNull();
    expect(Array.isArray(s.nav.adm) && s.dip.claim && s.dip.dmz).toBeTruthy();
    const bad = [
      { ...s, dip: { ...s.dip, claim: [] } },
      { ...s, ind: { ...s.ind, rep: {} } },
      { ...s, mil: { ...s.mil, trains: [{ id: 1, o: 1, k: 'xx', p: 5 }] } },
      { ...s, mil: { ...s.mil, divs: s.mil.divs.map((d, i) => (i === 1 ? { ...d, rp: 7 } : d)) } },
      { ...s, air: { ...s.air, drop: 5 } },
      { ...s, nav: { ...s.nav, adm: [{ id: 1, o: 1, nm: 'X', sk: 9, xp: 0, f: 0 }] } },
      { ...s, pol: { ...s.pol, own: s.pol.own.map((x, i) => (i === 1 ? { ...x, mob: { d: 'a', t: 0 } } : x)) } },
    ];
    for (const b of bad) expect(validateState(b)).toMatch(/poškozená/);
  });
});
