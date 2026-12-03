// P19: rozšíření mírové konference – demilitarizace, demontáž průmyslu, těžební práva, vynucená vláda, reparace, kořist při kapitulaci.
import { describe, it, expect } from 'vitest';
import {
  createGame, getWorld, declareWar, capitulate, validateState, DIP, confClaimsDone, confActs, confStateAct, confGov, confReparations,
  isDmz, rightsOf, tallyOwners, ideologyOf, lootOnFall, peaceDay, actCost,
} from '../src/engine/index.js';

const W = getWorld();
const idx = (t) => W.ownerIdx[t];
const GER = idx('GER'), SOV = idx('SOV'), PLN = idx('POL');
const statesOf = (s, o) => { const out = []; for (let x = 1; x < W.states.length; x++) if (s.stateOwner[x] === o) out.push(x); return out; };

/** Polsko ve válce s Německem a SSSR; Německo (hráč) drží západní polovinu a hlavní město, SSSR tři východní státy. */
function partition(player = 'GER') {
  let s = createGame({ player, aiLevel: 0 });
  s = declareWar(declareWar(s, 'GER', 'POL'), 'SOV', 'POL');
  const cx = (st) => W.land[W.states[st].cap].c[0];
  const pol = statesOf(s, PLN).sort((a, b) => cx(a) - cx(b));
  const capState = W.provState[W.owners[PLN].cap];
  const ger = new Set(pol.slice(0, Math.floor(pol.length / 2)).concat([capState]));
  const sov = new Set(pol.slice(pol.length - 3).filter((x) => !ger.has(x)));
  const ctrl = s.ctrl.slice();
  for (const st of pol) { const o = ger.has(st) ? GER : sov.has(st) ? SOV : 0; if (o) for (const p of W.states[st].v) ctrl[p] = o; }
  return { ...s, ctrl };
}
const rich = (s) => ({ ...s, dip: { ...s.dip, conf: s.dip.conf.map((x) => ({ ...x, pts: { ...x.pts, [GER]: 9999 } })) } });

describe('akce nad státy během dražby', () => {
  const t = rich(capitulate(partition(), PLN));
  const c = t.dip.conf[0];
  it('seznam akcí nabízí demilitarizaci u každého státu poraženého', () => {
    const rows = confActs(t, c.id);
    expect(rows.length).toBe(statesOf(t, PLN).length);
    expect(rows.every((r) => r.acts.some((a) => a.a === 'demil' && a.block === null))).toBe(true);
  });
  it('demilitarizace udělá ze státu pásmo a stojí body; neplatná akce stav nemění', () => {
    const s = statesOf(t, PLN)[0];
    const cost = actCost(t, c, GER, s, 'demil');
    const u = confStateAct(t, c.id, s, 'demil');
    expect(isDmz(u, s)).toBe(true);
    expect(u.dip.dmz[s]).toBeGreaterThan(u.tick);   // pásmo na DMZ_YEARS let
    const c2 = u.dip.conf[0];
    expect(c2.log.some((x) => x.a === 'demil' && x.s === s)).toBe(true);
    expect(c2.pts[GER]).toBeLessThanOrEqual(9999 - cost);
    expect(u.log.items.some((e) => e.k === 'confact' && e.o === GER && e.y === 'demil')).toBe(true);
    expect(confStateAct(u, c.id, s, 'demil')).toBe(u);          // už je pásmem
    expect(confStateAct(t, c.id, s, 'nic')).toBe(t);
    expect(confStateAct(t, 999, s, 'demil')).toBe(t);
    expect(validateState(u)).toBeNull();
  });
  it('demontáž přesune polovinu továren do států vítěze', () => {
    const s = statesOf(t, PLN)[0];
    const st = t.ind.st.slice(); st[s] = { ...st[s], civ: 4, mil: 2 };
    const t2 = { ...t, ind: { ...t.ind, st } };
    const before = tallyOwners(t2)[GER];
    const u = confStateAct(t2, c.id, s, 'dis');
    expect(u.ind.st[s].civ).toBe(2);
    expect(u.ind.st[s].mil).toBe(1);
    const after = tallyOwners(u)[GER];
    expect(after.civ + after.mil).toBeGreaterThan(before.civ + before.mil);
  });
  it('těžební práva: suroviny státu těží vítěz, po lhůtě práva skončí', () => {
    const s = statesOf(t, PLN).find((x) => Object.keys(t.ind.st[x]?.res || {}).length && t.ctrl[W.states[x].cap] === PLN);   // neokupovaný stát
    expect(s).toBeTruthy();
    const u = confStateAct(t, c.id, s, 'rights');
    expect(rightsOf(u, s)).toMatchObject({ o: GER });
    const r = Object.keys(u.ind.st[s].res)[0];
    expect(tallyOwners(u)[GER].res[r]).toBeGreaterThan(tallyOwners(t)[GER].res[r] || 0);
    const late = peaceDay({ ...u, tick: rightsOf(u, s).t + 1 });
    expect(rightsOf(late, s)).toBeNull();
  });
});

describe('rozhodnutí o zbytku země', () => {
  const t = confClaimsDone(capitulate(partition(), PLN), capitulate(partition(), PLN).dip.conf[0].id);
  const r = t.dip.conf[0];
  it('vynucená vláda: poražený přijme ideologii vítěze a zůstane samostatný', () => {
    expect(r.ph).toBe('rump');
    const u = confGov(t, r.id);
    expect(ideologyOf(u, PLN)).toBe(ideologyOf(u, GER));
    expect(u.dip.cap[PLN]).toBe(0);
    expect(u.dip.sub[PLN] || 0).toBe(0);
    expect(u.dip.conf).toHaveLength(0);
    expect(u.log.items.some((e) => e.k === 'forcegov' && e.o === GER && e.x === PLN)).toBe(true);
    expect(validateState(u)).toBeNull();
  });
  it('reparace: poražený odvádí vítězi část civilních továren', () => {
    const u = confReparations(t, r.id);
    expect(u.ind.rep).toEqual([expect.objectContaining({ a: PLN, b: GER })]);
    const a = tallyOwners(t), b = tallyOwners(u);
    if (a[PLN].civ >= 7) expect(b[GER].civ).toBeGreaterThan(a[GER].civ);
    expect(b[PLN].civ + b[GER].civ).toBe(a[PLN].civ + a[GER].civ);
    expect(validateState(u)).toBeNull();
    expect(peaceDay({ ...u, tick: u.ind.rep[0].t + 1 }).ind.rep).toHaveLength(0);
  });
  it('během dražby se o vládě ani reparacích nerozhoduje', () => {
    const b = capitulate(partition(), PLN);
    expect(confGov(b, b.dip.conf[0].id)).toBe(b);
    expect(confReparations(b, b.dip.conf[0].id)).toBe(b);
  });
});

describe('kořist', () => {
  it('země, která dobyla nejvíc, získá podíl skladu výzbroje a paliva poraženého', () => {
    const s = partition();
    const eq = Object.keys(s.mil.stock[PLN]).find((k) => s.mil.stock[PLN][k] >= 10);
    const u = lootOnFall(s, PLN, GER);
    const k = Math.floor(s.mil.stock[PLN][eq] * DIP.LOOT);
    expect(u.mil.stock[GER][eq]).toBe((s.mil.stock[GER][eq] || 0) + k);
    expect(u.mil.stock[PLN][eq]).toBe(s.mil.stock[PLN][eq] - k);
    expect(lootOnFall(s, PLN, PLN)).toBe(s);
    expect(u.log.items.some((e) => e.k === 'loot')).toBe(true);
  });
});
