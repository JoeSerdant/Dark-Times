// O3: vlákno enginu – rozdíly stavu, běh času ve vlákně a spojení s hlavním vláknem (zprávy se kopírují jako mezi vlákny: structuredClone).
import { describe, it, expect } from 'vitest';
import { createGame, createStore, advance, getWorld } from '../src/engine/index.js';
import { build } from '../src/engine/industry/commands.js';
import { diffState, applyPatch } from '../src/worker/patch.js';
import { createRunner } from '../src/worker/runner.js';
import { createHost, workerAllowed } from '../src/ui/engineHost.js';

/** Vlákno a hlavní strana v jednom procesu: umělý čas, časovače a fronty zpráv. */
function harness(initial, opts = {}) {
  let t = 0, tid = 0;
  const timers = [];
  const setTimer = (fn, ms) => { const id = ++tid; timers.push({ id, at: t + ms, fn }); return id; };
  const clearTimer = (id) => { const i = timers.findIndex((x) => x.id === id); if (i >= 0) timers.splice(i, 1); };
  const toWorker = [], toMain = [];
  const runner = createRunner({ post: (m) => toMain.push(structuredClone(m)), now: () => t, setTimer, clearTimer });
  const store = createStore(initial);
  const fake = { postMessage: (m) => toWorker.push(structuredClone(m)), terminate() {}, onmessage: null };
  const log = { states: 0, crash: null, fail: null };
  const host = createHost({
    store, makeWorker: () => fake, world: null, setTimer, clearTimer, afterFrame: (fn) => setTimer(fn, 0),
    onState: () => { log.states++; }, onCrash: (e) => { log.crash = e; }, onFail: (w) => { log.fail = w; },
  });
  const pump = () => {
    for (let guard = 0; guard < 10000; guard++) {
      if (toWorker.length) {
        const m = toWorker.shift();
        if (m.type === 'init') toMain.push({ type: 'ready' }); else if (!opts.drop || !opts.drop(m)) runner.handle(m);
        continue;
      }
      if (toMain.length) { fake.onmessage({ data: toMain.shift() }); continue; }
      timers.sort((a, b) => a.at - b.at);
      if (timers.length && timers[0].at <= t) { timers.shift().fn(); continue; }
      return;
    }
    throw new Error('zprávy se zacyklily');
  };
  return { host, store, runner, log, fake, toMain, pump, step(ms) { t += ms; pump(); } };
}

const json = (s) => JSON.stringify(s);

describe('O3: rozdíl stavu', () => {
  it('použití rozdílu dá přesně druhý stav (hodnoty i pořadí klíčů), původní zůstane, nezměněné části si nechají identitu', () => {
    const keep = { q: [1, 2], r: { s: 1 } };
    const a = { x: 1, y: { z: [1, 2, 3, { u: 1 }], w: keep }, k: 's', arr: [1, 2, 3, 4], ta: new Int32Array([1, 2, 3]), num: { 3: 'c', 1: 'a' }, gone: 1 };
    const before = json(a);
    const b = {
      x: 2, y: { z: [1, 5, 3, { u: 2, v: [7] }, 9], w: keep }, k: 's', arr: [1, 2], ta: new Int32Array([1, 9, 3]),
      num: { 1: 'a', 2: 'b', 3: 'c' }, added: { deep: [null, NaN] },
    };
    const ops = diffState(a, b);
    const c = applyPatch(a, ops);
    expect(json(a)).toBe(before);
    expect(json(c)).toBe(json(b));
    expect(Object.keys(c)).toEqual(Object.keys(b));
    expect(Number.isNaN(c.added.deep[1])).toBe(true);
    expect(Array.from(c.ta)).toEqual([1, 9, 3]);
    expect(c.ta).not.toBe(a.ta);
    expect(c.y.w).toBe(keep);   // nezměněná část: stejná identita
    expect(c.y).not.toBe(a.y);  // změněný předek: nový objekt
    expect(applyPatch(a, diffState(a, a))).toBe(a);
  });

  it('jiné pořadí klíčů pošle celý objekt; přes limit vrací null', () => {
    const a = { p: { a: 1, b: 2 } }, b = { p: { b: 2, a: 1 } };
    const ops = diffState(a, b);
    expect(ops).toHaveLength(1);
    expect(Object.keys(applyPatch(a, ops).p)).toEqual(['b', 'a']);
    const big = { v: Array.from({ length: 100 }, (_, i) => i) }, big2 = { v: big.v.map((x) => x + 1) };
    expect(diffState(big, big2, 50)).toBeNull();
    expect(diffState(big, big2, 500)).toHaveLength(100);
  });
});

