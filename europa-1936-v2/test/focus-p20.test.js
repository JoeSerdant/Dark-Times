// P20: víc národních cílů (evropské země, hlavně Československo), víc rozhodnutí, víc voleb v událostech a přehlednější strom cílů.
import { describe, it, expect } from 'vitest';
import {
  createGame, getWorld, advance, applyFx, pendingEvents, chooseEvent, focusTree, takeDecision, decisionBlock,
  FOCUS_TREES, EVENTS, EVENT_BY_ID, DECISION_BY_ID, TECHS, ADVISORS, EQUIP, fxText,
} from '../src/engine/index.js';
import { aiOption } from '../src/engine/nat/day.js';
import { EURO_GROW } from '../src/data/nat/focuses_euro.js';
import { EURO_EVENTS, EXTRA_OPTS } from '../src/data/nat/events_euro.js';
import { EURO_DECISIONS } from '../src/data/nat/decisions_euro.js';
import { SPIRITS } from '../src/data/nat/spirits.js';
import { IDEOLOGIES } from '../src/data/countries.js';
import { focusLayout, labelCols, SECTION_NAMES } from '../src/ui/nat/focusLayout.js';

const W = getWorld();
const idx = (t) => W.ownerIdx[t];
const CZE = idx('CZE');
const withPp = (s, o, pp) => ({ ...s, pol: { ...s.pol, own: s.pol.own.map((x, i) => (i === o ? { ...x, pp } : x)) } });
const give = (s, o, ids) => { const own = s.nat.own.slice(); const done = { ...own[o].done }; ids.forEach((i) => { done[i] = 1; }); own[o] = { ...own[o], done }; return { ...s, nat: { ...s.nat, own } }; };

/** Účinek odkazuje jen na existující data (technologie, duchy, poradce, výzbroj, události, strany, země, budovy). */
function fxValid(where, e) {
  if (e.t === 'boost') expect(TECHS[e.id], `${where}: ${e.id}`).toBeTruthy();
  if (e.t === 'spirit') expect(SPIRITS[e.id], `${where}: ${e.id}`).toBeTruthy();
  if (e.t === 'adv') expect(ADVISORS[e.id] && ADVISORS[e.id].slot, `${where}: ${e.id}`).toBe(e.slot);
  if (e.t === 'stock') expect(EQUIP[e.eq], `${where}: ${e.eq}`).toBeTruthy();
  if (e.t === 'event') expect(EVENT_BY_ID[e.id], `${where}: ${e.id}`).toBeTruthy();
  if (e.t === 'party') expect(e.i === 'gov' || !!IDEOLOGIES[e.i], `${where}: ${e.i}`).toBe(true);
  if (e.t === 'rel') expect(idx(e.tag), `${where}: ${e.tag}`).toBeGreaterThan(0);
  if (e.t === 'bld') expect(['afb', 'radar', 'dok', 'aa', 'nb']).toContain(e.k);
  expect(fxText(e) === null || typeof fxText(e) === 'string').toBe(true);
}

describe('P20: nové národní cíle', () => {
  it('evropské větve: platné předpoklady, vzájemné vylučování a účinky', () => {
    let n = 0;
    for (const tag in EURO_GROW) {
      const tree = FOCUS_TREES[tag];
      expect(tree, tag).toBeTruthy();
      const ids = new Set(tree.map((f) => f.id));
      for (const [id, , days, req, fx, x = {}] of EURO_GROW[tag]) {
        n++;
        expect(ids.has(id), id).toBe(true);
        expect(id.startsWith(`${tag.toLowerCase()}_e_`), id).toBe(true);
        expect(days).toBeGreaterThan(0);
        for (const r of [...req, ...(x.any || []), ...(x.excl || [])]) expect(ids.has(r), `${id} → ${r}`).toBe(true);
        for (const o of x.excl || []) expect(tree.find((f) => f.id === o).excl, `${id} ↔ ${o}`).toContain(id);
        for (const e of fx) fxValid(id, e);
      }
    }
    expect(n).toBeGreaterThan(200);
    expect(EURO_GROW.CZE.length).toBeGreaterThanOrEqual(40);
  });

  it('nové cíle jsou v pořadí AI až za všemi dosavadními (historie se nemění)', () => {
    for (const tag in EURO_GROW) {
      const tree = FOCUS_TREES[tag], fresh = new Set(EURO_GROW[tag].map((r) => r[0]));
      const p21 = (f) => /_w_|_k\d+$|_d\d+$/.test(f.id);   // P21: nové volby a pokračování voleb jsou ještě dál (P23: pokračování větví také)
      const oldMax = Math.max(...tree.filter((f) => !fresh.has(f.id) && !p21(f)).map((f) => f.ai));
      for (const f of tree) if (fresh.has(f.id)) expect(f.ai, f.id).toBeGreaterThan(oldMax);
    }
  });

  it('v žádném stromu se název cíle neopakuje', () => {
    for (const tag in FOCUS_TREES) {
      const names = FOCUS_TREES[tag].map((f) => f.n);
      const dup = names.filter((n, i) => names.indexOf(n) !== i);
      expect(dup, tag).toEqual([]);
    }
  });

  it('cíl spustí událost s volbami; sama od sebe nenastane', () => {
    for (const ev of EURO_EVENTS) {
      expect(ev.cond.from).toBeGreaterThan(100000);
      expect(ev.opts.length).toBeGreaterThanOrEqual(3);
      const by = Object.values(EURO_GROW).flat().filter((r) => r[4].some((e) => e.t === 'event' && e.id === ev.id));
      expect(by.length, ev.id).toBeGreaterThan(0);
      for (const o of ev.opts) for (const e of o.fx) fxValid(ev.id, e);
    }
    let s = { ...createGame({ player: 'CZE' }), paused: false };
    s = applyFx(s, CZE, [{ t: 'event', id: 'cze_e_ev_buyers', days: 1 }]);
    s = advance(s, 48);
    const p = pendingEvents(s, 'CZE').find((x) => x.id === 'cze_e_ev_buyers');
    expect(p.ev.opts.length).toBe(4);
    const t = chooseEvent(s, CZE, 'cze_e_ev_buyers', 3);
    expect(t).not.toBe(s);
    expect(t.nat.pend.some((x) => x.id === 'cze_e_ev_buyers')).toBe(false);
  });
});

