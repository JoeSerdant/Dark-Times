// P10: mise – rozhodnutí s odpočtem (vlastní texty a čísla). Cíl `goal`: civ/mil/divs = přírůstek od přijetí, stab/ws = hodnota.
// Splněný cíl dá `ok` hned, po vypršení `days` bez splnění přijde `fail`. AI mise nebere (riziko postihu).
const stab = (v) => ({ t: 'stab', v });
const ws = (v) => ({ t: 'ws', v });
const pp = (v) => ({ t: 'pp', v });
const man = (v) => ({ t: 'man', v });
const M = (id, n, info, cost, cd, when, days, goal, ok, fail) => ({ id, cat: 'mis', n, info, cost, cd, when, fx: [], mission: { days, goal, ok, fail } });

export const MISSIONS = [
  M('mis_civ', 'Průmyslový plán', 'Slib národu: tři nové civilní továrny do roka.', 40, 400, {}, 365, { civ: 3 }, [pp(100), { t: 'spirit', id: 'd_stavebni_brigady', days: 180 }], [stab(-0.05)]),
  M('mis_mil', 'Zbrojní program', 'Tři nové vojenské továrny do deseti měsíců.', 40, 400, {}, 300, { mil: 3 }, [{ t: 'stock', eq: 'pusky', n: 1000 }, ws(0.04)], [ws(-0.04), stab(-0.02)]),
  M('mis_army', 'Rozšíření armády', 'Čtyři nové divize do osmi měsíců.', 30, 300, {}, 240, { divs: 4 }, [{ t: 'xp', b: 'land', n: 50 }], [stab(-0.03)]),
  M('mis_stab', 'Upevnění pořádku', 'Dostat stabilitu na 60 % do půl roku.', 25, 300, { stab: [0, 0.55] }, 180, { stab: 0.6 }, [pp(80)], [stab(-0.03), pp(-30)]),
  M('mis_ws', 'Národ ve zbrani', 'Dostat podporu války na 50 % do půl roku.', 25, 300, { ws: [0, 0.45] }, 180, { ws: 0.5 }, [ws(0.03), man(0.003)], [stab(-0.03)]),
  M('mis_war_prod', 'Výroba pro frontu', 'Za války: dvě nové vojenské továrny do půl roku.', 30, 240, { war: true }, 180, { mil: 2 }, [{ t: 'spirit', id: 'valecne_usili', days: 120 }], [ws(-0.05)]),
];

const GOAL_N = { civ: 'civilní továrny', mil: 'vojenské továrny', divs: 'divize', stab: 'stabilita', ws: 'podpora války' };
/** Popis cíle mise (česky). */
export function missionGoalText(goal) {
  return Object.entries(goal).map(([k, v]) => (k === 'stab' || k === 'ws' ? `${GOAL_N[k]} ${Math.round(v * 100)} %` : `+${v} ${GOAL_N[k]}`)).join(', ');
}
