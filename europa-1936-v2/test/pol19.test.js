// P19 – politika a národní cíle: rychlost mobilizace (zvýšení zákona o odvodu se v přílivu branců projeví postupně, válečná
// ekonomika mobilizaci zrychluje) a přeskakování cílů (podmínka `by` z dat nebo cíl, který zemi už nic nedá – splní se hned, bez účinků).
import { describe, it, expect } from 'vitest';
import { createGame, getWorld, validateState, startFocus, remilitarize, POL, politicsOf } from '../src/engine/index.js';
import { manMult, mobPending, mobHours, polModsOf } from '../src/engine/politics/core.js';
import { setLaw } from '../src/engine/politics/commands.js';
import { politicsDay } from '../src/engine/politics/day.js';
import { focusBypass, focusMods } from '../src/engine/nat/core.js';
import { focusTree } from '../src/engine/nat/selectors.js';
import { natDay } from '../src/engine/nat/day.js';
import { LAWS } from '../src/data/politics/index.js';
import { FOCUS_BY_ID } from '../src/data/nat/index.js';

const W = getWorld();
const GER = W.ownerIdx.GER, FRA = W.ownerIdx.FRA;
/** Země `o` s politickou mocí, podporou války a zákony podle potřeby (bez kontroly podmínek). */
const tune = (s, o, p) => { const own = s.pol.own.slice(); own[o] = { ...own[o], ...p, laws: { ...own[o].laws, ...(p.laws || {}) } }; return { ...s, pol: { ...s.pol, own } }; };
const at = (s, tick) => ({ ...s, tick });

describe('rychlost mobilizace', () => {
  const s0 = tune(createGame({ player: 'ITA' }), GER, { pp: 1000, ws: 0.9, stab: 0.8, laws: { con: 'lim', eco: 'civ' } });
  it('zvýšení odvodu se rozjíždí postupně; snížení platí hned', () => {
    const before = manMult(s0, GER);
    const n = setLaw(s0, GER, 'con', 'ext');
    expect(n).not.toBe(s0);
    const d = LAWS.con.ext.mod.man - (LAWS.con.lim.mod.man || 0);
    expect(n.pol.own[GER].mob).toEqual({ d: Math.round(d * 1e4) / 1e4, t: s0.tick });
    expect(manMult(n, GER)).toBeCloseTo(before, 6);   // hned po změně skoro nic
    const half = at(n, n.tick + mobHours(n, GER) / 2);
    expect(mobPending(half, GER)).toBeCloseTo(d / 2, 4);
    const full = at(n, n.tick + mobHours(n, GER));
    expect(mobPending(full, GER)).toBe(0);
    expect(manMult(full, GER)).toBeGreaterThan(manMult(half, GER));
    expect(manMult(half, GER)).toBeGreaterThan(manMult(n, GER));
    const view = politicsOf(half, GER).laws.find((c) => c.cat === 'con').mob;
    expect(view.done).toBeCloseTo(0.5, 2);
    expect(view.days).toBe(Math.ceil(POL.MOB_DAYS / 2));
    expect(politicsOf(full, GER).laws.find((c) => c.cat === 'con').mob).toBeNull();
    const down = setLaw(at(n, n.tick + 24), GER, 'con', 'vol');
    expect(down.pol.own[GER].mob).toBeUndefined();
    expect(validateState(n)).toBeNull();
  });
  it('válečná ekonomika mobilizaci zrychluje; po dokončení se záznam smaže', () => {
    expect(polModsOf(tune(s0, GER, { laws: { eco: 'war' } }), GER).mob).toBeCloseTo(LAWS.eco.war.mod.mob);
    expect(mobHours(tune(s0, GER, { laws: { eco: 'war' } }), GER)).toBeLessThan(mobHours(s0, GER));
    expect(mobHours(s0, GER)).toBe(POL.MOB_DAYS * 24);
    const n = setLaw(s0, GER, 'con', 'ext');
    const t = n.tick + mobHours(n, GER);
    const done = politicsDay(at(n, t - (t % 24) + 24));
    expect(done.pol.own[GER].mob).toBeUndefined();
    const mid = politicsDay(at(n, n.tick + 24));
    expect(mid.pol.own[GER].mob).toBeTruthy();
  });
});

