// P10: mise – rozhodnutí s časovým limitem. Po přijetí běží odpočet; splní-li země cíl dřív, dostane odměnu, jinak po vypršení postih.
// Data mise: `mission: { days, goal: { civ, mil, divs, stab, ws }, ok: [účinky], fail: [účinky] }`; civ/mil/divs = přírůstek od přijetí.
import { getWorld } from '../world.js';
import { DECISION_BY_ID } from '../../data/nat/decisions.js';
import { tallyOwners } from '../industry/core.js';
import { applyFx } from './effects.js';
import { logAdd } from '../log.js';

/** Aktuální hodnoty sledované misemi. */
export function missionValues(state, o) {
  const t = tallyOwners(state)[o];
  let divs = 0;
  for (let i = 1; i < state.mil.divs.length; i++) if (state.mil.divs[i] && state.mil.divs[i].o === o) divs++;
  return { civ: t.civ, mil: t.mil, divs, stab: state.pol.own[o].stab, ws: state.pol.own[o].ws };
}

/** Cílové hodnoty mise při přijetí (přírůstky se přičtou k dnešku, stabilita a podpora války jsou absolutní). */
export function missionTargets(state, o, goal) {
  const v = missionValues(state, o), t = {};
  for (const k in goal) t[k] = k === 'stab' || k === 'ws' ? goal[k] : v[k] + goal[k];
  return t;
}

const met = (v, t) => Object.keys(t).every((k) => v[k] >= t[k] - 1e-9);

/** Denní vyhodnocení misí všech zemí. */
export function missionsDay(state) {
  const w = getWorld();
  for (let o = 1; o < w.owners.length; o++) {
    const mis = state.nat.own[o].mis;
    if (!mis) continue;
    for (const id in mis) {
      const m = mis[id], d = DECISION_BY_ID[id];
      if (!d || !d.mission) continue;
      const ok = met(missionValues(state, o), m.t);
      if (!ok && state.tick < m.d) continue;
      state = applyFx(state, o, ok ? d.mission.ok : d.mission.fail);
      const own = state.nat.own.slice(), rest = { ...own[o].mis };
      delete rest[id];
      own[o] = { ...own[o], mis: rest };
      state = logAdd({ ...state, nat: { ...state.nat, ver: state.nat.ver + 1, own } }, { k: 'mission', o, x: d.n, ok });
    }
  }
  return state;
}
