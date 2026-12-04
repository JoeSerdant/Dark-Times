// Ukládání a načítání her (M25): zabalení stavu do obálky a kontrola při načtení. Čisté funkce; čas uložení a úložiště řeší rozhraní (ui/saves.js).
import { TRAINS } from '../data/army/trains.js';   // P19
import { getWorld } from './world.js';
import { GAME_VERSION } from './game.js';

export const SAVE_FORMAT = 1;
const SYSTEMS = ['mil', 'ind', 'tech', 'pol', 'nat', 'dip', 'ai', 'log', 'nav', 'air', 'doc', 'occ', 'spy', 'stat', 'cmd'];

/** Obálka uložené hry. */
export function packGame(state) {
  return { fmt: SAVE_FORMAT, v: GAME_VERSION, tick: state.tick, player: state.player, state };
}

const isArr = (x) => Array.isArray(x);

/** Zkontroluje tvar stavu proti světu; vrací český popis chyby, nebo null. */
export function validateState(s) {
  const w = getWorld();
  if (!s || typeof s !== 'object') return 'Uložená hra je poškozená (chybí stav).';
  if (!Number.isInteger(s.tick) || s.tick < 0) return 'Uložená hra je poškozená (čas).';
  if (s.player != null && !w.ownerIdx[s.player]) return 'Uložená hra je poškozená (neznámá země hráče).';
  if (!isArr(s.stateOwner) || s.stateOwner.length !== w.states.length) return 'Uložená hra neodpovídá mapě (státy).';
  if (!isArr(s.ctrl) || s.ctrl.length !== w.L + 1) return 'Uložená hra neodpovídá mapě (provincie).';
  if (typeof s.rng !== 'number') return 'Uložená hra je poškozená (náhoda).';
  for (const k of SYSTEMS) if (!s[k] || typeof s[k] !== 'object') return `Uložená hra je poškozená (chybí část „${k}“).`;
  if (!isArr(s.mil.divs) || !isArr(s.mil.stock) || s.mil.stock.length !== w.owners.length) return 'Uložená hra je poškozená (armáda).';
  if (!isArr(s.ind.st) || s.ind.st.length !== w.states.length) return 'Uložená hra je poškozená (průmysl).';
  for (const k of ['tech', 'pol', 'nat']) if (!isArr(s[k].own) || s[k].own.length !== w.owners.length) return `Uložená hra je poškozená (${k}).`;
  if (!isArr(s.doc.own) || s.doc.own.length !== w.owners.length) return 'Uložená hra je poškozená (doktríny).';
  if (!s.pol.own.slice(1).every((x) => x && x.par && x.gov)) return 'Uložená hra je poškozená (strany).';
  if (!s.nat.own.slice(1).every((x) => x && x.sp && typeof x.sp === 'object' && typeof x.cont === 'string' && x.mis && typeof x.mis === 'object')) return 'Uložená hra je poškozená (národní duchové).';
  if (!isArr(s.ind.fuel) || s.ind.fuel.length !== w.owners.length) return 'Uložená hra je poškozená (palivo).';
  if (!s.rules || typeof s.rules !== 'object') return 'Uložená hra je poškozená (pravidla hry).';
  if (!isArr(s.ai.inv)) return 'Uložená hra je poškozená (invaze AI).';
  if (s.ai.salt !== undefined && !Number.isInteger(s.ai.salt)) return 'Uložená hra je poškozená (AI).';
  if (s.ai.diff !== undefined && ![-2, -1, 0, 1, 2].includes(s.ai.diff)) return 'Uložená hra je poškozená (obtížnost).';   // F3   // F2: semínko volné historie
  if (!isArr(s.air.nuke) || s.air.nuke.length !== w.owners.length) return 'Uložená hra je poškozená (jaderné zbraně).';
  if (!isArr(s.air.drops)) return 'Uložená hra je poškozená (výsadky).';
  if (!isArr(s.air.wings) || !isArr(s.air.pool) || s.air.pool.length !== w.owners.length) return 'Uložená hra je poškozená (letectvo).';
  if (!isArr(s.nav.fleets) || !s.nav.fleets.every((f) => f === null || (Number.isInteger(f.pl) && f.pl >= 0))) return 'Uložená hra je poškozená (palubní letouny).';   // M90
  if (!s.nav.mn || typeof s.nav.mn !== 'object' || !s.ind.cf || typeof s.ind.cf !== 'object') return 'Uložená hra je poškozená (miny a pobřežní pevnosti).';   // F4c
  if (!s.ind.rail || typeof s.ind.rail !== 'object') return 'Uložená hra je poškozená (železnice).';   // S6
  if (!Array.isArray(s.mil.raids)) return 'Uložená hra je poškozená (nájezdy).';   // S5c
  if (!s.ind.mkt || !Array.isArray(s.ind.mkt.off) || !Array.isArray(s.ind.mkt.deals)) return 'Uložená hra je poškozená (trh s výzbrojí).';   // S5b
  if (!s.ind.bux || typeof s.ind.bux !== 'object') return 'Uložená hra je poškozená (konstrukční kanceláře).';   // S5a
  if (!Array.isArray(s.cmd.hired)) return 'Uložená hra je poškozená (velitelé).';   // P12
  if (!isArr(s.mil.gens) || s.mil.gens.some((g) => g && (!isArr(g.tr) || (g.ex !== undefined && (!g.ex || typeof g.ex !== 'object'))))) return 'Uložená hra je poškozená (zkušenosti velitelů).';   // P17
  if (!s.nat.mech || typeof s.nat.mech !== 'object') return 'Uložená hra je poškozená (národní mechaniky).';   // S4
  if (s.nav.fleets.some((f) => f && (!f.lv || typeof f.lv !== 'object'))) return 'Uložená hra je poškozená (úrovně lodí flotil).';   // S9
  if (!s.ind.dmg || typeof s.ind.dmg !== 'object' || !s.air.az || typeof s.air.az !== 'object') return 'Uložená hra je poškozená (bombardování a vzdušné zóny).';   // S8
  if (!s.occ.law || typeof s.occ.law !== 'object' || !s.occ.col || typeof s.occ.col !== 'object') return 'Uložená hra je poškozená (okupační zákony).';   // S7
  if (!s.occ.core || typeof s.occ.core !== 'object' || !isArr(s.dip.emb)) return 'Uložená hra je poškozená (jádra území nebo embarga).';   // P18
  if (!isArr(s.dip.fac) || s.dip.fac.length !== w.owners.length || !isArr(s.dip.sub) || !isArr(s.dip.conf) || !isArr(s.dip.gar) || !isArr(s.dip.au) || !isArr(s.dip.acc) || !isArr(s.dip.ult) || !isArr(s.dip.nap) || !isArr(s.dip.napq) || !isArr(s.dip.exile) || !isArr(s.dip.ally0) || !isArr(s.dip.att) || s.dip.ally0.length !== w.owners.length || !s.dip.goal || typeof s.dip.goal !== 'object' || !s.dip.wtx || typeof s.dip.wtx !== 'object') return 'Uložená hra je poškozená (diplomacie).';
  // P19: nároky, pásma a kotviště; těžební práva a reparace; vlaky a priorita doplňování; letecké zásobování, průzkum a denní doba křídel; admirálové; mobilizace
  const optObj = (x) => x === undefined || (!!x && typeof x === 'object' && !Array.isArray(x));
  if (!optObj(s.dip.claim) || !optObj(s.dip.dmz) || (s.dip.dock !== undefined && !isArr(s.dip.dock))) return 'Uložená hra je poškozená (nároky, pásma nebo kotviště).';
  if (!optObj(s.ind.rr) || (s.ind.rep !== undefined && !isArr(s.ind.rep))) return 'Uložená hra je poškozená (těžební práva nebo reparace).';
  if ((s.mil.trains !== undefined && (!isArr(s.mil.trains) || s.mil.trains.some((t) => !t || !Number.isInteger(t.id) || !Number.isInteger(t.p) || !TRAINS[t.k])))
    || s.mil.divs.some((d) => d && d.rp !== undefined && d.rp !== 1 && d.rp !== 2)) return 'Uložená hra je poškozená (vlaky nebo priorita doplňování).';
  if (s.mil.divs.some((d) => d && d.enc !== undefined && !(Number.isInteger(d.enc) && d.enc > 0))) return 'Uložená hra je poškozená (obklíčení divizí).';   // P24
  if (!optObj(s.air.ls) || !optObj(s.air.drop) || !optObj(s.air.rec) || s.air.wings.some((g) => g && g.dn !== undefined && ![0, 1, 2].includes(g.dn))) return 'Uložená hra je poškozená (letecké zásobování, průzkum nebo denní doba křídel).';
  if (s.nav.adm !== undefined && (!isArr(s.nav.adm) || s.nav.adm.some((a) => !a || !Number.isInteger(a.id) || !Number.isInteger(a.o) || typeof a.nm !== 'string' || !(a.sk >= 1 && a.sk <= 5) || typeof a.xp !== 'number' || !Number.isInteger(a.f)))) return 'Uložená hra je poškozená (admirálové).';
  if (s.pol.own.some((x) => x && x.mob !== undefined && (!x.mob || typeof x.mob.d !== 'number' || !Number.isInteger(x.mob.t)))) return 'Uložená hra je poškozená (mobilizace).';
  return null;
}

/** Rozbalí uloženou hru: `{ state }`, nebo `{ error }` s českým popisem. */
export function unpackGame(pack) {
  if (!pack || typeof pack !== 'object' || pack.fmt !== SAVE_FORMAT) return { error: 'Soubor není uložená hra z této hry.' };
  if (pack.v !== GAME_VERSION) return { error: `Uložená hra je z jiné verze (${pack.v}, potřeba ${GAME_VERSION}) a nejde načíst.` };
  const err = validateState(pack.state);
  return err ? { error: err } : { state: pack.state };
}
