// P23: prohloubení všech větví. Každý cíl, pod kterým už nic není (list stromu), dostane pokračování dolů tak,
// aby každá větev vedla aspoň do 10. řady (úroveň MIN_LEVEL počítaná od kořene přes `req` i `any`).
// Zdroj pokračování podle druhu listu:
//  • společné cíle všech zemí (`gen`): podle klíče cíle (id bez předpony země) – GEN_LEAF_DEEP (regionální větev podle regionu),
//  • konec řetězu z P21 (`…_kN`): obecné volby GENERIC_DEEP2, historická cesta HIST_DEEP2 (podle ideologie země),
//  • alternativní politické cesty (`_alt_`): podle ideologie cesty ALT_DEEP2 (konec cesty i hluboký řetěz `_p3d`),
//  • nové volby světa (`_w_`): W_DEEP podle klíče volby,
//  • ostatní (vlastní národní cíle): tematický žebřík podle názvu a účinků listu (průmysl, armáda, letectvo, …) – THEMES.
// Řádek pokračování: [název, dny, účinky, doplňky { info, mod }]; poslední řádek seznamu je vrchol cesty
// (krátká cesta vezme první řádky a vrchol). Názvy jsou v každém stromu jedinečné: použitý název se přeskočí
// a chybějící řádky se doplní z tematického žebříku. Vztahy `$N1`/`$N2` míří na sousedy země (NEAR).
// Nové cíle mají nejnižší prioritu AI – historická AI je bere až po všech dosavadních cílech. Vlastní obsah, názvy a čísla.
import { COUNTRIES } from '../countries.js';
import { TECHS } from '../research/techs.js';
import { NAMES, NEAR } from './focuses_alt.js';
import { regionOf } from './regions.js';
import { GEN_LEAF_DEEP, GENERIC_DEEP2, HIST_DEEP2, ALT_DEEP2 } from './focuses_deep2_gen.js';
import { W_DEEP } from './focuses_deep2_world.js';
import { THEMES, THEME_NEXT } from './focuses_deep2_themes.js';

/** Nejmenší úroveň (řada od nuly), kam musí vést každá větev stromu. */
export const MIN_LEVEL = 9;

const F = (id, n, x, y, days, req, fx, extra = {}) => ({ id, n, x, y, days, req, fx, any: [], excl: [], mod: null, ai: 100, info: '', path: '', ...extra });
const MAJOR_NEAR = { GER: ['ITA', 'HUN'], SOV: ['MON', 'TUR'], ENG: ['FRA', 'USA'], FRA: ['ENG', 'BEL'], ITA: ['GER', 'HUN'], DEFAULT: ['ENG', 'FRA'] };
const ALT_FAMILY = { dem: 'democracy', com: 'communism', nep: 'communism', fas: 'fascism', nat: 'fascism', imp: 'fascism', neu: 'neutrality', mon: 'neutrality', pop: 'democracy', rus: 'neutrality' };

