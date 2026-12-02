// Embarga (P18): země `a` uvalí embargo na zemi `b` – mezi nimi neprojde obchod se surovinami (oběma směry, smlouvy se zruší) ani nákup
// výzbroje na trhu. `state.dip.emb = [{ a, b, t? }]` (`t` = hodina, kdy embargo samo skončí: sankce na začátku hry). Čisté funkce,
// neplatný vstup vrací tentýž stav.
import { getWorld } from '../world.js';
import { logAdd, logAddMany } from '../log.js';
import { atWar } from '../army/war.js';
import { DIP } from './constants.js';
import { hasCapitulated, sameFaction, setRel } from './core.js';
import { START_EMBARGOES } from '../../data/dip/cores.js';

const ok = (o) => Number.isInteger(o) && o >= 1 && o < getWorld().owners.length;
const list = (state) => (state.dip && state.dip.emb) || [];

/** Uvalila `a` embargo na `b`? */
export const embargoes = (state, a, b) => list(state).some((x) => x.a === a && x.b === b);
/** Platí mezi `a` a `b` embargo (kterýmkoli směrem)? */
export const embargoed = (state, a, b) => list(state).some((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a));
/** Země, na které `a` uvalila embargo. */
export const embargoedBy = (state, a) => list(state).filter((x) => x.a === a).map((x) => x.b);

/** Počáteční embarga (sankce v roce 1936) jako záznamy `dip.emb`. */
export function startEmbargoes() {
  const w = getWorld(), out = [];
  for (const e of START_EMBARGOES) {
    const a = w.ownerIdx[e.a], b = w.ownerIdx[e.b];
    if (a && b) out.push({ a, b, t: e.until * 24 });
  }
  return out;
}

/** Proč `a` nemůže uvalit embargo na `b` (český text), nebo null. */
export function embargoBlock(state, a, b) {
  if (!ok(a) || !ok(b) || a === b) return 'Neplatná země.';
  if (embargoes(state, a, b)) return 'Embargo už platí.';
  if (hasCapitulated(state, a) || hasCapitulated(state, b)) return 'S kapitulovanou zemí se embargo nevede.';
  if (state.dip.sub[a]) return 'Loutkový stát nevede vlastní obchodní politiku.';
  if (sameFaction(state, a, b) || state.dip.sub[b] === a) return 'Na člena vlastního bloku ani na loutku embargo neuvalíte.';
  if (atWar(state.mil, a, b)) return 'S nepřítelem se ve válce neobchoduje i bez embarga.';
  if (state.pol.own[a].pp < DIP.EMB_PP) return `Chybí politická moc (${Math.ceil(DIP.EMB_PP - state.pol.own[a].pp)}).`;
  return null;
}

/** Uvalí embargo: stojí politickou moc, zhorší vztahy a zruší obchodní smlouvy mezi oběma zeměmi. */
export function embargo(state, a, b) {
  if (embargoBlock(state, a, b)) return state;
  const own = state.pol.own.slice();
  own[a] = { ...own[a], pp: own[a].pp - DIP.EMB_PP };
  const trade = state.ind.trade.filter((d) => !((d.from === a && d.to === b) || (d.from === b && d.to === a)));
  const s = {
    ...state,
    pol: { ...state.pol, own },
    dip: { ...state.dip, emb: [...list(state), { a, b }], rel: setRel(state.dip.rel, a, b, -DIP.EMB_REL), ver: state.dip.ver + 1 },
    ind: trade.length === state.ind.trade.length ? state.ind : { ...state.ind, trade, ver: state.ind.ver + 1 },
  };
  return logAdd(s, { k: 'emb', a, b });
}

/** Zruší embargo (zdarma). */
export function liftEmbargo(state, a, b) {
  if (!ok(a) || !ok(b) || !embargoes(state, a, b)) return state;
  const emb = list(state).filter((x) => !(x.a === a && x.b === b));
  return logAdd({ ...state, dip: { ...state.dip, emb, ver: state.dip.ver + 1 } }, { k: 'embend', a, b });
}

/** Denně: časově omezená embarga (sankce) skončí; embarga kapitulovaných zemí zaniknou. */
export function embargoDay(state) {
  const emb = list(state);
  if (!emb.length) return state;
  const gone = emb.filter((x) => (x.t != null && state.tick >= x.t) || hasCapitulated(state, x.a) || hasCapitulated(state, x.b));
  if (!gone.length) return state;
  const keep = emb.filter((x) => !gone.includes(x));
  return logAddMany({ ...state, dip: { ...state.dip, emb: keep, ver: state.dip.ver + 1 } }, gone.map((x) => ({ k: 'embend', a: x.a, b: x.b })));
}
