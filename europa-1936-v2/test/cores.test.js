// P18: jádrová území – původní státy, jádra navíc z dat, jádra nových zemí, začlenění za politickou moc; lidská síla z nejádrového území.
import { describe, it, expect } from 'vitest';
import {
  createGame, getWorld, countryStats, isCore, coreManFactor, integrateCost, integrateBlock, integrateState, splitCountry, releaseIds, RELEASES,
  DIP, validateState, packGame, unpackGame,
} from '../src/engine/index.js';

const W = getWorld();
const I = (t) => W.ownerIdx[t];
const stateNamed = (n) => W.states.findIndex((x) => x && x.n === n);
const firstOf = (tag) => W.states.findIndex((x, i) => i > 0 && x && W.stateOwner0[i] === I(tag));
/** Převede stát `s` (vlastnictví i kontrolu provincií) zemi `o`. */
function give(s0, s, o) {
  const stateOwner = s0.stateOwner.slice(), ctrl = s0.ctrl.slice();
  stateOwner[s] = o;
  for (const p of W.states[s].v) ctrl[p] = o;
  return { ...s0, stateOwner, ctrl, ownerVer: s0.ownerVer + 1 };
}
const withPp = (s, o, pp) => { const own = s.pol.own.slice(); own[o] = { ...own[o], pp }; return { ...s, pol: { ...s.pol, own } }; };

describe('jádrová území (P18)', () => {
  const s0 = createGame({ player: 'GER' });
  it('původní státy a jádra navíc z dat', () => {
    expect(isCore(s0, I('GER'), firstOf('GER'))).toBe(true);
    expect(isCore(s0, I('GER'), firstOf('AUS'))).toBe(true);
    expect(isCore(s0, I('GER'), stateNamed('Sudety-sever'))).toBe(true);
    expect(isCore(s0, I('GER'), firstOf('POL'))).toBe(false);
    expect(isCore(s0, I('SOV'), stateNamed('Lvov'))).toBe(true);
    expect(isCore(s0, I('SOV'), firstOf('EST'))).toBe(true);
    expect(isCore(s0, I('ITA'), firstOf('ETH'))).toBe(false);
    expect(coreManFactor(s0, I('ITA'), firstOf('ETH'))).toBe(DIP.NONCORE_MAN);
  });
  it('nejádrové území dá jen zlomek lidské síly, plnou obyvatel', () => {
    const pl = firstOf('POL'), before = countryStats(s0, 'GER');
    expect(before.manCore).toBeCloseTo(before.manPop, 6);
    const s = give(s0, pl, I('GER')), after = countryStats(s, 'GER');
    const add = after.manPop - before.manPop;
    expect(add).toBeGreaterThan(0);
    expect(after.manCore - before.manCore).toBeCloseTo(add * DIP.NONCORE_MAN, 6);
  });
  it('začlenění stojí politickou moc, stát pak dává plnou lidskou sílu; podmínky', () => {
    const pl = firstOf('POL'), GER = I('GER');
    let s = give(s0, pl, GER);
    expect(integrateBlock(withPp(s, GER, 0), GER, pl)).toMatch(/politická moc/);
    expect(integrateBlock(s0, GER, pl)).toMatch(/nepatří/);
    expect(integrateBlock(s, GER, firstOf('GER'))).toMatch(/jádrovým/);
    const occ = s.ctrl.slice(); occ[W.states[pl].v[0]] = I('POL');
    expect(integrateBlock(withPp({ ...s, ctrl: occ }, GER, 500), GER, pl)).toMatch(/cizí vojska/);
    s = withPp(s, GER, 500);
    const st1 = countryStats(s, 'GER');
    const t = integrateState(s, GER, pl);
    expect(t).not.toBe(s);
    expect(isCore(t, GER, pl)).toBe(true);
    expect(t.pol.own[GER].pp).toBe(500 - integrateCost(pl));
    expect(t.log.items.at(-1).k).toBe('integ');
    expect(countryStats(t, 'GER').manCore).toBeGreaterThan(st1.manCore);   // přepočet po změně jader
    expect(countryStats(t, 'GER').manCore).toBeCloseTo(countryStats(t, 'GER').manPop, 6);
    expect(integrateState(t, GER, pl)).toBe(t);
    expect(isCore(s, GER, pl)).toBe(false);   // původní stav beze změny
    expect(validateState(t)).toBeNull();
    expect(unpackGame(JSON.parse(JSON.stringify(packGame(t)))).state.occ.core).toEqual(t.occ.core);
  });
  it('nová země (uvolnění národa) bere své státy za jádrová území', () => {
    const [loser, rule] = Object.entries(RELEASES).find(([tag, r]) => I(tag) && I(r.tag) && releaseIds(s0, I(tag)).length > 0 && W.owners[I(r.tag)].dyn);
    const nu = I(rule.tag), ids = releaseIds(s0, I(loser));
    const t = splitCountry(s0, I(loser), nu, ids, false, 0, true);
    expect(t).not.toBe(s0);
    for (const s of ids) if (t.stateOwner[s] === nu) expect(isCore(t, nu, s)).toBe(true);
    expect(countryStats(t, rule.tag).manCore).toBeCloseTo(countryStats(t, rule.tag).manPop, 6);
  });
});
