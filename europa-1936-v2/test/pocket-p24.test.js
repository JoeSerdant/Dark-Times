// P24: obklíčení (kotle) a spojenectví proti společnému nepříteli.
import { describe, it, expect } from 'vitest';
import {
  advance, declareWar, freeMap, inPocket, surrenders, validateState, GAME_VERSION,
  threatOf, topThreat, commonFoe, inviteScore, askToJoinFaction, joinFactionBlock, createFaction, DIP, createGame, justifyWar,
} from '../src/engine/index.js';
import { C } from '../src/engine/army/constants.js';
import { statsOf } from '../src/engine/army/unit.js';
import { aiAlliances } from '../src/engine/ai/alliance.js';
import { AI } from '../src/engine/ai/constants.js';
import { W, idx, neighbors, emptyBattlefield, addDivision } from './armyKit.js';

const GER = idx('GER'), POL = idx('POL');

/** Polská provincie ve vnitrozemí (ne hlavní město, ne přístav) obklopená německou kontrolou; vrací [stav, provincie, soused]. */
function pocketSetup() {
  let s = declareWar(emptyBattlefield(), 'GER', 'POL');
  let p = 0;
  for (let q = 1; q <= W.L && !p; q++) {
    if (W.provOwner0[q] !== POL || q === W.owners[POL].cap || W.portLevel[q]) continue;
    const nb = neighbors(q);
    if (nb.length >= 3 && nb.every((r) => W.provOwner0[r] === POL && r !== W.owners[POL].cap)) p = q;
  }
  const ctrl = s.ctrl.slice();
  for (const r of neighbors(p)) ctrl[r] = GER;
  s = { ...s, ctrl };
  return [s, p, neighbors(p)[0]];
}

describe('P24: obklíčení', () => {
  it('provincie odříznutá od hlavního města je kotel, hlavní město ne', () => {
    const [s, p] = pocketSetup();
    expect(p).toBeGreaterThan(0);
    const free = freeMap(s, s.ctrl, POL);
    expect(free[W.owners[POL].cap]).toBe(1);
    expect(free[p]).toBe(0);
    expect(inPocket(s, POL, p)).toBe(true);
    expect(inPocket(s, POL, W.owners[POL].cap)).toBe(false);
    expect(inPocket(s, GER, neighbors(p)[0])).toBe(false);
  });

  it('obklíčená divize počítá dny v kotli, slábne a nedoplňuje se; v míru se obklíčení nepočítá', () => {
    let [s, p] = pocketSetup();
    let id;
    [s, id] = addDivision(s, 'POL', 'pesi', p);
    const st = statsOf(s.mil, s.mil.divs[id]);
    s = { ...s, mil: { ...s.mil, divs: s.mil.divs.map((d, i) => (i === id ? { ...d, hp: st.hp * 0.8 } : d)) } };
    s = advance(s, 24 * 3);
    const d = s.mil.divs[id];
    expect(d.enc).toBeGreaterThanOrEqual(2);
    expect(d.hp).toBeCloseTo(st.hp * 0.8, 0);   // doplňky do kotle nedojdou
    expect(validateState(s)).toBe(null);
    expect(GAME_VERSION).toBeGreaterThanOrEqual(71);
    // bez války kotel není
    let peace = { ...s, mil: { ...s.mil, wars: [] } };
    peace = advance(peace, 24);
    expect(peace.mil.divs[id].enc).toBeUndefined();
  });

  it('oslabená divize se po čase v kotli vzdá nepříteli u kotle, ten ukořistí výzbroj', () => {
    let [s, p, q] = pocketSetup();
    let id, gid;
    [s, id] = addDivision(s, 'POL', 'pesi', p, { enc: C.ENC_SURR_DAYS });
    [s, gid] = addDivision(s, 'GER', 'pesi', q, { hold: 9999 });
    const st = statsOf(s.mil, s.mil.divs[id]);
    s = { ...s, mil: { ...s.mil, divs: s.mil.divs.map((d, i) => (i === id ? { ...d, org: st.org * 0.1 } : d)) } };
    const stock0 = { ...s.mil.stock[GER] };
    const cas0 = s.mil.cas[POL];
    s = advance(s, 24);
    expect(s.mil.divs[id]).toBe(null);
    expect(s.mil.divs[gid]).toBeTruthy();
    expect(s.mil.cas[POL]).toBeGreaterThan(cas0);
    expect(Object.keys(st.need).some((e) => (s.mil.stock[GER][e] || 0) > (stock0[e] || 0))).toBe(true);
    const e = s.log.items.find((x) => x.k === 'pocket');
    expect(e).toMatchObject({ o: POL, a: GER, y: 1 });
  });

  it('bez nepřítele u kotle se divize nevzdá; plná divize vydrží do ENC_MAX_DAYS', () => {
    let [s, p] = pocketSetup();
    let id;
    [s, id] = addDivision(s, 'POL', 'pesi', p, { enc: C.ENC_MAX_DAYS + 5, org: 0 });
    s = advance(s, 24);
    expect(s.mil.divs[id]).toBeTruthy();
    const st = { org: 10, hp: 10 };
    expect(surrenders({ org: 10, hp: 10 }, st, C.ENC_SURR_DAYS)).toBe(false);
    expect(surrenders({ org: 1, hp: 10 }, st, C.ENC_SURR_DAYS)).toBe(true);
    expect(surrenders({ org: 1, hp: 10 }, st, C.ENC_SURR_DAYS - 1)).toBe(false);
    expect(surrenders({ org: 10, hp: 10 }, st, C.ENC_MAX_DAYS)).toBe(true);
  });
});

