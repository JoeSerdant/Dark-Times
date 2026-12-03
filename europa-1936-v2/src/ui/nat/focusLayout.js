// Rozložení stromu národních cílů jako v HOI4 (UI1): rodič vždy uprostřed nad svými potomky, větve ve svislých sloupcích,
// podstromy se k sobě přisunou, kam až to jde (obrysové skládání po řádcích). Čisté funkce bez Reactu – testuje `test/focus-layout.test.js`.
// Řádek cíle = nejdelší řetěz předpokladů nad ním, sloupec dopočítá rozložení; data stromů (`x`, `y`) slouží jen k pořadí sourozenců.
// P20: větve spojené předpoklady nebo vylučujícími se cíli drží pohromadě (skupiny), skupiny se řadí do oddílů – nejdřív vlastní
// cíle země, pak obecné větve (`gen`) podle druhu – a zalamují do pásů pod sebe, aby měl celý strom rozumný poměr stran.
import { TECHS } from '../../data/research/techs.js';
import { SPIRITS } from '../../data/nat/spirits.js';

const GAP = 1;          // mezera mezi sousedními cíli v jednom řádku (sloupce)
const TREE_GAP = 2;     // mezera mezi samostatnými stromy (kořeny) a skupinami
const BAND_GAP = 0.7;   // P20: svislá mezera mezi pásy (v řádcích)
const LABEL = 0.36;     // P20: místo pro nadpis oddílu nad pásem (v řádcích)
const CELL = 136 / 124; // poměr šířky sloupce a výšky řádku na obrazovce (CW / RH v NatPanel)
const ASPECT = 2.2;     // P20: cílový poměr šířky a výšky celého stromu (zhruba panel na obrazovce)

/** P20: nadpis oddílu stromu – vlastní cíle země, pak druhy obecných větví. */
export const SECTION_NAMES = { nat: 'Národní cesta', industry: 'Průmysl', research: 'Výzkum', army: 'Armáda', air: 'Letectvo', navy: 'Námořnictvo', politics: 'Politika', dip: 'Diplomacie' };
const SECTION_ORDER = Object.keys(SECTION_NAMES);
/** Šířka nadpisu oddílu ve sloupcích při největším písmu (oddálený strom: 40 px, verzálky s prostrkáním) – aby se nadpisy nepřekrývaly. */
export const labelCols = (sec) => Math.ceil((SECTION_NAMES[sec].length * 0.8 * 40 + 24) / 136);

/**
 * Poloha každého cíle: `pos` Map(id → { col, row }), rozměr { cols, rows }, `main` Map(id → primární rodič) a `secs` – nadpisy oddílů
 * [{ col, row, sec, n }]. Sloupce jsou celá čísla nebo poloviny (rodič mezi dvěma potomky), řádky mohou být necelé (pásy pod sebou).
 * Primární rodič cíle je jeho nejhlubší předpoklad – pod ním se cíl kreslí; další předpoklady jsou jen spojnice.
 */
