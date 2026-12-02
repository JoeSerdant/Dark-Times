// Deník dění (M26): kruhová paměť důležitých událostí ve stavu. Čisté funkce; zapisují ho ostatní systémy.
import { TENSION_EV, TENSION } from '../data/dip/tension.js';

export const LOG_MAX = 300;

export const createLog = () => ({ n: 0, items: [] });

/** Přidá záznam `{ k, o?, a?, b?, x? }` s časem a id. */
export function logAdd(state, entry) {
  return logAddMany(state, [entry]);
}

export function logAddMany(state, entries) {
  if (!entries.length) return state;
  const log = state.log;
  let n = log.n;
  const add = entries.map((e) => ({ id: ++n, t: state.tick, ...e }));
  const items = log.items.concat(add);
  const out = { ...state, log: { n, items: items.length > LOG_MAX ? items.slice(items.length - LOG_MAX) : items } };
  return state.dip && state.dip.wtx ? addTension(out, entries) : out;
}

/** P15: činy z deníku zvednou světové napětí (`dip.wtx` podle druhu záznamu, každá složka nejvýš `TENSION.MAX_EV`). */
function addTension(state, entries) {
  let wtx = null;
  for (const e of entries) {
    const d = TENSION_EV[e.k];
    if (!d || (d.y != null && e.y !== d.y)) continue;
    wtx = wtx || { ...state.dip.wtx };
    wtx[e.k] = Math.min(TENSION.MAX_EV, (wtx[e.k] || 0) + d.v);
  }
  return wtx ? { ...state, dip: { ...state.dip, wtx } } : state;
}