describe('P24: spojenectví proti společnému nepříteli', () => {
  const ROM = idx('ROM'), HUN = idx('HUN'), YUG = idx('YUG');

  it('hrozba: válka, ospravedlňování a útočná válka u hranic; přítel hrozbou není', () => {
    let s = { ...createGame(), ai: null };
    expect(threatOf(s, POL, POL)).toBe(0);
    s = declareWar(s, 'GER', 'POL');
    expect(threatOf(s, POL, GER)).toBe(DIP.THREAT_WAR);
    // ospravedlňování války
    let t = createGame();
    t = { ...t, dip: { ...t.dip, just: [{ a: HUN, b: ROM, ready: t.tick + 999, goal: 'conquest' }] } };
    expect(threatOf(t, ROM, HUN)).toBe(DIP.THREAT_JUST);
    expect(topThreat(t, ROM)).toEqual({ x: HUN, v: DIP.THREAT_JUST });
    // útočná válka proti sousedovi: Maďarsko napadne Jugoslávii → Rumunsko (soused Jugoslávie) se cítí ohrožené
    let u = declareWar(createGame(), 'HUN', 'YUG');
    u = { ...u, dip: { ...u.dip, goal: { ...u.dip.goal, [`${HUN}>${YUG}`]: 'conquest' } } };
    expect(threatOf(u, ROM, HUN)).toBeGreaterThanOrEqual(DIP.THREAT_NEAR_WAR);
    expect(commonFoe(u, ROM, YUG)).toMatchObject({ x: HUN });
  });

  it('společný nepřítel zvýší ochotu přijmout pozvání; žádost o vstup přijme vedoucí AI', () => {
    let s = createGame();
    const base = inviteScore(s, ROM, YUG);
    s = { ...s, dip: { ...s.dip, just: [{ a: HUN, b: ROM, ready: s.tick + 999, goal: 'conquest' }, { a: HUN, b: YUG, ready: s.tick + 999, goal: 'conquest' }] } };
    expect(inviteScore(s, ROM, YUG)).toBe(base + Math.round(DIP.THREAT_JUST * DIP.INVITE_THREAT));
    // Rumunsko založí blok, Jugoslávie požádá o vstup
    s = { ...s, pol: { ...s.pol, own: s.pol.own.map((p, i) => (i === ROM || i === YUG ? { ...p, pp: 200 } : p)) } };
    if (s.dip.fac[ROM]) return;   // historický blok na začátku: test by neměl smysl
    s = createFaction(s, ROM, 'Dohoda');
    const fid = s.dip.fac[ROM];
    expect(fid).toBeGreaterThan(0);
    if (s.dip.fac[YUG]) return;
    const why = joinFactionBlock(s, YUG, fid);
    if (why === null) {
      const n = askToJoinFaction(s, YUG, fid);
      expect(n.dip.fac[YUG]).toBe(fid);
      expect(n.pol.own[YUG].pp).toBe(s.pol.own[YUG].pp - DIP.JOIN_PP);
      expect(n.log.items.at(-1)).toMatchObject({ k: 'join', o: YUG });
    } else expect(typeof why).toBe('string');
    // do bloku vedeného hráčem se žádat nedá (hráč zve sám)
    const sp = { ...s, player: 'ROM' };
    expect(joinFactionBlock(sp, YUG, fid)).toMatch(/hráč/);
  });

  it('AI ve volné historii hledá spojence proti společnému nepříteli; s historickou AI ne', () => {
    let s = createGame();
    s = { ...s, ai: { level: 2, hist: false, salt: 1 } };
    s = { ...s, dip: { ...s.dip, just: [{ a: HUN, b: ROM, ready: s.tick + 9999, goal: 'conquest' }, { a: HUN, b: YUG, ready: s.tick + 9999, goal: 'conquest' }] } };
    s = { ...s, pol: { ...s.pol, own: s.pol.own.map((p) => ({ ...p, pp: 300 })) } };
    let day = Math.floor(s.tick / 24);
    while ((day + ROM) % AI.ALLY_DAYS !== 18) day++;
    s = { ...s, tick: 24 * day };
    const hist = aiAlliances({ ...s, ai: { ...s.ai, hist: true } }, ROM);
    expect(hist.dip.fac[ROM]).toBe(s.dip.fac[ROM]);
    const free = aiAlliances(s, ROM);
    const fr = free.dip.fac[ROM], fy = free.dip.fac[YUG];
    expect(fr).toBeGreaterThan(0);
    expect(fy === fr || free.dip.facs[fr].mem.length >= 1).toBe(true);
  });
});