describe('P20: víc voleb v událostech', () => {
  it('každá událost kromě ultimát má aspoň dvě volby, dvouvolbové mají třetí', () => {
    for (const ev of EVENTS) if (!ev.id.startsWith('ult_')) expect(ev.opts.length, ev.id).toBeGreaterThanOrEqual(2);
    for (const id in EXTRA_OPTS) {
      expect(EVENT_BY_ID[id], id).toBeTruthy();
      for (const [n, fx] of EXTRA_OPTS[id]) { expect(n.length).toBeGreaterThan(5); for (const e of fx) fxValid(id, e); }
    }
  });

  it('nová volba nemění volbu AI a nese příznaky první volby', () => {
    for (const id in EXTRA_OPTS) {
      const ev = EVENT_BY_ID[id], k = EXTRA_OPTS[id].length, base = ev.opts.slice(0, ev.opts.length - k);
      expect(aiOption(ev), id).toBe(aiOption({ ...ev, opts: base }));
      const flags = base[0].fx.filter((e) => e.t === 'flag').map((e) => e.id);
      for (const o of ev.opts.slice(base.length)) {
        expect(o.ai).toBe(0);
        for (const f of flags) expect(o.fx.some((e) => e.t === 'flag' && e.id === f), `${id}: ${f}`).toBe(true);
      }
    }
  });
});

describe('P20: další rozhodnutí', () => {
  it('data: jen pro hráče, platné účinky a podmínky', () => {
    expect(EURO_DECISIONS.length).toBeGreaterThanOrEqual(40);
    for (const d of EURO_DECISIONS) {
      expect(DECISION_BY_ID[d.id]).toBe(d);
      expect(d.ai, d.id).toBeFalsy();
      expect(d.cost).toBeGreaterThan(0);
      expect(d.cd).toBeGreaterThan(0);
      expect(d.fx.length).toBeGreaterThan(0);
      for (const e of d.fx) fxValid(d.id, e);
      for (const t of d.when.tag || []) for (const f of d.when.focus || []) expect(FOCUS_TREES[t].some((x) => x.id === f), `${d.id}: ${f}`).toBe(true);
    }
  });

  it('rozhodnutí vázané na cíl: nejdřív cíl, pak účinky a jednorázovost', () => {
    let s = withPp(createGame({ player: 'CZE' }), CZE, 200);
    expect(decisionBlock(s, CZE, 'e_cze_zakazky')).toMatch(/Zbraně na vývoz/);
    expect(decisionBlock(s, idx('GER'), 'e_cze_sbirka')).toBeTruthy();
    const a = takeDecision(s, CZE, 'e_cze_sbirka');
    expect(a).not.toBe(s);
    expect(a.pol.own[CZE].pp).toBe(200 - DECISION_BY_ID.e_cze_sbirka.cost);
    expect(a.pol.own[CZE].ws).toBeGreaterThan(s.pol.own[CZE].ws);
    expect(decisionBlock(a, CZE, 'e_cze_sbirka')).toBeTruthy();   // jednorázové
    s = give(s, CZE, ['cze_e_sell']);
    expect(decisionBlock(s, CZE, 'e_cze_zakazky')).toBe(null);
  });
});

describe('P20: strom cílů v oddílech', () => {
  const s0 = createGame({ player: 'CZE' });
  it('strom ČSR: vlastní cíle nahoře, obecné větve v oddílech, rozumný poměr stran', () => {
    const tree = focusTree(s0, CZE);
    const { pos, cols, rows, secs } = focusLayout(tree);
    expect(pos.size).toBe(tree.length);
    expect(secs[0].sec).toBe('nat');
    expect(secs[0].row).toBe(0);
    const kinds = new Set(secs.map((x) => x.sec));
    for (const k of ['nat', 'industry', 'research', 'army']) expect(kinds.has(k), k).toBe(true);
    for (const x of secs) expect(x.n).toBe(SECTION_NAMES[x.sec]);
    const ratio = (cols * 136) / (rows * 124);
    expect(ratio).toBeGreaterThan(1.2);
    expect(ratio).toBeLessThan(4);
    // vlastní cíle země (bez příznaku gen) jsou všechny v pásech oddílu „Národní cesta“, před prvním pásem jiného oddílu
    const otherBand = Math.min(...secs.filter((x) => x.sec !== 'nat' && !secs.some((y) => y.row === x.row && y.sec === 'nat')).map((x) => x.row));
    for (const f of tree) if (!f.gen) expect(pos.get(f.id).row, f.id).toBeLessThan(otherBand);
  });

  it('nadpisy oddílů ve stejném pásu se nepřekrývají', () => {
    const w = getWorld();
    for (let o = 1; o < w.owners.length; o++) {
      if (!s0.nat.own[o]) continue;
      const tree = focusTree(s0, o);
      if (!tree.length) continue;
      const { secs } = focusLayout(tree);
      for (let i = 1; i < secs.length; i++) if (secs[i].row === secs[i - 1].row) expect(secs[i].col - secs[i - 1].col, w.owners[o].tag).toBeGreaterThanOrEqual(labelCols(secs[i - 1].sec));
    }
  });
});
