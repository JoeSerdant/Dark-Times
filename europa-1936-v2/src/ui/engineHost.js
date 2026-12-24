// O3: hlavní strana vlákna enginu. Herní čas počítá Web Worker (`src/worker/`), hlavní vlákno jen přebírá rozdíly stavu a kreslí.
// Každá změna stavu v hlavním vlákně (příkaz hráče, pauza, rychlost, načtení hry) se pošle vláknu jako rozdíl a začne novou epochu –
// stavy, které vlákno mezitím spočítalo ze starého stavu, se zahodí. Když vlákno nejde spustit (soubor otevřený z disku, starý
// prohlížeč, `?worker=0`) nebo selže při startu, hra běží jako dřív ve smyčce hlavního vlákna (`onFail`).
import { diffState, applyPatch } from '../worker/patch.js';

export const FULL_LIMIT = 40000;    // víc operací → poslat celý stav
export const READY_MS = 20000;      // vlákno, které se do té doby neohlásí, se vzdá (náhradní smyčka)

/** Smí se vlákno enginu použít v tomto prostředí? */
export function workerAllowed(win = typeof window !== 'undefined' ? window : null) {
  if (!win || typeof win.Worker !== 'function') return false;
  if (win.location && win.location.protocol === 'file:') return false;   // z disku prohlížeč moduly ve vlákně nepustí
  const q = new URLSearchParams((win.location && win.location.search) || '');
  return q.get('worker') !== '0';
}

/**
 * Spojení se vláknem. `makeWorker()` vrací objekt s `postMessage`, `onmessage`, `onerror`, `terminate` (Worker nebo náhrada v testech).
 * `onState(prev, cur)` po převzetí stavu z vlákna, `onCrash(err)` při chybě v kroku hry, `onFail(why)` když vlákno nejde použít.
 * `afterFrame(fn)` – potvrzení převzetí až po snímku (výchozí requestAnimationFrame); `stats.push(ms, operací)` – měření převzetí (ladění).
 */
const raf = (fn) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(() => fn()) : setTimeout(fn, 0));

export function createHost({
  store, makeWorker, world, onState = () => {}, onCrash = () => {}, onFail = () => {},
  setTimer = setTimeout, clearTimer = clearTimeout, afterFrame = raf, now = () => (typeof performance !== 'undefined' ? performance.now() : 0), stats = null,
}) {
  let worker = null, ready = false, failed = false, readyTimer = 0;
  let epoch = 0, seq = 0, base = null, off = null, running = false;

  const send = (m) => { if (worker && !failed) worker.postMessage(m); };

  function fail(why) {
    if (failed) return;
    failed = true;
    if (readyTimer) { clearTimer(readyTimer); readyTimer = 0; }
    if (off) { off(); off = null; }
    try { if (worker) worker.terminate(); } catch { /* už neběží */ }
    worker = null;
    if (running) { running = false; onFail(why); }
  }

  function reset() {
    epoch++; seq = 0;
    base = store.getState();
    send({ type: 'reset', epoch, state: base });
  }

  /** Změna stavu v hlavním vlákně (ne převzetí z vlákna): nová epocha a rozdíl od posledního společného stavu. */
  function local() {
    const s = store.getState();
    if (s === base || !running) return;   // převzatý stav z vlákna (base) se zpět neposílá
    const ops = base ? diffState(base, s, FULL_LIMIT) : null;
    if (!ops) { reset(); return; }
    const from = { baseEpoch: epoch, baseSeq: seq };
    epoch++; seq = 0; base = s;
    send({ type: 'sync', epoch, ...from, ops });
  }

  function receive(msg) {
    if (!msg || failed) return;
    if (msg.type === 'ready') { ready = true; if (readyTimer) { clearTimer(readyTimer); readyTimer = 0; } return; }
    if (msg.type === 'fail') { fail(msg.msg || 'vlákno se nespustilo'); return; }
    if (msg.type === 'resync') { if (msg.epoch === epoch) reset(); return; }
    if (msg.type === 'error') {
      const err = new Error(msg.msg);
      if (msg.stack) err.stack = msg.stack;
      onCrash(err);
      return;
    }
    if (msg.type !== 'state' || msg.epoch !== epoch || !running) return;   // starý stav (hráč mezitím něco změnil) se zahodí
    if (msg.seq !== seq + 1) { reset(); return; }                            // vynechaný stav – začít znovu celým stavem
    const prev = base;
    const t0 = now();
    const next = msg.full || applyPatch(prev, msg.ops);
    seq = msg.seq; base = next;
    const e = epoch, q = seq;
    // Odběratel, který při převzetí stav hned změní (např. pauza při zprávě), vyvolá `local` → nová epocha a rozdíl pro vlákno.
    store.setState(next);
    if (stats) { stats.push(now() - t0, msg.ops ? msg.ops.length : -1); }
    if (epoch === e) afterFrame(() => send({ type: 'ack', epoch: e, seq: q }));   // další stav až po vykreslení snímku (hlavní vlákno se nezahltí)
    onState(prev, next);
  }

  return {
    /** Spustí běh času ve vlákně pro aktuální stav hry; vrací false, když vlákno nejde použít. */
    start() {
      if (failed) return false;
      if (!worker) {
        try { worker = makeWorker(); } catch (err) { failed = true; return false; }
        worker.onmessage = (e) => receive(e.data);
        worker.onerror = (e) => { if (e && e.preventDefault) e.preventDefault(); fail((e && e.message) || 'chyba vlákna'); };
        worker.onmessageerror = () => fail('zprávu vlákna nejde přečíst');
        send({ type: 'init', world });
        readyTimer = setTimer(() => { readyTimer = 0; if (!ready) fail('vlákno se neohlásilo'); }, READY_MS);
      }
      running = true;
      reset();
      off = store.subscribe(local);
      return true;
    },
    /** Zastaví běh času (odchod z hry); vlákno zůstane připravené pro další hru. */
    stop() {
      running = false;
      if (off) { off(); off = null; }
      send({ type: 'stop' });
    },
    /** Skrytá karta: čas ve vlákně stojí (jako dřív, kdy prohlížeč nevolal snímky). */
    hold(on) { send({ type: 'hold', on: !!on }); },
    get ready() { return ready; },
    get failed() { return failed; },
    get epoch() { return epoch; },
  };
}
