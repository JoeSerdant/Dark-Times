// O3: vlákno enginu (Web Worker). Při sestavení dostane data světa od hlavního vlákna (balíček vlákna je nemá – viz `worldStub`
// ve vite.config.js, svět by se jinak stahoval dvakrát); engine se proto načte až po zprávě `init`. Zprávy, které přijdou dřív, počkají.
const queue = [];
let runner = null;

async function init(msg) {
  const holder = (globalThis.__DT_RAW_WORLD__ ||= {});
  if (msg.world && !Object.keys(holder).length) Object.assign(holder, msg.world);
  const { createRunner } = await import('./runner.js');
  runner = createRunner({
    post: (m) => self.postMessage(m),
    now: () => performance.now(),
    setTimer: (fn, ms) => setTimeout(fn, ms),
    clearTimer: (t) => clearTimeout(t),
  });
  self.postMessage({ type: 'ready' });
  for (const m of queue.splice(0)) runner.handle(m);
}

self.onmessage = (e) => {
  const msg = e.data;
  if (msg && msg.type === 'init') {
    init(msg).catch((err) => self.postMessage({ type: 'fail', msg: String((err && err.message) || err) }));
    return;
  }
  if (runner) runner.handle(msg); else queue.push(msg);
};