// Téma podle názvu listu (první shoda) a podle účinků (body). Pořadí témat rozhoduje při rovnosti.
const WORDS = [
  ['obrana', /opevn|pevnost|pevůst|bunkr|obrann|obrana|obrany|obranu|hranic|protiletad|kryty|krytů|zátaras|domobran/i],
  ['tanky', /tank|obrněn|motoriz|mechaniz|pancéř|pancíř/i],
  ['namor', /námoř|loď|lodě|lodí|lodn|flot|přístav|ponork|křižník|admirál|moře|moři|mořs|pobřež|plavb|konvoj/i],
  ['letectvo', /leteck|letect|letišt|letad|letoun|vzduš|stíhač|bombard|perut|pilot|letci|letců/i],
  ['veda', /věd|výzkum|univerzit|škol|akademi|laboratoř|vynález|techni|inženýr|rádi|radio|radar|vzdělá/i],
  ['doprava', /železnic|silnic|dálnic|doprav|(^|\s)most|trati|tratí|trať|magistrál|kanál|průplav/i],
  ['suroviny', /(^|\s)rop[auyě]|ropn|naft|uhlí|uheln|(^|\s)důl|(^|\s)dol[ůy]|(^|\s)rud|surovin|těžb|kaučuk|ložisk|rafin|syntetick|paliv/i],
  ['zeme', /zeměděl|(^|\s)půd|rolník|sedlá|úrod|venkov|statk|obilí|obiln|pastv|stáda|rýž|bavln|kávy|kávov|traktor|zavlažov/i],
  ['rise', /koloni|říše|říši|impéri|dominium|protektor|zámoř|mandát|držav|císařs/i],
  ['diplomacie', /spojen[eciý]|smlouv|(^|\s)pakt|dohod|přátel|velvysl|diplomat|(^|\s)blok|alian|konferenc|sbližov|soused|ochránc|záruk/i],
  ['zbroj', /zbroj|arzenál|munic|zbraň|zbraní|zbraně|(^|\s)děl[aoů]|dělost|pušk|kulomet/i],
  ['prumysl', /průmysl|továr|(^|\s)hut[ěí]|hutn|ocel|strojír|elektrár|kombinát|výrob|dílen|dílny/i],
  ['hosp', /obchod|hospodář|finan|(^|\s)bank|měn[auy]|měnov|rozpoč|(^|\s)daň|daní|daně|(^|\s)trh|trhu|export|vývoz|(^|\s)cl[ao]|investic|úvěr|půjčk|burz/i],
  ['armada', /armád|vojsk|(^|\s)pluk|divizi|divize|pěchot|branc|branná|branné|záloh|výcvik|důstoj|generál|gard[ayě]|legi|vojá|vojen/i],
  ['politika', /stran[ayě]|stranic|vlád|ústav[ayě]|ústavn|zákon|volb|propagand|(^|\s)tisk|policie|režim|jednot|národn|královs|trůn|parlament|reform|sněm/i],
];
const ORDER = [...WORDS.map((w) => w[0]), 'narod'];
const TECH_THEME = { pesi: 'armada', zbran: 'zbroj', tanky: 'tanky', podpora: 'armada', letectvo: 'letectvo', prumysl: 'prumysl', namor: 'namor', elektro: 'veda' };
const BLD_THEME = { afb: 'letectvo', radar: 'letectvo', dok: 'namor', nb: 'namor', aa: 'obrana' };
const MOD_THEME = { research: 'veda', extract: 'suroviny', prod: 'zbroj', cons: 'hosp', build: 'hosp', imp: 'hosp', stab: 'politika', man: 'armada', mob: 'armada', ws: 'armada' };

function fxScore(f, sc, w) {
  const add = (t, v) => { if (t) sc[t] = (sc[t] || 0) + v * w; };
  for (const e of f.fx || []) {
    if (e.t === 'factory') { if (e.k === 'mil') add('zbroj', 2); else { add('prumysl', 1); add('hosp', 1); } }
    else if (e.t === 'infra') add('doprava', 2);
    else if (e.t === 'boost' || e.t === 'tech') {
      const id = e.id || '';
      add(/^(vyz|lab|jadro)/.test(id) ? 'veda' : /^(tez|ind_rafin|synt)/.test(id) ? 'suroviny' : /^(inf_zak|inf_pzbr)$/.test(id) ? 'obrana' : TECH_THEME[(TECHS[id] || {}).cat], 2);
    } else if (e.t === 'boostslot') add('veda', 2);
    else if (e.t === 'xp') add(e.b === 'air' ? 'letectvo' : e.b === 'sea' ? 'namor' : 'armada', 2);
    else if (e.t === 'man' || e.t === 'ws') add('armada', 1);
    else if (e.t === 'stock') add(/tank/.test(e.eq) ? 'tanky' : 'zbroj', 1);
    else if (e.t === 'rel') add('diplomacie', 2);
    else if (e.t === 'stab' || e.t === 'pp') add('politika', 1);
    else if (e.t === 'party' || e.t === 'gov' || e.t === 'law' || e.t === 'adv') add('politika', 2);
    else if (e.t === 'bld') add(BLD_THEME[e.k], 2);
  }
  for (const k in f.mod || {}) add(MOD_THEME[k], 1);
}

/** Téma pokračování pod národním listem: název (5 bodů) a účinky listu, slábnoucí váhou i názvy a účinky předků. */
export function themeOfLeaf(f, byId) {
  const sc = {};
  let cur = f, wt = 1;
  for (let i = 0; i < 4 && cur; i++) {
    const w = WORDS.find(([, re]) => re.test(cur.n));
    if (w) sc[w[0]] = (sc[w[0]] || 0) + 5 * wt;
    fxScore(cur, sc, wt);
    cur = byId.get((cur.req || [])[0] || (cur.any || [])[0]);
    wt /= 2;
  }
  let best = 'narod', bv = 0;
  for (const t of ORDER) if ((sc[t] || 0) > bv) { best = t; bv = sc[t]; }
  return best;
}

/** Ideologie alternativní cesty (podle kořene cesty `…_alt_x`: první účinek strany nebo vlády). */
function altFamily(id, byId) {
  const m = id.match(/^(.*_alt_([a-z]+))/);
  if (!m) return 'neutrality';
  const root = byId.get(m[1]);
  const e = root && (root.fx || []).find((x) => x.t === 'party' || x.t === 'gov');
  return (e && (e.i || e.id)) || ALT_FAMILY[m[2]] || 'neutrality';
}

