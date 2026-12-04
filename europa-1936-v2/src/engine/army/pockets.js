// P24: obklíčení (kotle). Divize je v obklíčení, když se z její provincie nedá po souši přes vlastní a přátelské území dojít
// k žádnému zdroji: k vlastnímu hlavnímu městu (bez něj k vlastním uzlům na vlastním území), k hlavnímu městu přítele
// nebo k přístavu, kam vlastní flotila dopraví zásoby (`seaPorts`). Počítá se jednou denně a jen pro země ve válce.
// Obklíčená divize slábne v útoku i obraně, pomaleji obnovuje organizaci, nedoplňuje se a po čase se vzdá,
// stojí-li u ní nepřítel – ten ukořistí část její výzbroje.
import { getWorld } from '../world.js';
import { C } from './constants.js';
import { geo, adjacency } from './geo.js';
import { editDiv, removeDiv, editStock, addCas, atMap } from './ctx.js';
import { statsOf } from './unit.js';
import { atWar, hasWar } from './war.js';
import { friendsOf } from '../dip/accessCore.js';
import { seaPorts } from '../nav/core.js';

/**
 * Provincie spojené se zdrojem zásob země `o` (1 = volná, 0 = kotel nebo cizí území).
 * `friends` = přátelé (blok, pán, loutky, dohody o přístupu), jejichž území se dá projít.
 */
export function freeMap(state, ctrl, o, friends = [], ports = null) {
  const w = getWorld(), g = geo(w), adj = adjacency(w), L = w.L;
  const fset = new Set(friends);
  const mine = (c) => c === o || fset.has(c);
  const seen = new Uint8Array(L + 1), q = [];
  const add = (p) => { if (p > 0 && p <= L && !seen[p] && mine(ctrl[p])) { seen[p] = 1; q.push(p); } };
  const cap = w.owners[o].cap;
  if (cap && ctrl[cap] === o) add(cap);
  else for (let p = 1; p <= L; p++) if (g.hub[p] && ctrl[p] === o && state.stateOwner[w.provState[p]] === o) add(p);   // hlavní město padlo: vlastní uzly
  for (const c of fset) { const cc = w.owners[c].cap; if (cc && ctrl[cc] === c) add(cc); }
  for (const p of ports || []) add(p);
  for (let i = 0; i < q.length; i++) {
    for (const e of adj[q[i]]) if (e.kind !== 2) add(e.to);
  }
  return seen;
}

/** Je provincie `p` pro zemi `o` v kotli? (selektor pro rozhraní a AI; počítá se znovu, divize nese `enc` jen po denním kroku) */
export function inPocket(state, o, p) {
  const fr = state.dip ? friendsOf(state.dip, o) : [];
  const c = state.ctrl[p];
  if (c !== o && !fr.includes(c)) return false;
  return !freeMap(state, state.ctrl, o, fr, seaPorts(state, o))[p];
}

/** Kdo zajme vzdanou divizi: nepřítel s nejvíc divizemi v sousedních provinciích (0 = nikdo u kotle nestojí). */
function captorOf(ctx, d) {
  const at = atMap(ctx), cnt = new Map();
  for (const e of adjacency(getWorld())[d.p]) {
    if (e.kind === 2) continue;
    for (const id of at.get(e.to) || []) {
      const x = ctx.divs[id];
      if (x && atWar(ctx.mil, d.o, x.o)) cnt.set(x.o, (cnt.get(x.o) || 0) + 1);
    }
  }
  let best = 0, bn = 0;
  for (const [o, n] of cnt) if (n > bn || (n === bn && o < best)) { best = o; bn = n; }
  return best;
}

/** Vzdá se divize, která je v kotli `days` dní? */
export function surrenders(d, st, days) {
  if (days >= C.ENC_MAX_DAYS) return true;
  if (days < C.ENC_SURR_DAYS) return false;
  return d.org < st.org * C.ENC_SURR_ORG || d.hp < st.hp * C.ENC_SURR_HP;
}

/** Denní krok: počet dní v obklíčení (`d.enc`), kapitulace kotlů a kořist. */
export function dailyEncircle(ctx) {
  const state = ctx.state, free = new Map(), friends = new Map();
  const frOf = (o) => { let f = friends.get(o); if (!f) { f = state.dip ? friendsOf(state.dip, o) : []; friends.set(o, f); } return f; };
  const gone = new Map();   // "poražený:přemožitel" → počet vzdaných divizí
  for (let id = 1; id < ctx.divs.length; id++) {
    const d = ctx.divs[id];
    if (!d) continue;
    const o = d.o;
    let enc = false;
    if (hasWar(ctx.mil, o)) {
      const c = ctx.ctrl[d.p];
      if (c === o || frOf(o).includes(c)) {
        let m = free.get(o);
        if (!m) { m = freeMap(state, ctx.ctrl, o, frOf(o), seaPorts(state, o)); free.set(o, m); }
        enc = !m[d.p];
      }
    }
    if (!enc) { if (d.enc) delete editDiv(ctx, id).enc; continue; }
    const days = (d.enc || 0) + 1;
    const st = statsOf(ctx.mil, d);
    if (surrenders(d, st, days)) {
      const by = captorOf(ctx, d);
      if (by) {
        const left = st.hp ? Math.max(0, d.hp) / st.hp : 0;
        addCas(ctx, o, st.men * left);
        const s = editStock(ctx, by);
        for (const e in st.need) { const k = st.need[e] * left * C.ENC_LOOT; if (k > 0) s[e] = (s[e] || 0) + k; }
        removeDiv(ctx, id);
        const k = `${o}:${by}`;
        gone.set(k, (gone.get(k) || 0) + 1);
        continue;
      }
    }
    editDiv(ctx, id).enc = days;
  }
  for (const [k, n] of gone) { const [o, by] = k.split(':').map(Number); ctx.logs.push({ k: 'pocket', o, a: by, y: n }); }
}
