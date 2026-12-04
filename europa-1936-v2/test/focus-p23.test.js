// P23: prohloubení všech větví – každý list každého stromu pokračuje dolů aspoň do 10. řady (úroveň MIN_LEVEL).
import { describe, it, expect } from 'vitest';
import {
  createGame, getWorld, advance, focusStatus, startFocus, FOCUS_TREES, FOCUS_BY_ID, TECHS, EQUIP, fxText,
} from '../src/engine/index.js';
import { MIN_LEVEL, focusLevels, themeOfLeaf } from '../src/data/nat/focuses_deep2.js';
import { GEN_LEAF_DEEP, GENERIC_DEEP2, HIST_DEEP2, ALT_DEEP2 } from '../src/data/nat/focuses_deep2_gen.js';
import { W_DEEP } from '../src/data/nat/focuses_deep2_world.js';
import { THEMES, THEME_NEXT } from '../src/data/nat/focuses_deep2_themes.js';
import { NEAR } from '../src/data/nat/focuses_alt.js';
import { IDEOLOGIES } from '../src/data/countries.js';

const W = getWorld();
const idx = (t) => W.ownerIdx[t];
const isD = (f) => /_d\d+$/.test(f.id);
const MOD_KEYS = ['stab', 'ws', 'cons', 'build', 'prod', 'extract', 'imp', 'man', 'research', 'mob'];
const parentsOf = (tree) => { const p = new Set(); for (const f of tree) for (const r of [...f.req, ...f.any]) p.add(r); return p; };

/** Účinek odkazuje jen na existující data a dá se popsat (`$N1`/`$N2` = soused země, dosadí se ve stromu). */
function fxValid(where, e, placeholder = false) {
  if (e.t === 'boost') expect(TECHS[e.id], `${where}: ${e.id}`).toBeTruthy();
  if (e.t === 'stock') expect(EQUIP[e.eq], `${where}: ${e.eq}`).toBeTruthy();
  if (e.t === 'party') expect(!!IDEOLOGIES[e.i], `${where}: ${e.i}`).toBe(true);
  if (e.t === 'bld') expect(['afb', 'radar', 'dok', 'aa', 'nb']).toContain(e.k);
  if (e.t === 'rel') {
    if (placeholder) expect(['$N1', '$N2'], where).toContain(e.tag);
    else expect(idx(e.tag), `${where}: ${e.tag}`).toBeGreaterThan(0);
  }
  if (!placeholder) expect(fxText(e) === null || typeof fxText(e) === 'string').toBe(true);
  expect(['factory', 'stab', 'ws', 'pp', 'man', 'infra', 'stock', 'boost', 'boostslot', 'xp', 'bld', 'rel', 'party', 'spirit'], where).toContain(e.t);
}
const allLists = () => {
  const out = [];
  for (const [k, v] of Object.entries(GEN_LEAF_DEEP)) out.push([`gen ${k}`, v]);
  for (const [k, v] of Object.entries(GENERIC_DEEP2)) out.push([`volba ${k}`, v]);
  for (const [k, v] of Object.entries(HIST_DEEP2)) out.push([`hist ${k}`, v]);
  for (const [k, v] of Object.entries(ALT_DEEP2)) { out.push([`alt ${k}`, v.path]); out.push([`alt ${k} deep`, v.deep]); }
  for (const [k, v] of Object.entries(W_DEEP)) out.push([`w ${k}`, v]);
  for (const [k, v] of Object.entries(THEMES)) out.push([`téma ${k}`, v]);
  return out;
};