export function focusLayout(tree) {
  const byId = new Map(tree.map((f, i) => [f.id, { f, i }]));
  const parentsOf = (f) => [...(f.req || []), ...(f.any || [])].filter((r) => byId.has(r) && r !== f.id);
  const rowOf = new Map();
  const row = (id, seen = new Set()) => {
    if (rowOf.has(id)) return rowOf.get(id);
    if (seen.has(id)) return 0;   // cyklus v datech: nerozbít se
    seen.add(id);
    const ps = parentsOf(byId.get(id).f);
    const r = ps.length ? Math.max(...ps.map((p) => row(p, seen))) + 1 : 0;
    rowOf.set(id, r);
    return r;
  };
  for (const f of tree) row(f.id);
  // děti podle primárního rodiče (nejhlubší předpoklad, při shodě první v seznamu)
  const kids = new Map(), roots = [], main = new Map();   // main: cíl → primární rodič
  for (const f of tree) {
    const ps = parentsOf(f);
    if (!ps.length) { roots.push(f.id); continue; }
    let best = ps[0];
    for (const p of ps) if (rowOf.get(p) > rowOf.get(best)) best = p;
    main.set(f.id, best);
    if (!kids.has(best)) kids.set(best, []);
    kids.get(best).push(f.id);
  }
  // pořadí sourozenců: podle původní polohy v datech (x, pak y), aby navazující a vylučující se cíle zůstaly vedle sebe
  const order = (a, b) => { const A = byId.get(a), B = byId.get(b); return (A.f.x ?? 0) - (B.f.x ?? 0) || (A.f.y ?? 0) - (B.f.y ?? 0) || A.i - B.i; };
  for (const arr of kids.values()) arr.sort(order);
  roots.sort(order);

  // obrys podstromu: Map(řádek → [min, max]) vůči sloupci kořene podstromu
  const rel = new Map();   // id → posun vůči rodiči
  const shapeOf = (id) => {
    const r = rowOf.get(id), ch = kids.get(id) || [];
    const shape = new Map([[r, [0, 0]]]);
    if (!ch.length) return shape;
    const subs = ch.map((c) => ({ c, s: shapeOf(c) }));
    const pos = packRow(subs.map((x) => x.s), GAP);
    const mid = (pos[0] + pos[pos.length - 1]) / 2;
    subs.forEach(({ c, s }, k) => {
      const dx = pos[k] - mid;
      rel.set(c, dx);
      for (const [rr, [a, b]] of s) {
        const cur = shape.get(rr);
        shape.set(rr, cur ? [Math.min(cur[0], a + dx), Math.max(cur[1], b + dx)] : [a + dx, b + dx]);
      }
    });
    return shape;
  };

  // P20: skupiny = souvislé komponenty přes předpoklady i vylučující se cíle
  const par = new Map(tree.map((f) => [f.id, f.id]));
  const find = (x) => { while (par.get(x) !== x) { par.set(x, par.get(par.get(x))); x = par.get(x); } return x; };
  const join = (a, b) => { if (!byId.has(a) || !byId.has(b)) return; const ra = find(a), rb = find(b); if (ra !== rb) par.set(ra, rb); };
  for (const f of tree) for (const r of [...(f.req || []), ...(f.any || []), ...(f.excl || [])]) join(f.id, r);
  // kořen, pod kterým se cíl kreslí, a síla vazeb mezi kořeny (vedlejší předpoklady, vylučující se cíle)
  const rootMemo = new Map();
  const rootOf = (id) => { if (!rootMemo.has(id)) rootMemo.set(id, main.has(id) ? rootOf(main.get(id)) : id); return rootMemo.get(id); };
  const link = new Map();
  const bump = (a, b) => { if (a === b) return; const k = a < b ? `${a}|${b}` : `${b}|${a}`; link.set(k, (link.get(k) || 0) + 1); };
  const wOf = (a, b) => link.get(a < b ? `${a}|${b}` : `${b}|${a}`) || 0;
  for (const f of tree) {
    for (const r of parentsOf(f)) if (r !== main.get(f.id)) bump(rootOf(f.id), rootOf(r));
    for (const e of f.excl || []) if (byId.has(e)) bump(rootOf(f.id), rootOf(e));
  }
  // kořeny skupiny: řetěz od prvního podle dat, vždy dál k nejsilněji spojenému (krátké spojnice, vylučující se cesty vedle sebe)
  const chain = (rs) => {
    const left = new Set(rs), out = [];
    let cur = rs[0];
    while (cur !== undefined) {
      left.delete(cur); out.push(cur);
      let best, bw = 0;
      for (const c of rs) if (left.has(c) && wOf(cur, c) > bw) { bw = wOf(cur, c); best = c; }
      if (best === undefined) for (const c of rs) if (left.has(c)) { let v = 0; for (const p of out) v += wOf(p, c); if (v > bw) { bw = v; best = c; } }
      if (best === undefined) for (const c of rs) if (left.has(c)) { best = c; break; }
      cur = best;
    }
    return out;
  };
  const byComp = new Map();
  for (const r of roots) { const k = find(r); if (!byComp.has(k)) byComp.set(k, []); byComp.get(k).push(r); }
  const members = new Map();
  for (const f of tree) { const k = find(f.id); if (!members.has(k)) members.set(k, []); members.get(k).push(f); }
  const comps = [...byComp.entries()].map(([k, rs]) => {
    const ordered = chain(rs);
    const shapes = ordered.map((id) => shapeOf(id));
    const offs = packRow(shapes, TREE_GAP);
    let lo = Infinity;
    shapes.forEach((s, j) => { for (const [a] of s.values()) lo = Math.min(lo, a + offs[j]); });
    const shape = new Map();
    let depth = 0;
    shapes.forEach((s, j) => {
      for (const [r, [a, b]] of s) {
        const A = a + offs[j] - lo, B = b + offs[j] - lo, cur = shape.get(r);
        shape.set(r, cur ? [Math.min(cur[0], A), Math.max(cur[1], B)] : [A, B]);
        depth = Math.max(depth, r + 1);
      }
    });
    const fs = members.get(k);
    const sec = fs.some((f) => !f.gen) ? 'nat' : mainCat(fs);
    return { roots: ordered, offs: offs.map((x) => x - lo), shape, depth, sec, first: Math.min(...fs.map((f) => byId.get(f.id).i)) };
  });
  comps.sort((a, b) => SECTION_ORDER.indexOf(a.sec) - SECTION_ORDER.indexOf(b.sec) || a.first - b.first);

  // P20: zalomení skupin do pásů – šířka pásu podle cílového poměru stran celého stromu
  const bandsFor = (W) => {
    const bands = [];
    let cur = null;
    for (const c of comps) {
      let x = 0;
      if (cur) {
        x = -Infinity;
        for (const [r, [a]] of c.shape) if (cur.acc.has(r)) x = Math.max(x, cur.acc.get(r) - a + TREE_GAP);
        x = Math.max(x === -Infinity ? cur.lastX : x, cur.lastX + TREE_GAP);
        if (c.sec !== cur.sec) x = Math.max(x, cur.secX + labelCols(cur.sec));   // nový oddíl uprostřed pásu: nadpis předchozího se nesmí překrýt
        let right = cur.right;
        for (const [, [, b]] of c.shape) right = Math.max(right, x + b + 1);
        if (right > W) { cur = null; x = 0; }
      }
      if (!cur) { cur = { items: [], acc: new Map(), lastX: 0, right: 0, depth: 0, sec: c.sec, secX: 0 }; bands.push(cur); }
      if (c.sec !== cur.sec) { cur.sec = c.sec; cur.secX = x; }
      cur.items.push({ c, x });
      cur.lastX = x;
      cur.depth = Math.max(cur.depth, c.depth);
      for (const [r, [, b]] of c.shape) { cur.acc.set(r, Math.max(cur.acc.has(r) ? cur.acc.get(r) : -Infinity, x + b)); cur.right = Math.max(cur.right, x + b + 1); }
    }
    const width = Math.max(1, ...bands.map((b) => b.right));
    const height = bands.reduce((s, b) => s + b.depth + LABEL, 0) + Math.max(0, bands.length - 1) * BAND_GAP;
    return { bands, width, height };
  };
  let lay = null;
  if (comps.length) {
    const widths = comps.map((c) => Math.max(...[...c.shape.values()].map(([, b]) => b + 1)));
    const minW = Math.max(...widths), maxW = widths.reduce((s, w) => s + w + TREE_GAP, 0);
    let bestScore = Infinity;
    for (let W = minW; W <= maxW; W++) {
      const L = bandsFor(W);
      const score = Math.abs(Math.log((L.width * CELL) / Math.max(1, L.height) / ASPECT));
      if (score < bestScore - 1e-9) { bestScore = score; lay = L; }
      if (L.bands.length === 1) break;
    }
  }
  const out = new Map(), secs = [];
  const place = (id, col, r0) => {
    out.set(id, { col, row: r0 + rowOf.get(id) });
    for (const c of kids.get(id) || []) place(c, col + rel.get(c), r0);
  };
  let top = 0;
  for (const band of lay ? lay.bands : []) {
    const r0 = top + LABEL;
    let prev = null;
    for (const { c, x } of band.items) {
      if (c.sec !== prev) secs.push({ col: x, row: top, sec: c.sec, n: SECTION_NAMES[c.sec] });
      prev = c.sec;
      c.roots.forEach((id, j) => place(id, x + c.offs[j], r0));
    }
    top = r0 + band.depth + BAND_GAP;
  }
  let cols = 0, rows = 0;
  for (const p of out.values()) { cols = Math.max(cols, p.col + 1); rows = Math.max(rows, p.row + 1); }
  return { pos: out, cols, rows, main, secs };
}

