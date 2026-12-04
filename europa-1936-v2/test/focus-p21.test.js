// P21: hlubší stromy cílů – každá volba ve všech stromech vede dolů dlouhou cestou a každá země má nové volby.
import { describe, it, expect } from 'vitest';
import {
  createGame, getWorld, advance, focusTree, focusStatus, startFocus, FOCUS_TREES, FOCUS_BY_ID, TECHS, EQUIP, fxText,
} from '../src/engine/index.js';
import { aiMayFocus } from '../src/engine/nat/day.js';
import { GENERIC_DEEP, HIST_DEEP, deepen } from '../src/data/nat/focuses_deep.js';
import { NATIONAL_DEEP } from '../src/data/nat/focuses_deep_nat.js';
import { WORLD_NEW } from '../src/data/nat/focuses_world2.js';
import { SPIRITS } from '../src/data/nat/spirits.js';
import { DEEP_SPIRITS } from '../src/data/nat/spirits_deep.js';
import { IDEOLOGIES } from '../src/data/countries.js';
import { focusLayout } from '../src/ui/nat/focusLayout.js';

const W = getWorld();
const idx = (t) => W.ownerIdx[t];
const pre = (tag) => (tag === 'DEFAULT' ? 'def' : tag.toLowerCase());
const isNew = (f) => /_w_|_k\d+$|_d\d+$/.test(f.id);   // P21: nové volby (`_w_`) a pokračování voleb (`_k1`, `_k2`, …); P23: pokračování větví (`_d1`, …)
const MOD_KEYS = ['stab', 'ws', 'cons', 'build', 'prod', 'extract', 'imp', 'man', 'research', 'mob'];

/** Hloubka pod cílem: nejdelší cesta dolů přes předpoklady (`req`). */
function depths(tree) {
  const kids = new Map();
  for (const f of tree) for (const r of f.req) { if (!kids.has(r)) kids.set(r, []); kids.get(r).push(f.id); }
  const memo = new Map();
  const d = (id) => {
    if (memo.has(id)) return memo.get(id);
    memo.set(id, 0);
    const v = Math.max(0, ...(kids.get(id) || []).map((k) => 1 + d(k)));
    memo.set(id, v);
    return v;
  };
  return d;
}

/** Účinek odkazuje jen na existující data a dá se popsat. */
function fxValid(where, e) {
  if (e.t === 'boost') expect(TECHS[e.id], `${where}: ${e.id}`).toBeTruthy();
  if (e.t === 'spirit') expect(SPIRITS[e.id], `${where}: ${e.id}`).toBeTruthy();
  if (e.t === 'stock') expect(EQUIP[e.eq], `${where}: ${e.eq}`).toBeTruthy();
  if (e.t === 'party') expect(e.i === 'gov' || !!IDEOLOGIES[e.i], `${where}: ${e.i}`).toBe(true);
  if (e.t === 'rel') expect(idx(e.tag), `${where}: ${e.tag}`).toBeGreaterThan(0);
  if (e.t === 'bld') expect(['afb', 'radar', 'dok', 'aa', 'nb']).toContain(e.k);
  expect(fxText(e) === null || typeof fxText(e) === 'string').toBe(true);
}
const rowsValid = (where, rows) => {
  for (const [n, days, fx, x = {}] of rows) {
    expect(typeof n, where).toBe('string');
    expect(days, where).toBeGreaterThan(0);
    expect(fx.length, `${where}: ${n}`).toBeGreaterThan(0);
    for (const e of fx) fxValid(`${where}: ${n}`, e);
    for (const k in x.mod || {}) expect(MOD_KEYS, `${where}: ${n}`).toContain(k);
  }
};

