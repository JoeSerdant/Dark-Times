// P17: velitelé se v bojích učí vlastnosti (zima, terén, řeky, útok a obrana, druh vojska); zimní část postihů počasí.
import { describe, it, expect } from 'vitest';
import {
  createGame, advance, genMods, traitProgress, traitToEarn, TRAITS, EARN_IDS, EXP_KINDS, ARMY, validateState, packGame, unpackGame, weatherAt, getWorld,
} from '../src/engine/index.js';
import { TRAIT_IDS } from '../src/data/army/traits.js';
import { duel, idx } from './armyKit.js';

const W = getWorld();
const G = (extra = {}) => ({ o: 1, nm: 'Zkušební velitel', r: 'G', a: 3, d: 3, pl: 3, lg: 3, mn: 3, tr: [], xp: 0, ...extra });

describe('vlastnosti z bojů: data a výběr', () => {
  it('každá naučitelná vlastnost má druh zkušenosti a práh; vrozené vlastnosti zůstaly stejné', () => {
    expect(EARN_IDS.length).toBeGreaterThanOrEqual(10);
    for (const t of EARN_IDS) { expect(EXP_KINDS[TRAITS[t].earn.k], t).toBeTruthy(); expect(TRAITS[t].earn.need).toBeGreaterThan(0); }
    expect(TRAIT_IDS).toEqual(['utocny', 'obrance', 'opatrny', 'odvazny', 'organizator', 'logistik', 'tankista', 'horal', 'strateg', 'pesak']);
  });
  it('postup a zasloužená vlastnost: nejbližší splněná, strop počtu vlastností', () => {
    expect(traitToEarn(G())).toBeNull();
    expect(traitToEarn(G({ ex: { cold: TRAITS.zimni.earn.need - 1 } }))).toBeNull();
    expect(traitToEarn(G({ ex: { cold: TRAITS.zimni.earn.need } }))).toBe('zimni');
    expect(traitToEarn(G({ ex: { cold: TRAITS.zimni.earn.need, forest: TRAITS.lesak.earn.need * 3 } }))).toBe('lesak');
    expect(traitToEarn(G({ tr: ['zimni'], ex: { cold: 1e6 } }))).toBeNull();
    expect(traitToEarn(G({ tr: ['utocny', 'obrance', 'opatrny', 'odvazny'].slice(0, ARMY.TRAIT_MAX), ex: { cold: 1e6 } }))).toBeNull();
    const p = traitProgress(G({ ex: { cold: 100, urban: TRAITS.mestsky.earn.need / 2 } }));
    expect(p[0].t).toBe('mestsky');
    expect(p[0].share).toBeCloseTo(0.5, 5);
    expect(p.every((x, i) => i === 0 || x.share <= p[i - 1].share)).toBe(true);
  });
  it('nové vlastnosti přidávají své bonusy', () => {
    expect(genMods(G({ tr: ['zimni'] })).winter).toBe(0.5);
    expect(genMods(G({ tr: ['lesak'] })).forAtk).toBeGreaterThan(0);
    expect(genMods(G({ tr: ['zenista'] })).rivAtk).toBeGreaterThan(0);
    expect(genMods(G()).forAtk).toBe(0);
  });
});

/** Souboj s armádami a veliteli: GER útočí z `from` na POL v `to`. */
function withCommanders(d, trA = []) {
  let s = d.s;
  const ger = idx('GER'), pol = idx('POL');
  const gA = s.mil.gens.findIndex((g) => g && g.o === ger && g.r === 'G');
  const gD = s.mil.gens.findIndex((g) => g && g.o === pol);
  const gens = s.mil.gens.slice();
  gens[gA] = { ...gens[gA], tr: trA, xp: 0 }; delete gens[gA].ex;
  gens[gD] = { ...gens[gD], xp: 0 }; delete gens[gD].ex;
  const armies = [null, { o: ger, nm: 'A', grp: 0, cmd: gA, plan: null, pl: 0 }, { o: pol, nm: 'B', grp: 0, cmd: gD, plan: null, pl: 0 }];
  const divs = s.mil.divs.map((x, i) => (x ? { ...x, army: d.A.includes(i) ? 1 : d.D.includes(i) ? 2 : 0 } : x));
  s = { ...s, mil: { ...s.mil, gens, armies, divs } };
  return { s, gA, gD };
}