describe('přeskočení cílů', () => {
  it('Návrat do Porýní se přeskočí, když Německo už pásmo nemá: hned splněno, bez účinků, v deníku hráče', () => {
    const s = createGame({ player: 'GER' });
    const f = FOCUS_BY_ID.ger_rhine;
    expect(focusBypass(s, GER, s.nat.own[GER], f)).toBe(false);
    expect(startFocus(s, GER, 'ger_rhine').nat.own[GER].cur.id).toBe('ger_rhine');
    const r = remilitarize(s, GER, true);
    expect(focusBypass(r, GER, r.nat.own[GER], f)).toBe(true);
    expect(focusTree(r, GER).find((x) => x.id === 'ger_rhine').canSkip).toBe(true);
    const n = startFocus(r, GER, 'ger_rhine');
    expect(n.nat.own[GER].done.ger_rhine).toBe(2);
    expect(n.nat.own[GER].cur).toBeNull();
    expect(n.pol.own[GER].ws).toBe(r.pol.own[GER].ws);   // účinky se nepoužily
    expect(n.log.items.some((e) => e.k === 'focusby' && e.x === 'ger_rhine')).toBe(true);
    expect(focusTree(n, GER).find((x) => x.id === 'ger_rhine').skipped).toBe(true);
    expect(focusTree(n, GER).some((x) => x.req.includes('ger_rhine') && x.status === 'available')).toBe(true);
    expect(validateState(n)).toBeNull();
  });
  it('rozpracovaný cíl se přeskočí, jakmile podmínka začne platit; AI přeskakuje stejně', () => {
    const s = startFocus(createGame({ player: 'ITA' }), GER, 'ger_rhine');
    const r = remilitarize(s, GER, true);
    const n = natDay(at(r, r.tick - (r.tick % 24) + 24));
    expect(n.nat.own[GER].done.ger_rhine).toBe(2);
    expect(n.nat.own[GER].cur && n.nat.own[GER].cur.id).not.toBe('ger_rhine');
  });
  it('bez podmínky v datech: cíl, který dává jen to, co země už má, se přeskočí; trvalý bonus nebo zisk nikdy', () => {
    const s = tune(createGame({ player: 'FRA' }), FRA, { laws: { eco: 'total' } });
    const own = s.nat.own[FRA];
    expect(focusBypass(s, FRA, own, { id: 'x', fx: [{ t: 'law', cat: 'eco', id: 'war' }], mod: null })).toBe(true);   // vyšší zákon platí
    expect(focusBypass(s, FRA, own, { id: 'x', fx: [{ t: 'law', cat: 'eco', id: 'war' }], mod: { prod: 0.05 } })).toBe(false);
    expect(focusBypass(s, FRA, own, { id: 'x', fx: [{ t: 'law', cat: 'eco', id: 'war' }, { t: 'pp', v: 20 }], mod: null })).toBe(false);
    expect(focusBypass(s, FRA, own, { id: 'x', fx: [{ t: 'law', cat: 'trd', id: 'closed' }], mod: null })).toBe(s.pol.own[FRA].laws.trd === 'closed');
    expect(focusBypass(s, FRA, own, { id: 'x', fx: [], mod: null })).toBe(false);
    expect(focusBypass(s, FRA, own, { id: 'x', fx: [{ t: 'pp', v: 5 }], mod: null, by: { law: { eco: 'war' } } })).toBe(true);
    expect(focusBypass(s, FRA, own, { id: 'x', fx: [{ t: 'pp', v: 5 }], mod: null, by: { gone: 'GER' } })).toBe(false);
  });
  it('přeskočený cíl nedává trvalý bonus', () => {
    const id = Object.keys(FOCUS_BY_ID).find((k) => FOCUS_BY_ID[k].mod && Object.keys(FOCUS_BY_ID[k].mod).length);
    const k = Object.keys(FOCUS_BY_ID[id].mod)[0];
    expect(focusMods({ [id]: 1 })[k]).toBeCloseTo(FOCUS_BY_ID[id].mod[k]);
    expect(focusMods({ [id]: 2 })[k]).toBeUndefined();
  });
});
