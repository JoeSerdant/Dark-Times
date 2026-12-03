// P19: AI a vlaky na železnici (stejné příkazy jako hráč): železniční děla ze skladu nasadí a přesouvá k největší bitvě své země
// (do dosahu, ne přímo na frontu), obrněné vlaky pošle do okupovaného státu s nejsilnějším odbojem. Ve volné hře navíc dá
// rychlým (motorizovaným a obrněným) divizím vysokou prioritu doplňování. Jednou týdně, bez náhody.
import { getWorld } from '../world.js';
import { C } from '../army/constants.js';
import { geo } from '../army/geo.js';
import { trainsOf, deployTrain, moveTrain, railDistances } from '../army/trains.js';
import { setReinforcePriority } from '../army/commands.js';
import { statsOf } from '../army/unit.js';
import { freeMode } from './free.js';

const hasRail = (w, p) => w.rails.start[p] < w.rails.start[p + 1];

/** Provincie největší bitvy země `o` (podle počtu jejích divizí), nebo 0. */
function bigBattle(state, o) {
  const divs = state.mil.divs;
  let best = 0, bn = 0;
  for (const b of state.mil.battles) {
    let n = 0;
    for (const id of b.att) if (divs[id] && divs[id].o === o) n++;
    for (const id of b.dep) if (divs[id] && divs[id].o === o) n++;
    if (n > bn) { bn = n; best = b.p; }
  }
  return best;
}

/** Nejlepší stanoviště děla u bitvy `bp` z dosažitelných provincií `reach` (Map provincie → km): v dosahu, ale ne na samé frontě. */
function gunSpot(reach, bp) {
  const g = geo(getWorld()), ideal = C.RG_KM * 0.6;
  let best = 0, bv = Infinity;
  for (const [p] of reach) {
    const d = g.distKm(p, bp);
    if (d > C.RG_KM * 0.9 || d < 30) continue;
    const v = Math.abs(d - ideal);
    if (v < bv) { bv = v; best = p; }
  }
  return best;
}

/** Okupovaný stát země `o` s nejsilnějším odbojem, kam ještě nejede obrněný vlak: provincie s železnicí v něm, nebo 0. */
function unrestSpot(state, o, taken) {
  const w = getWorld(), st = state.occ && state.occ.st;
  if (!st) return 0;
  let best = 0, bv = 0.25;
  for (const k in st) {
    const s = +k, e = st[k];
    if (!e || taken.has(s) || state.ctrl[w.states[s].cap] !== o || state.stateOwner[s] === o || e.r <= bv) continue;
    const p = w.states[s].v.find((q) => state.ctrl[q] === o && hasRail(w, q));
    if (p) { bv = e.r; best = p; }
  }
  return best;
}

export function aiTrains(state, o) {
  const stock = state.mil.stock[o] || {}, own = trainsOf(state, o), w = getWorld();
  if (!(stock.zdela >= 1) && !(stock.pvlaky >= 1) && !own.length) return state;
  const cap = w.owners[o].cap;
  if (!cap || state.ctrl[cap] !== o || state.dip.cap[o]) return state;
  let n = state;
  const bp = bigBattle(n, o);
  // železniční děla: nové ze skladu k bitvě, stojící mimo dosah bitvy se přesunou
  if (bp) {
    const g = geo(w);
    if (stock.zdela >= 1 && own.length < C.TRAIN_MAX) {
      const spot = gunSpot(railDistances(n, o, cap), bp);
      if (spot) n = deployTrain(n, o, 'rg', spot);
    }
    for (const t of trainsOf(n, o)) {
      if (t.k !== 'rg' || t.to || g.distKm(t.p, bp) <= C.RG_KM) continue;
      const spot = gunSpot(railDistances(n, o, t.p), bp);
      if (spot) n = moveTrain(n, t.id, spot);
    }
  }
  // obrněné vlaky: do okupovaného státu s odbojem (každý stát jeden vlak)
  if ((n.mil.stock[o] || {}).pvlaky >= 1 && trainsOf(n, o).length < C.TRAIN_MAX) {
    const taken = new Set(trainsOf(n, o).filter((t) => t.k === 'at').map((t) => w.provState[t.to || t.p]));
    const spot = unrestSpot(n, o, taken);
    if (spot) n = deployTrain(n, o, 'at', spot);
  }
  return n;
}

/** Ve volné hře: motorizované a obrněné divize země `o` (mech > 0,3) dostanou vysokou prioritu doplňování. */
export function aiReinforcePriority(state, o) {
  if (!freeMode(state)) return state;
  const ids = [];
  state.mil.divs.forEach((d, id) => { if (d && d.o === o && !d.rp && statsOf(state.mil, d).mech > 0.3) ids.push(id); });
  return ids.length ? setReinforcePriority(state, ids, 1) : state;
}