/** Úroveň každého cíle: nejdelší řetěz předpokladů (`req` i `any`) od kořene. */
export function focusLevels(tree) {
  const byId = new Map(tree.map((f) => [f.id, f]));
  const lvl = new Map();
  const L = (id) => {
    if (lvl.has(id)) return lvl.get(id);
    lvl.set(id, 0);
    const f = byId.get(id);
    const ps = f ? [...(f.req || []), ...(f.any || [])].filter((p) => byId.has(p)) : [];
    const v = ps.length ? 1 + Math.max(...ps.map(L)) : 0;
    lvl.set(id, v);
    return v;
  };
  for (const f of tree) L(f.id);
  return lvl;
}

export function deepenAll(tree, tag) {
  const pre = tag === 'DEFAULT' ? 'def' : tag.toLowerCase();
  const byId = new Map(tree.map((f) => [f.id, f]));
  const parents = new Set();
  for (const f of tree) for (const r of [...(f.req || []), ...(f.any || [])]) parents.add(r);
  const lvl = focusLevels(tree);
  const ideo = (COUNTRIES[tag] && COUNTRIES[tag].ideology) || 'neutrality';
  const region = regionOf(tag);
  const near = [...(NEAR[tag] || MAJOR_NEAR[tag] || []), 'ENG', 'FRA', 'USA'].filter((t) => t !== tag);
  const used = new Set(tree.map((f) => f.n));
  const fresh = (r) => !used.has(r[0]);
  const fill = (theme, n, skip) => {   // n řádků z tematického žebříku a příbuzných žebříků
    const out = [];
    for (const t of [theme, ...(THEME_NEXT[theme] || []), 'narod', ...ORDER]) {
      for (const r of THEMES[t] || []) {
        if (out.length >= n) return out;
        if (fresh(r) && !skip.includes(r) && !out.includes(r)) out.push(r);
      }
    }
    return out;
  };
  const relFx = (e) => {
    if (e.t !== 'rel' || e.tag[0] !== '$') return e;
    const t = near[Number(e.tag.slice(2)) - 1] || near[0];
    return { ...e, tag: t, nm: NAMES[t] || t };
  };
  let ai = Math.max(...tree.map((f) => f.ai)) + 1;
  const y0 = Math.max(...tree.map((f) => f.y)) + 1;   // každý řetěz má vlastní sloupec pod stromem (polohy v datech zůstanou jedinečné)
  const add = [];
  let col = 0;
  for (const f of tree) {
    if (parents.has(f.id)) continue;
    const need = MIN_LEVEL - lvl.get(f.id);
    if (need <= 0) continue;
    const key = f.id.startsWith(`${pre}_`) ? f.id.slice(pre.length + 1) : f.id;
    let src = null;
    const k = key.match(/^(.*)_k\d+$/);
    if (k) {
      const opt = byId.get(`${pre}_${k[1]}`);
      if (opt && opt.path === 'hist') src = HIST_DEEP2[ideo] || HIST_DEEP2.neutrality;
      else if (f.gen) src = GENERIC_DEEP2[k[1]];
    } else if (/(^|_)w_/.test(key)) { const wk = key.replace(/\d+$/, ''); src = W_DEEP[`${wk}:${tag}`] || W_DEEP[wk]; }
    else if (/(^|_)alt_/.test(key)) src = (ALT_DEEP2[altFamily(f.id, byId)] || ALT_DEEP2.neutrality)[/_p3d\d+$/.test(key) ? 'deep' : 'path'];
    else if (f.gen) src = GEN_LEAF_DEEP[`${key}:${region}`] || GEN_LEAF_DEEP[key];
    const theme = themeOfLeaf(f, byId);
    let rows;
    if (src) {
      const avail = src.filter(fresh);
      if (avail.length >= need) rows = [...avail.slice(0, need - 1), avail[avail.length - 1]];
      else rows = [...avail.slice(0, -1), ...fill(theme, need - avail.length, avail), ...avail.slice(-1)];
    } else rows = fill(theme, need, []);
    let prev = f.id;
    rows.forEach(([n, days, fx, extra = {}], i) => {
      const id = `${f.id}_d${i + 1}`;
      used.add(n);
      add.push(F(id, n, col, y0 + i, days, [prev], fx.map(relFx), { ai: ai + i / 100, ...extra, ...(f.gen ? { gen: 1 } : {}) }));
      prev = id;
    });
    ai += 1;
    col += 1;
  }
  return add.length ? [...tree, ...add] : tree;
}