/** P20: převládající druh cílů skupiny (při shodě dřívější druh v pořadí oddílů). */
function mainCat(fs) {
  const n = {};
  for (const f of fs) { const c = focusCat(f); n[c] = (n[c] || 0) + 1; }
  let best = 'politics', bn = 0;
  for (const c of SECTION_ORDER) if ((n[c] || 0) > bn) { bn = n[c]; best = c; }
  return best;
}

/** Posuny podstromů v řadě zleva doprava tak, aby se jejich obrysy v žádném řádku nepřekryly (mezera `gap`). */
function packRow(shapes, gap) {
  const pos = [];
  const acc = new Map();   // řádek → nejpravější obsazený sloupec
  shapes.forEach((s, k) => {
    let x = 0;
    if (k > 0) {
      x = -Infinity;
      for (const [r, [a]] of s) if (acc.has(r)) x = Math.max(x, acc.get(r) - a + gap);
      if (x === -Infinity) x = pos[k - 1];   // podstromy bez společného řádku – stačí nepřekročit předchozího
      x = Math.max(x, pos[k - 1] + gap);       // sourozenci jdou vždy zleva doprava
    }
    pos.push(x);
    for (const [r, [, b]] of s) acc.set(r, Math.max(acc.has(r) ? acc.get(r) : -Infinity, b + x));
  });
  return pos;
}

