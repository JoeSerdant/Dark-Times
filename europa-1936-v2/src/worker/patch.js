// O3: rozdíl dvou stavů hry a jeho použití – most mezi vláknem enginu (Web Worker) a hlavním vláknem.
// Stav je neměnný se sdílenou strukturou: co má stejnou identitu, je beze změny a přeskočí se. Rozdíl je seznam operací
// [druh, cesta, hodnota]: 0 = nastavit, 1 = smazat klíč, 2 = zkrátit pole. Použití kopíruje kontejnery jen podél cest změn,
// takže nezměněné části si identitu nechají (paměti selektorů a mapy fungují jako dřív) a změněné dostanou novou (jako při
// běžné neměnné úpravě). Pořadí klíčů objektů zůstane na obou stranách stejné (kvůli shodným výsledkům příkazů).

export const SET = 0, DEL = 1, LEN = 2;

const INT_KEY = /^(0|[1-9]\d*)$/;
const isIntKey = (k) => INT_KEY.test(k) && +k < 4294967295;

/** Prostý objekt (ne pole, typované pole, Map, …) – jen takové se porovnávají po klíčích. */
function plain(x) {
  if (x === null || typeof x !== 'object' || Array.isArray(x)) return false;
  const p = Object.getPrototypeOf(x);
  return p === Object.prototype || p === null;
}

/**
 * Pořadí klíčů, které vznikne na druhé straně z `a` smazáním klíčů, které v `b` nejsou, a přidáním nových klíčů v pořadí `b`
 * (celočíselné klíče řadí JavaScript vždy vzestupně na začátek). Shoduje-li se s pořadím v `b`, stačí rozdíl po klíčích.
 */
function sameOrderAfterPatch(ka, kb, inB, inA) {
  const ints = [], strs = [];
  for (const k of ka) if (inB.has(k)) (isIntKey(k) ? ints : strs).push(k);
  for (const k of kb) if (!inA.has(k)) (isIntKey(k) ? ints : strs).push(k);
  if (ints.length + strs.length !== kb.length) return false;
  ints.sort((x, y) => x - y);
  let i = 0;
  for (const k of ints) if (kb[i++] !== k) return false;
  for (const k of strs) if (kb[i++] !== k) return false;
  return true;
}

/**
 * Operace, které z `a` udělají `b` (hodnotově i v pořadí klíčů). Vrací null, když by jich bylo víc než `limit`
 * (pak je levnější poslat celý stav).
 */
export function diffState(a, b, limit = Infinity) {
  const out = [], path = [];
  const set = (v) => { out.push([SET, path.slice(), v]); return out.length <= limit; };
  const walk = (x, y) => {
    if (Object.is(x, y)) return true;
    if (x === null || y === null || typeof x !== 'object' || typeof y !== 'object') return set(y);
    if (Array.isArray(x) && Array.isArray(y)) {
      const n = Math.min(x.length, y.length);
      for (let i = 0; i < n; i++) {
        if (x[i] === y[i]) continue;
        path.push(i);
        const ok = walk(x[i], y[i]);
        path.pop();
        if (!ok) return false;
      }
      if (y.length < x.length) { out.push([LEN, path.slice(), y.length]); if (out.length > limit) return false; }
      for (let i = n; i < y.length; i++) {
        path.push(i);
        const ok = set(y[i]);
        path.pop();
        if (!ok) return false;
      }
      return true;
    }
    if (ArrayBuffer.isView(x) && ArrayBuffer.isView(y) && x.constructor === y.constructor && x.length === y.length) {
      for (let i = 0; i < y.length; i++) {
        if (Object.is(x[i], y[i])) continue;
        path.push(i);
        const ok = set(y[i]);
        path.pop();
        if (!ok) return false;
      }
      return true;
    }
    if (!plain(x) || !plain(y)) return set(y);
    const ka = Object.keys(x), kb = Object.keys(y);
    let sameKeys = ka.length === kb.length;
    if (sameKeys) for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) { sameKeys = false; break; }
    if (!sameKeys) {
      const inA = new Set(ka), inB = new Set(kb);
      if (!sameOrderAfterPatch(ka, kb, inB, inA)) return set(y);   // jiné pořadí klíčů – celý objekt
      for (const k of ka) if (!inB.has(k)) { out.push([DEL, [...path, k]]); if (out.length > limit) return false; }
      for (const k of kb) {
        path.push(k);
        const ok = inA.has(k) ? walk(x[k], y[k]) : set(y[k]);
        path.pop();
        if (!ok) return false;
      }
      return true;
    }
    for (const k of kb) {
      if (x[k] === y[k]) continue;
      path.push(k);
      const ok = walk(x[k], y[k]);
      path.pop();
      if (!ok) return false;
    }
    return true;
  };
  return walk(a, b) ? out : null;
}

const copyOf = (x) => (Array.isArray(x) ? x.slice() : ArrayBuffer.isView(x) ? x.slice() : { ...x });

/** Použije operace z `diffState` na `base`; vrací nový stav (`base` zůstane beze změny). Bez operací vrací `base`. */
export function applyPatch(base, ops) {
  if (!ops.length) return base;
  const fresh = new Set();   // kontejnery zkopírované v tomto použití (smí se měnit)
  const own = (x) => { const c = copyOf(x); fresh.add(c); return c; };
  let root = base;
  for (const [kind, path, v] of ops) {
    if (!path.length && kind === SET) { root = v; fresh.clear(); continue; }   // změnil se celý stav
    if (!fresh.has(root)) root = own(root);
    let node = root;
    const n = kind === LEN ? path.length : path.length - 1;   // zkrácení pole: cesta vede k poli samotnému
    for (let i = 0; i < n; i++) {
      const k = path[i];
      let child = node[k];
      if (!fresh.has(child)) { child = own(child); node[k] = child; }
      node = child;
    }
    const last = path[path.length - 1];
    if (kind === SET) node[last] = v;
    else if (kind === DEL) delete node[last];
    else node.length = v;   // `node` je tu samotné pole
  }
  return root;
}