describe('P21: každá volba vede dolů', () => {
  it('ve všech stromech má každá možnost volby pod sebou aspoň čtyři další cíle', () => {
    let opts = 0;
    for (const tag in FOCUS_TREES) {
      const tree = FOCUS_TREES[tag], d = depths(tree);
      expect(tree.length, tag).toBeGreaterThanOrEqual(300);
      for (const f of tree) if (f.excl.length) { opts++; expect(d(f.id), `${tag}: ${f.id}`).toBeGreaterThanOrEqual(4); }
    }
    expect(opts).toBeGreaterThan(3000);
  });

  it('pokračování navazuje pod konec větve volby a dědí příznak obecné větve', () => {
    for (const tag in FOCUS_TREES) {
      for (const f of FOCUS_TREES[tag]) {
        const m = /^(.*)_k(\d+)$/.exec(f.id);
        if (!m) continue;
        const opt = FOCUS_BY_ID[m[1]];
        expect(opt && opt.excl.length, f.id).toBeTruthy();
        expect(!!f.gen, f.id).toBe(!!opt.gen);
        expect(f.req.length).toBe(1);
        if (m[2] !== '1') expect(f.req[0]).toBe(`${m[1]}_k${+m[2] - 1}`);
        else {   // první cíl pokračování: pod volbou nebo pod jejím (nevýlučným) potomkem
          const up = new Set();
          const walk = (id) => { if (up.has(id)) return; up.add(id); for (const r of FOCUS_BY_ID[id].req) walk(r); };
          walk(f.req[0]);
          expect(up.has(m[1]), f.id).toBe(true);
        }
      }
    }
  });

  it('data pokračování: platné účinky, duchové z vrcholů cest existují', () => {
    for (const k in GENERIC_DEEP) rowsValid(k, GENERIC_DEEP[k]);
    for (const k in HIST_DEEP) rowsValid(k, HIST_DEEP[k]);
    for (const k in NATIONAL_DEEP) {
      rowsValid(k, NATIONAL_DEEP[k]);
      expect(FOCUS_BY_ID[k] && FOCUS_BY_ID[k].excl.length, `volba ${k}`).toBeTruthy();
      expect(FOCUS_BY_ID[`${k}_k1`], k).toBeTruthy();
    }
    for (const k in GENERIC_DEEP) expect(FOCUS_BY_ID[`ger_${k}`] || FOCUS_BY_ID[`cze_${k}`], k).toBeTruthy();
    for (const id in DEEP_SPIRITS) { expect(SPIRITS[id]).toBe(DEEP_SPIRITS[id]); expect(DEEP_SPIRITS[id].n.length).toBeGreaterThan(3); }
  });

  it('historická cesta pokračuje jen pod svým kořenem; historická AI ji nevybere', () => {
    const s = createGame({ player: 'CZE' }), hist = { ...s, ai: { ...(s.ai || {}), hist: true } };
    for (const tag in FOCUS_TREES) {
      const roots = FOCUS_TREES[tag].filter((f) => f.path === 'hist' && !f.req.length);   // kořen historické cesty (u velmocí `…_alt_kurz`)
      expect(roots.length, tag).toBe(1);
      const root = roots[0], k1 = FOCUS_BY_ID[`${root.id}_k1`];
      expect(k1, tag).toBeTruthy();
      expect(k1.gen, tag).toBeFalsy();
      if (tag !== 'DEFAULT' && s.nat.own[idx(tag)]) expect(aiMayFocus(hist, idx(tag), s.nat.own[idx(tag)], root), tag).toBe(false);
    }
  });

  it('deepen: strom bez voleb se nemění, k obecné volbě přidá řetěz s jedinečnými polohami', () => {
    const F = (id, x, extra = {}) => ({ id, n: id, x, y: 0, days: 35, req: [], fx: [], any: [], excl: [], mod: null, ai: 5, info: '', path: '', ...extra });
    const plain = [F('xx_a', 0), F('xx_b', 1, { req: ['xx_a'] })];
    expect(deepen(plain, 'XX')).toBe(plain);
    const tree = [F('xx_px_neut', 0, { gen: 1, excl: ['xx_px_dem'] }), F('xx_px_dem', 1, { gen: 1, excl: ['xx_px_neut'] })];
    const out = deepen(tree, 'XX');
    expect(out.length).toBe(2 + GENERIC_DEEP.px_neut.length + GENERIC_DEEP.px_dem.length);
    expect(new Set(out.map((f) => `${f.x},${f.y}`)).size).toBe(out.length);
    expect(out.find((f) => f.id === 'xx_px_neut_k1').req).toEqual(['xx_px_neut']);
    for (const f of out.slice(2)) { expect(f.gen).toBe(1); expect(f.ai).toBeGreaterThan(5); }
  });
});