describe('vlastnosti z bojů: učení v bitvě', () => {
  it('generál útočníka i obránce sbírá zkušenosti podle terénu a role', () => {
    const d = duel({ terr: 1, na: 2, nd: 2 });
    const { s, gA, gD } = withCommanders(d);
    const t = advance(s, 24);
    const a = t.mil.gens[gA], b = t.mil.gens[gD];
    expect(a.ex.forest).toBeGreaterThan(0);
    expect(a.ex.att).toBeGreaterThan(0);
    expect(a.ex.inf).toBeGreaterThan(0);
    expect(a.ex.def || 0).toBe(0);
    expect(a.ex.river || 0).toBe(0);
    expect(b.ex.def).toBeGreaterThan(0);
    expect(b.ex.forest).toBeGreaterThan(0);
    expect(a.xp).toBeGreaterThan(0);
    expect(s.mil.gens[gA].ex).toBeUndefined();   // původní stav se nezměnil
    expect(validateState(t)).toBeNull();
    const back = unpackGame(JSON.parse(JSON.stringify(packGame(t)))).state;
    expect(back.mil.gens[gA].ex).toEqual(a.ex);
  });
  it('přechod přes řeku učí ženistu', () => {
    const d = duel({ terr: 0, river: true });
    const { s, gA } = withCommanders(d);
    expect(advance(s, 12).mil.gens[gA].ex.river).toBeGreaterThan(0);
  });
  it('lesní bojovník útočí v lese silněji', () => {
    const loss = (tr) => {
      const d = duel({ terr: 1, na: 2, nd: 2 });
      const { s } = withCommanders(d, tr);
      const t = advance(s, 8);
      return d.D.reduce((sum, i) => sum + (s.mil.divs[i].org - (t.mil.divs[i]?.org ?? 0)) + (s.mil.divs[i].hp - (t.mil.divs[i]?.hp ?? 0)), 0);
    };
    expect(loss(['lesak'])).toBeGreaterThan(loss([]));
  });
  it('o půlnoci velitel získá zaslouženou vlastnost; hráčova se zapíše do deníku', () => {
    let s = createGame({ player: 'GER' });
    const ger = idx('GER'), fra = idx('FRA');
    const gi = s.mil.gens.findIndex((g) => g && g.o === ger), fi = s.mil.gens.findIndex((g) => g && g.o === fra);
    const gens = s.mil.gens.slice();
    gens[gi] = { ...gens[gi], tr: [], ex: { cold: TRAITS.zimni.earn.need + 1 } };
    gens[fi] = { ...gens[fi], tr: [], ex: { desert: TRAITS.poustni.earn.need } };
    s = { ...s, mil: { ...s.mil, gens } };
    const t = advance(s, 48);
    expect(t.mil.gens[gi].tr).toEqual(['zimni']);
    expect(t.mil.gens[fi].tr).toEqual(['poustni']);
    const logs = t.log.items.filter((e) => e.k === 'gtrait');
    expect(logs.length).toBe(1);
    expect(logs[0].y).toBe('zimni');
    expect(logs[0].x).toBe(gens[gi].nm);
  });
});

describe('zimní část postihů počasí', () => {
  it('zimní část nepřesáhne celkový postih; v lednu ji někde najdeme, v tropech ne', () => {
    let cold = 0, tropic = 0;
    for (const tick of [24 * 15, 24 * 40, 24 * 196]) {
      for (let p = 1; p <= W.L; p += 37) {
        const x = weatherAt(tick, p);
        expect(x.watk).toBeLessThanOrEqual(x.atk + 1e-12);
        expect(x.wspd).toBeLessThanOrEqual(x.spd + 1e-12);
        expect(x.worg).toBeLessThanOrEqual(x.org + 1e-12);
        expect(x.wattr).toBeLessThanOrEqual(x.attr + 1e-12);
        if (tick < 24 * 60 && x.watk >= ARMY.TRAIT_COLD) cold++;
        const cl = W.regions[W.region[p] - 1][1];
        if (cl === 'tropical') { tropic++; expect(x.watk).toBe(0); }
      }
    }
    expect(cold).toBeGreaterThan(5);
    expect(tropic).toBeGreaterThan(5);
  });
});