/**
 * P20: značky vylučujících se cílů. `pairs` = dvojice ve stejném řádku, mezi nimiž nic nestojí (kreslí se červená čára s „!“);
 * dvojice, mezi nimiž stojí jen cíle vylučující se s oběma, kryje řetěz čar; ostatní (daleko od sebe nebo v jiném řádku)
 * dostanou místo dlouhé čáry přes cizí větve značku „!“ přímo na ikoně (`badge`).
 */
export function exclusiveMarks(tree, pos) {
  const pairs = [], badge = new Set(), seen = new Set();
  const ex = new Map(tree.map((f) => [f.id, new Set(f.excl || [])]));
  const isEx = (a, b) => (ex.get(a) && ex.get(a).has(b)) || (ex.get(b) && ex.get(b).has(a));
  const byRow = new Map();
  for (const [id, p] of pos) { if (!byRow.has(p.row)) byRow.set(p.row, []); byRow.get(p.row).push({ id, col: p.col }); }
  for (const f of tree) for (const e of f.excl || []) {
    const k = f.id < e ? `${f.id}|${e}` : `${e}|${f.id}`;
    if (seen.has(k) || !pos.has(e) || !pos.has(f.id)) continue;
    seen.add(k);
    const a = pos.get(f.id), b = pos.get(e);
    if (a.row === b.row) {
      const lo = Math.min(a.col, b.col), hi = Math.max(a.col, b.col);
      const mid = byRow.get(a.row).filter((x) => x.col > lo && x.col < hi);
      if (!mid.length) { pairs.push(f.id < e ? [f.id, e] : [e, f.id]); continue; }
      if (mid.every((x) => isEx(x.id, f.id) && isEx(x.id, e))) continue;   // kryje řetěz čar přes ostatní vylučující se cíle
    }
    badge.add(f.id); badge.add(e);
  }
  return { pairs, badge };
}

/** Dvojice vzájemně se vylučujících cílů ve stejném řádku bez cílů mezi nimi (pro čáru se značkou „!“): [[idA, idB], …], každá jednou. */
export const exclusivePairs = (tree, pos) => exclusiveMarks(tree, pos).pairs;

const TECH_CAT = { letectvo: 'air', namor: 'navy', prumysl: 'industry', elektro: 'research' };
const MOD_CAT = { prod: 'industry', build: 'industry', extract: 'industry', cons: 'industry', imp: 'industry', research: 'research', man: 'army', mob: 'army', stab: 'politics', ws: 'politics' };

/** Druh cíle podle účinků (ikona a filtr): industry | research | army | air | navy | politics | dip. */
export function focusCat(f) {
  const score = { industry: 0, research: 0, army: 0, air: 0, navy: 0, politics: 0, dip: 0 };
  for (const e of f.fx || []) {
    switch (e.t) {
      case 'factory': case 'infra': case 'stock': score[e.t === 'factory' && e.k === 'dok' ? 'navy' : 'industry'] += 2; break;
      case 'bld': score[e.k === 'dok' || e.k === 'nb' ? 'navy' : e.k === 'afb' || e.k === 'radar' ? 'air' : 'industry'] += 2; break;
      case 'tech': case 'boost': score[TECH_CAT[TECHS[e.id]?.cat] || (TECHS[e.id] ? 'army' : 'research')] += 2; break;
      case 'boostslot': score.research += 2; break;
      case 'xp': score[e.b === 'air' ? 'air' : e.b === 'sea' ? 'navy' : 'army'] += 2; break;
      case 'man': score.army += 1; break;
      case 'spirit': score[SPIRITS[e.id]?.army ? 'army' : 'politics'] += 1; break;
      case 'rel': case 'ult': score.dip += 2; break;
      case 'pp': case 'stab': case 'ws': case 'party': case 'gov': case 'law': case 'adv': case 'mech': score.politics += 1; break;
      default: break;
    }
  }
  for (const k in f.mod || {}) if (MOD_CAT[k]) score[MOD_CAT[k]] += 1;
  let best = 'politics', n = 0;
  for (const k in score) if (score[k] > n) { n = score[k]; best = k; }
  return best;
}

export const FOCUS_CATS = [
  { id: 'industry', n: 'Průmysl', icon: 'industry' },
  { id: 'research', n: 'Výzkum', icon: 'research' },
  { id: 'army', n: 'Armáda', icon: 'army' },
  { id: 'air', n: 'Letectvo', icon: 'plane' },
  { id: 'navy', n: 'Námořnictvo', icon: 'ship' },
  { id: 'politics', n: 'Politika', icon: 'politics' },
  { id: 'dip', n: 'Diplomacie', icon: 'dip' },
];
export const FOCUS_CAT_ICON = Object.fromEntries(FOCUS_CATS.map((c) => [c.id, c.icon]));

/** Hledání v názvu cíle bez ohledu na diakritiku a velikost písmen. */
const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const focusMatches = (f, q) => !q || fold(f.n).includes(fold(q.trim()));