describe('P21: nové volby všech zemí', () => {
  it('každá země (i výchozí strom) má nové volby se třemi nebo dvěma možnostmi', () => {
    for (const tag in FOCUS_TREES) {
      const rows = WORLD_NEW[tag];
      expect(rows && rows.length, tag).toBeGreaterThanOrEqual(16);
      const ids = new Set(FOCUS_TREES[tag].map((f) => f.id));
      for (const [id, n, days, req, fx, x = {}] of rows) {
        expect(id.startsWith(`${pre(tag)}_w_`), id).toBe(true);
        expect(ids.has(id), id).toBe(true);
        expect(days).toBeGreaterThan(0);
        for (const r of [...req, ...(x.excl || [])]) expect(ids.has(r), `${id} → ${r}`).toBe(true);
        rowsValid(id, [[n, days, fx, x]]);
      }
      const opts = rows.filter((r) => (r[5] || {}).excl);
      expect(opts.length, tag).toBeGreaterThanOrEqual(3);
      for (const r of opts) expect(r[5].excl.length, r[0]).toBeGreaterThanOrEqual(1);
    }
  });

  it('nové cíle jsou v pořadí AI až za všemi dosavadními (historie se nemění)', () => {
    for (const tag in FOCUS_TREES) {
      const tree = FOCUS_TREES[tag];
      const oldMax = Math.max(...tree.filter((f) => !isNew(f)).map((f) => f.ai));
      const fresh = tree.filter(isNew);
      expect(fresh.length, tag).toBeGreaterThan(80);
      for (const f of fresh) expect(f.ai, f.id).toBeGreaterThan(oldMax);
    }
  });

  it('hráč si vybere možnost a cesta pokračuje dolů; ostatní možnosti se zavřou', () => {
    const CZE = idx('CZE');
    let s = { ...createGame({ player: 'CZE' }), paused: false };
    s = { ...s, nat: { ...s.nat, own: s.nat.own.map((x, i) => (i === CZE ? { ...x, done: { ...x.done, cze_w_storm: 1 } } : x)) } };
    expect(focusStatus(s.nat.own[CZE], FOCUS_BY_ID.cze_w_armed)).toBe('available');
    const t = startFocus(s, CZE, 'cze_w_armed');
    expect(t).not.toBe(s);
    s = advance(t, 24 * 40);
    const own = s.nat.own[CZE];
    expect(own.done.cze_w_armed).toBeTruthy();
    expect(focusStatus(own, FOCUS_BY_ID.cze_w_armed1)).toBe('available');
    expect(focusStatus(own, FOCUS_BY_ID.cze_w_guarantee)).toBe('excluded');
    expect(focusStatus(own, FOCUS_BY_ID.cze_w_bloc1)).toBe('locked');
  });

  it('strom ČSR: všechny cíle mají polohu, nové volby jsou v oddílu Národní cesta', () => {
    const s = createGame({ player: 'CZE' }), tree = focusTree(s, idx('CZE'));
    const { pos, cols, rows, secs } = focusLayout(tree);
    expect(pos.size).toBe(tree.length);
    const ratio = (cols * 136) / (rows * 124);
    expect(ratio).toBeGreaterThan(1.2);
    expect(ratio).toBeLessThan(4);
    // nové volby země nejsou obecné větve: patří do pásů oddílu „Národní cesta“ (před prvním pásem jiného oddílu)
    const otherBand = Math.min(...secs.filter((x) => x.sec !== 'nat' && !secs.some((y) => y.row === x.row && y.sec === 'nat')).map((x) => x.row));
    for (const f of tree) if (/_w_/.test(f.id)) { expect(f.gen, f.id).toBeFalsy(); expect(pos.get(f.id).row, f.id).toBeLessThan(otherBand); }
    // cesta jde dolů: každý další cíl řetězu je níž
    const chain = ['cze_w_storm', 'cze_w_armed', 'cze_w_armed1', 'cze_w_armed2', 'cze_w_armed3', 'cze_w_armed4'];
    for (let i = 1; i < chain.length; i++) expect(pos.get(chain[i]).row).toBeGreaterThan(pos.get(chain[i - 1]).row);
  });
});
