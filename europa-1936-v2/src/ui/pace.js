// O2: tempo a rozlišení kreslení (jen rozhraní – engine i výsledky hry se nemění, mění se jen, jak často se kreslí a kolik času dostane engine ve snímku).
//  - Testovací mód pro automatické kontroly: adresa s `?test` (výchozí 10 snímků za sekundu a poloviční rozlišení mapy, bez zvuku);
//    `fps=N` (0 = bez omezení, jinak 5–120) a `res=0.25–1` (podíl rozlišení mapy). Před snímkem obrazovky se kvalita na chvíli zvedne
//    (`boostPace`, z konzole `__e1936.test.boost()` / `restore()`), aby byl snímek čitelný.
//  - Volba „Výkon“ v nabídce (slabší počítače): plný / úsporný / nejnižší – stejné omezení snímků a rozlišení mapy, pamatuje se v localStorage.
const KEY = 'e1936.perf';

export const PERF_OPTS = [['full', 'plný'], ['eco', 'úsporný'], ['low', 'nejnižší']];
export const PERF_PRESETS = { full: { fps: 0, res: 1 }, eco: { fps: 30, res: 0.75 }, low: { fps: 20, res: 0.5 } };
export const TEST_DEFAULT = { fps: 10, res: 0.5 };
const FULL = PERF_PRESETS.full;
const REF_FPS = 60;   // rozpočet enginu ve snímku (`FRAME_BUDGET_MS`) je stanovený pro 60 snímků za sekundu

const clampFps = (v) => (v > 0 ? Math.max(5, Math.min(120, Math.round(v))) : 0);
const clampRes = (v) => Math.max(0.25, Math.min(1, v));

/** Testovací mód z části adresy za `?`: { fps, res }, nebo null bez `test` (a pro `test=0`). */
export function parseTestMode(search) {
  const q = new URLSearchParams(search || '');
  if (!q.has('test') || q.get('test') === '0') return null;
  const num = (k, d) => { const v = Number(q.get(k)); return q.has(k) && q.get(k) !== '' && Number.isFinite(v) ? v : d; };
  return { fps: clampFps(num('fps', TEST_DEFAULT.fps)), res: clampRes(num('res', TEST_DEFAULT.res)) };
}

let test = typeof window !== 'undefined' && window.location ? parseTestMode(window.location.search) : null;
let pref = 'full';
try { const v = typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY); if (v && PERF_PRESETS[v]) pref = v; } catch { /* výchozí plný výkon */ }
let boost = 0;
const subs = new Set();
const notify = () => { for (const f of subs) f(pace()); };

/** Testovací mód ({ fps, res }) nebo null. */
export const testMode = () => test;
/** Nastaví testovací mód za běhu (konzole, automatické kontroly); null ho vypne. */
export function setTestMode(p) {
  test = p ? { fps: clampFps(Number(p.fps) || 0), res: clampRes(Number(p.res) || 1) } : null;
  notify();
}

/** Platné tempo kreslení: { fps (0 = bez omezení), res (podíl rozlišení mapy) }. Při dočasném zvýšení kvality vždy plné. */
export function pace() {
  if (boost > 0) return FULL;
  if (test) return test;
  return PERF_PRESETS[pref] || FULL;
}

export const perfPref = () => pref;
/** Volba hráče „Výkon“ (full / eco / low). */
export function setPerfPref(id) {
  if (!PERF_PRESETS[id]) return;
  pref = id;
  try { localStorage.setItem(KEY, id); } catch { /* bez úložiště se volba jen neuloží */ }
  notify();
}

/** Dočasně plná kvalita (snímek obrazovky): `boostPace(true)` … `boostPace(false)`; volání se počítají (vnořené zvýšení). */
export function boostPace(on) {
  boost = Math.max(0, boost + (on ? 1 : -1));
  notify();
}

/** Odběr změn tempa (vrací odhlášení). */
export function onPace(fn) { subs.add(fn); return () => subs.delete(fn); }

/**
 * Brána snímků: vrací funkci (čas snímku z requestAnimationFrame) → zda snímek zpracovat. Bez omezení projde každý snímek,
 * jinak nejvýš `fps` snímků za sekundu (tolerance 1 ms, aby se při 60 Hz nevynechával snímek kvůli zaokrouhlení).
 */
export function frameGate(fpsOf = () => pace().fps) {
  let last = -Infinity;
  return (t) => {
    const fps = fpsOf();
    if (!fps) { last = t; return true; }
    if (t - last < 1000 / fps - 1) return false;
    last = t;
    return true;
  };
}

/** Násobek rozpočtu enginu ve snímku: při omezení snímků dostane engine stejný podíl času jako při 60 snímcích za sekundu. */
export function budgetScale(fps = pace().fps) {
  return fps > 0 ? Math.max(1, REF_FPS / fps) : 1;
}

export const RESTORE_MS = 1500;   // testovací kvalita se vrací až po chvíli klidu – snímky krátce po sobě mapu nepřekreslují tam a zpět

/**
 * Ladicí rozhraní testovacího módu (`__e1936.test`). `whenDrawn()` = slib, který se splní, až je mapa dokreslená.
 * `boost()` zvedne kvalitu a počká na dokreslení (pak snímek obrazovky), `restore(ms)` ji vrátí po `ms` (výchozí `RESTORE_MS`, 0 = hned);
 * další `boost()` mezitím návrat zruší. `timer` = { set, clear } (kvůli testům).
 */
export function testApi(whenDrawn = () => Promise.resolve(), timer = { set: (f, ms) => setTimeout(f, ms), clear: (id) => clearTimeout(id) }) {
  let on = false, pending = null;
  const cancel = () => { if (pending !== null) { timer.clear(pending); pending = null; } };
  const drop = () => { pending = null; if (on) { on = false; boostPace(false); } };
  return {
    get active() { return !!test; },
    get boosted() { return on; },
    get pace() { return pace(); },
    set: setTestMode,
    async boost() {
      cancel();
      if (!on) { on = true; boostPace(true); }
      await whenDrawn();
      return pace();
    },
    restore(ms = RESTORE_MS) {
      cancel();
      if (!on) return pace();
      if (ms > 0) pending = timer.set(drop, ms); else drop();
      return pace();
    },
  };
}
