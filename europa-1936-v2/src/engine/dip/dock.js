// P19: kotviště (jako v HOI4): dohoda, že flotily země `r` smí v přístavech země `g` opravovat lodě a doplňovat palubní letouny.
// Členové bloku, pán a loutky ho mají vždy (`hasDock`). Žádost stojí politickou moc; vstřícná země vyhoví hned, bez náhody.
import { getWorld } from '../world.js';
import { logAdd } from '../log.js';
import { atWar } from '../army/war.js';
import { DIP } from './constants.js';
import { hasCapitulated, relOf, setRel } from './core.js';
import { guarantees } from './guarantee.js';
import { hasDock, dockGrants } from './dockCore.js';

export { hasDock, dockGrants };

const ok = (o) => Number.isInteger(o) && o >= 1 && o < getWorld().owners.length;
const patch = (state, p) => ({ ...state, dip: { ...state.dip, ...p, ver: state.dip.ver + 1 } });

/** Je `g` ochotna dovolit kotviště zemi `r`? Vztah aspoň `DOCK_REL`, nebo záruka nezávislosti od žadatele. */
export const acceptsDock = (state, g, r) => relOf(state, g, r) >= DIP.DOCK_REL || guarantees(state, r, g);

/** Proč `r` nemůže získat kotviště v přístavech `g` (český text), nebo null. */
export function dockBlock(state, r, g) {
  if (!ok(r) || !ok(g) || r === g) return 'Neplatná země.';
  if (hasDock(state.dip, r, g)) return 'Kotviště už máte.';
  if (atWar(state.mil, r, g)) return 'Ve válce kotviště nikdo nedává.';
  if (hasCapitulated(state, g) || hasCapitulated(state, r)) return 'Kapitulovaná země kotviště nedává ani nežádá.';
  if (state.dip.sub[g]) return 'Loutka nerozhoduje o svých přístavech.';
  if (state.pol.own[r].pp < DIP.DOCK_PP) return `Chybí politická moc (${Math.ceil(DIP.DOCK_PP - state.pol.own[r].pp)}).`;
  if (!acceptsDock(state, g, r)) return 'Odmítne: vztah je příliš nízký.';
  return null;
}

/** Požádá o kotviště: stojí politickou moc, vstřícná země vyhoví hned. */
export function requestDock(state, r, g) {
  if (dockBlock(state, r, g)) return state;
  const pol = state.pol.own.slice();
  pol[r] = { ...pol[r], pp: pol[r].pp - DIP.DOCK_PP };
  const s = patch(state, { dock: [...(state.dip.dock || []), { g, r }], rel: setRel(state.dip.rel, g, r, DIP.ACC_REL_GAIN) });
  return logAdd({ ...s, pol: { ...state.pol, own: pol } }, { k: 'dock', a: g, b: r });
}

/** Proč `g` nemůže dát kotviště zemi `r` (český text), nebo null. */
export function grantDockBlock(state, g, r) {
  if (!ok(g) || !ok(r) || g === r) return 'Neplatná země.';
  if (hasDock(state.dip, r, g)) return 'Kotviště už mají.';
  if (atWar(state.mil, g, r)) return 'Ve válce kotviště nikdo nedává.';
  if (hasCapitulated(state, g) || hasCapitulated(state, r)) return 'Kapitulovaná země kotviště nedává ani nepřijímá.';
  if (state.dip.sub[g]) return 'Loutka nerozhoduje o svých přístavech.';
  return null;
}

/** Dá kotviště bez žádosti (zdarma). */
export function grantDock(state, g, r) {
  if (grantDockBlock(state, g, r)) return state;
  return logAdd(patch(state, { dock: [...(state.dip.dock || []), { g, r }], rel: setRel(state.dip.rel, g, r, DIP.ACC_REL_GAIN) }), { k: 'dock', a: g, b: r });
}

/** Odejme kotviště (zdarma, vztah mírně klesne). */
export function revokeDock(state, g, r) {
  if (!ok(g) || !ok(r) || !dockGrants(state.dip, g, r)) return state;
  return logAdd(patch(state, { dock: state.dip.dock.filter((x) => !(x.g === g && x.r === r)), rel: setRel(state.dip.rel, g, r, -DIP.ACC_REL_GAIN) }), { k: 'dockend', a: g, b: r });
}

/** Denní úklid: dohody s kapitulovanými zeměmi a mezi zeměmi ve válce zaniknou. */
export function dockDay(state) {
  const d = state.dip.dock;
  if (!d || !d.length) return state;
  const live = d.filter((x) => !(hasCapitulated(state, x.g) || hasCapitulated(state, x.r) || atWar(state.mil, x.g, x.r)));
  return live.length === d.length ? state : patch(state, { dock: live });
}
