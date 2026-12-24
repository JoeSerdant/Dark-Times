// O3: běh herního času ve vlákně enginu (Web Worker). Čistá logika bez DOM – zprávy přicházejí přes `handle(msg)`, odcházejí přes `post`,
// čas a časovač dodá prostředí (ve vlákně `performance.now` a `setTimeout`, v testech umělé). Počítá stejně jako smyčka v hlavním vlákně
// (`createClock` + `hoursForElapsed`), jen bez rozpočtu snímku – má celé jádro procesoru.
//
// Protokol (hlavní vlákno = pravda o tom, co hráč vidí):
//  - hlavní → vlákno: `reset` (celý stav, nová epocha), `sync` (příkaz hráče: rozdíl od stavu `baseSeq` epochy `baseEpoch`, nová epocha),
//    `ack` (stav `seq` je převzatý – smí přijít další), `hold` (karta je skrytá – čas stojí), `stop`.
//  - vlákno → hlavní: `state` (rozdíl od předchozího odeslaného stavu, pořadové číslo `seq` v epoše), `error` (chyba v kroku hry),
//    `resync` (neznámý výchozí stav – pošli celý).
// Příkaz hráče zahodí, co vlákno spočítalo navíc (hráč to ještě neviděl): výsledek je stejný, jako by příkaz přišel v jednom vlákně.
import { hoursForElapsed, SPEEDS } from '../engine/index.js';
import { createClock, backlogMax } from '../ui/clock.js';
import { diffState, applyPatch } from './patch.js';

export const SLICE_MS = 24;       // jeden kus práce, pak se zpracují zprávy (pauza, příkazy)
export const POST_MS = 90;        // stav se hlavnímu vláknu posílá nejvýš ~11× za sekundu (mapa se při běhu času kreslí nejvýš 10×)
export const IDLE_MS = 16;        // když není co počítat, další pohled za tolik ms
export const MAX_IN_FLIGHT = 1;   // další stav až po převzetí předchozího a vykreslení snímku (hlavní vlákno nestíhá → posílá se méně často, rozdíl je větší)
export const HIST_MAX = 64;       // kolik odeslaných stavů si vlákno pamatuje (výchozí stavy příkazů)
export const FULL_LIMIT = 40000;  // víc operací → poslat celý stav

export function createRunner({ post, now, setTimer, clearTimer }) {
  const clock = createClock();
  let st = null, base = null, epoch = 0, seq = 0, hist = new Map();
  let inFlight = 0, lastPost = -Infinity, lastT = 0, carry = 0;
  let hold = false, halted = false, timer = 0;

  const kick = (ms = 0) => { if (!timer && st && !hold && !halted) timer = setTimer(tick, ms); };

  function adopt(state, e, keepCarry) {
    st = base = state; epoch = e; seq = 0;
    hist = new Map([[0, state]]);
    inFlight = 0; halted = false;
    clock.reset();
    if (!keepCarry) carry = 0;
    lastT = now();
  }

  function flush(force) {
    if (!st || st === base || inFlight >= MAX_IN_FLIGHT) return;
    const t = now();
    if (!force && t - lastPost < POST_MS) return;
    const ops = diffState(base, st, FULL_LIMIT);
    seq++;
    hist.set(seq, st);
    if (hist.size > HIST_MAX) hist.delete(hist.keys().next().value);
    post(ops ? { type: 'state', epoch, seq, ops } : { type: 'state', epoch, seq, full: st });
    base = st; inFlight++; lastPost = t;
  }

  function tick() {
    timer = 0;
    if (!st || hold || halted) return;
    const t = now();
    const dt = Math.min(250, Math.max(0, t - lastT));   // jako v hlavním vlákně: dlouhá prodleva čas nepřeskočí
    lastT = t;
    if (st.paused) { clock.reset(); carry = 0; flush(true); return; }   // pauza: dál se nepočítá, probudí až zpráva
    const { hours, carry: c } = hoursForElapsed(st, dt, carry);
    carry = c;
    if (hours > 0) clock.add(hours, backlogMax(SPEEDS[st.speed] || 0));
    if (clock.pending) {
      try {
        st = clock.run(st, now, t + SLICE_MS);
      } catch (err) {
        clock.reset(); carry = 0; halted = true;   // čas stojí, dokud hlavní vlákno nepošle nový stav
        post({ type: 'error', msg: String((err && err.message) || err), stack: (err && err.stack) || '' });
        return;
      }
    }
    flush(st.paused);
    kick(clock.pending ? 0 : IDLE_MS);
  }

  function handle(msg) {
    switch (msg.type) {
      case 'reset':
        adopt(msg.state, msg.epoch, false);
        break;
      case 'sync': {
        const from = msg.baseEpoch === epoch ? hist.get(msg.baseSeq) : undefined;
        if (!from) { halted = true; post({ type: 'resync', epoch: msg.epoch }); return; }
        adopt(applyPatch(from, msg.ops), msg.epoch, true);
        break;
      }
      case 'ack':
        if (msg.epoch === epoch && msg.seq <= seq) inFlight = Math.max(0, inFlight - 1);
        flush(st && st.paused);
        break;
      case 'hold':
        hold = !!msg.on;
        if (!hold) lastT = now();
        break;
      case 'stop':
        st = base = null; hist = new Map(); clock.reset();
        if (timer) { clearTimer(timer); timer = 0; }
        return;
      default:
        return;
    }
    kick();
  }

  return {
    handle,
    /** Pro testy: aktuální stav vlákna a počet nepřevzatých stavů. */
    get state() { return st; },
    get inFlight() { return inFlight; },
  };
}