describe('O3: běh času ve vlákně', () => {
  it('hra ve vlákně dá stejný stav jako výpočet v jednom vlákně (i s příkazem hráče uprostřed)', () => {
    const w = getWorld(), GER = w.ownerIdx.GER;
    const s0 = { ...createGame({ player: 'GER', aiLevel: 2, seed: 7 }), paused: false, speed: 5 };
    const h = harness(s0);
    expect(h.host.start()).toBe(true);
    h.pump();
    for (let i = 0; i < 400 && h.store.getState().tick < s0.tick + 30; i++) h.step(30);
    const m = h.store.getState();
    expect(m.tick).toBeGreaterThanOrEqual(s0.tick + 30);
    expect(json(m)).toBe(json(advance(s0, m.tick - s0.tick)));   // bez příkazů: přesně jako advance
    // příkaz hráče: stavba továrny ve vlastním státě
    let st = 1;
    while (m.stateOwner[st] !== GER) st++;
    const cmd = build(m, st, 'civ');
    expect(cmd).not.toBe(m);
    h.store.setState(cmd);
    for (let i = 0; i < 400 && h.store.getState().tick < cmd.tick + 30; i++) h.step(30);
    const end = h.store.getState();
    expect(end.tick).toBeGreaterThanOrEqual(cmd.tick + 30);
    expect(json(end)).toBe(json(advance(cmd, end.tick - cmd.tick)));
    expect(h.log.states).toBeGreaterThan(3);
    expect(h.log.crash).toBeNull();
  });

  it('pauza zastaví čas; skrytá karta také; neznámý výchozí stav vyžádá celý stav', () => {
    const s0 = { ...createGame({ player: 'GER', seed: 7 }), paused: false, speed: 3 };
    const h = harness(s0);
    h.host.start();
    h.pump();
    h.step(500);
    const t1 = h.store.getState().tick;
    expect(t1).toBeGreaterThan(s0.tick);
    h.store.setState({ ...h.store.getState(), paused: true });   // pauza v hlavním vlákně
    h.step(500); h.step(500);
    expect(h.store.getState().tick).toBe(t1);
    expect(h.runner.state.paused).toBe(true);
    h.store.setState({ ...h.store.getState(), paused: false });
    h.host.hold(true);
    h.step(500);
    expect(h.store.getState().tick).toBe(t1);                     // skrytá karta: čas stojí
    h.host.hold(false);
    h.step(100); h.step(100);
    expect(h.store.getState().tick).toBeGreaterThan(t1);
    // vlákno nezná výchozí stav příkazu → požádá o celý stav a pokračuje
    h.runner.handle({ type: 'sync', epoch: 999, baseEpoch: 998, baseSeq: 5, ops: [] });
    h.pump();
    expect(h.toMain.length).toBe(0);
    const t2 = h.store.getState().tick;
    h.store.setState({ ...h.store.getState(), speed: 4 });
    h.step(200); h.step(200);
    expect(h.store.getState().tick).toBeGreaterThan(t2);
  });

  it('odběratel, který při převzetí stavu hru pozastaví, změnu neztratí (vlákno ji dostane a čas stojí)', () => {
    const s0 = { ...createGame({ player: 'GER', seed: 7 }), paused: false, speed: 3 };
    const h = harness(s0);
    h.host.start();
    let once = true;
    h.store.subscribe(() => { const s = h.store.getState(); if (once && s.tick > s0.tick) { once = false; h.store.setState({ ...s, paused: true }); } });
    h.pump();
    h.step(300); h.step(300);
    const t1 = h.store.getState().tick;
    expect(h.store.getState().paused).toBe(true);
    h.step(500); h.step(500);
    expect(h.store.getState().tick).toBe(t1);
    expect(h.store.getState().paused).toBe(true);
    expect(h.runner.state.paused).toBe(true);
  });

  it('chyba v kroku hry se ohlásí hlavnímu vláknu; selhání vlákna přepne na smyčku v hlavním vlákně', () => {
    const s0 = { ...createGame({ seed: 7 }), paused: false, speed: 5, mil: null };   // rozbitý stav → krok hry spadne
    const h = harness(s0);
    h.host.start();
    h.pump();
    h.step(100);
    expect(h.log.crash).toBeInstanceOf(Error);
    h.fake.onmessage({ data: { type: 'fail', msg: 'modul se nenačetl' } });
    expect(h.log.fail).toBe('modul se nenačetl');
    expect(h.host.failed).toBe(true);
    expect(h.host.start()).toBe(false);
    const broken = createHost({ store: createStore(s0), makeWorker: () => { throw new Error('bez vláken'); } });
    expect(broken.start()).toBe(false);
  });

  it('vlákno se nepoužije bez Workeru, ze souboru na disku ani s ?worker=0', () => {
    const win = (protocol, search = '') => ({ Worker: function Worker() {}, location: { protocol, search } });
    expect(workerAllowed(null)).toBe(false);
    expect(workerAllowed({ location: { protocol: 'https:', search: '' } })).toBe(false);
    expect(workerAllowed(win('file:'))).toBe(false);
    expect(workerAllowed(win('https:', '?worker=0'))).toBe(false);
    expect(workerAllowed(win('https:', '?test=1'))).toBe(true);
  });
});