describe('P23: každá větev vede dolů', () => {
  it('v každém stromu vede každá větev aspoň do 10. řady', () => {
    expect(MIN_LEVEL).toBe(9);
    let added = 0;
    for (const tag in FOCUS_TREES) {
      const tree = FOCUS_TREES[tag], par = parentsOf(tree), lv = focusLevels(tree);
      for (const f of tree) if (!par.has(f.id)) expect(lv.get(f.id), `${tag} ${f.id}`).toBeGreaterThanOrEqual(MIN_LEVEL);
      added += tree.filter(isD).length;
      expect(tree.filter(isD).length, tag).toBeGreaterThan(100);
    }
    expect(added).toBeGreaterThan(30000);
  });

  it('pokračování navazuje na list: jediný předpoklad nad sebou, dědí obecnost, jedinečná poloha a název', () => {
    for (const tag in FOCUS_TREES) {
      const tree = FOCUS_TREES[tag], byId = new Map(tree.map((f) => [f.id, f]));
      const pos = new Set(), names = new Set();
      for (const f of tree) {
        const k = `${f.x},${f.y}`;
        expect(pos.has(k), `${tag} ${f.id} ${k}`).toBe(false);
        pos.add(k);
        expect(names.has(f.n), `${tag} ${f.n}`).toBe(false);
        names.add(f.n);
        if (!isD(f)) continue;
        expect(f.req.length, f.id).toBe(1);
        expect(f.any.length + f.excl.length, f.id).toBe(0);
        const up = byId.get(f.req[0]);
        expect(up, f.id).toBeTruthy();
        const leaf = byId.get(f.id.replace(/_d\d+$/, ''));
        expect(!!f.gen, f.id).toBe(!!leaf.gen);
        if (/_d1$/.test(f.id)) expect(up.id).toBe(leaf.id);
        else expect(up.id).toBe(f.id.replace(/_d(\d+)$/, (m, i) => `_d${i - 1}`));
        expect([35, 49, 70], f.id).toContain(f.days);
        for (const e of f.fx) fxValid(f.id, e);
        for (const e of f.fx) if (e.t === 'rel') expect(e.tag, f.id).not.toBe(tag);
        for (const m in f.mod || {}) expect(MOD_KEYS, f.id).toContain(m);
      }
    }
  });

  it('nové cíle mají v pořadí AI poslední místo (historická AI je nebere dřív než dosavadní cíle)', () => {
    for (const tag in FOCUS_TREES) {
      const tree = FOCUS_TREES[tag];
      const oldMax = Math.max(...tree.filter((f) => !isD(f)).map((f) => f.ai));
      for (const f of tree) if (isD(f)) expect(f.ai, f.id).toBeGreaterThan(oldMax);
    }
  });

  it('všechny seznamy pokračování jsou platné a jejich názvy se neopakují', () => {
    const seen = new Map();
    let rows = 0;
    for (const [where, list] of allLists()) {
      expect(list.length, where).toBeGreaterThanOrEqual(3);
      for (const [n, days, fx, x = {}] of list) {
        rows++;
        expect(seen.has(n), `${where}: ${n} (${seen.get(n)})`).toBe(false);
        seen.set(n, where);
        expect(days, n).toBeGreaterThan(0);
        expect(fx.length, n).toBeGreaterThan(0);
        for (const e of fx) fxValid(`${where}: ${n}`, e, true);
        for (const m in x.mod || {}) expect(MOD_KEYS, n).toContain(m);
      }
    }
    expect(rows).toBeGreaterThan(900);
    for (const t in THEME_NEXT) for (const u of THEME_NEXT[t]) expect(THEMES[u], `${t} → ${u}`).toBeTruthy();
    expect(Object.keys(THEMES).length).toBeGreaterThanOrEqual(15);
  });

  it('zdroj pokračování podle druhu listu', () => {
    const chain = (leafId) => {
      const out = [];
      for (let i = 1; FOCUS_BY_ID[`${leafId}_d${i}`]; i++) out.push(FOCUS_BY_ID[`${leafId}_d${i}`].n);
      return out;
    };
    const names = (rows) => rows.map((r) => r[0]);
    // společná větev: první řádky seznamu a vrchol na konci
    const eco = chain('cze_p2_eco6');
    expect(eco.length).toBeGreaterThan(0);
    expect(eco[0]).toBe(GEN_LEAF_DEEP.p2_eco6[0][0]);
    expect(eco[eco.length - 1]).toBe(GEN_LEAF_DEEP.p2_eco6[GEN_LEAF_DEEP.p2_eco6.length - 1][0]);
    // obecná volba za řetězem P21
    expect(chain('cze_px_mass_k3')).toEqual(names(GENERIC_DEEP2.px_mass));
    // nová volba světa; Francie má vlastní pokračování impéria
    const leafOf = (tag, re) => FOCUS_TREES[tag].find((f) => re.test(f.id) && FOCUS_BY_ID[`${f.id}_d1`]);   // původní list = cíl s pokračováním
    const blitz = leafOf('GER', /_w_blitz\d+$/);
    expect(chain(blitz.id)).toEqual(names(W_DEEP.w_blitz));
    const emp = leafOf('FRA', /_w_empire\d+$/);
    expect(chain(emp.id)).toEqual(names(W_DEEP['w_empire:FRA']));
    // vlastní národní cíl: tematický žebřík podle názvu a účinků (opevnění → obrana)
    const tree = FOCUS_TREES.CZE, byId = new Map(tree.map((f) => [f.id, f]));
    expect(themeOfLeaf(byId.get('cze_xl_fort3'), byId)).toBe('obrana');
    for (const n of chain('cze_xl_fort3')) expect(names(THEMES.obrana)).toContain(n);
    // vztahy míří na sousedy země
    const rels = tree.filter(isD).flatMap((f) => f.fx.filter((e) => e.t === 'rel').map((e) => e.tag));
    expect(rels.length).toBeGreaterThan(0);
    for (const t of rels) expect(NEAR.CZE).toContain(t);
  });

  it('hráč projde novou větví dál dolů', () => {
    const CZE = idx('CZE');
    let s = { ...createGame({ player: 'CZE' }), paused: false };
    s = { ...s, nat: { ...s.nat, own: s.nat.own.map((x, i) => (i === CZE ? { ...x, done: { ...x.done, cze_p2_eco6: 1 } } : x)) } };
    expect(focusStatus(s.nat.own[CZE], FOCUS_BY_ID.cze_p2_eco6_d1)).toBe('available');
    expect(focusStatus(s.nat.own[CZE], FOCUS_BY_ID.cze_p2_eco6_d2)).toBe('locked');
    const t = startFocus(s, CZE, 'cze_p2_eco6_d1');
    expect(t).not.toBe(s);
    s = advance(t, 24 * (FOCUS_BY_ID.cze_p2_eco6_d1.days + 3));
    const own = s.nat.own[CZE];
    expect(own.done.cze_p2_eco6_d1).toBeTruthy();
    expect(focusStatus(own, FOCUS_BY_ID.cze_p2_eco6_d2)).toBe('available');
  });
});
