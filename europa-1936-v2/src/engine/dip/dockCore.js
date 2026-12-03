// P19: kotviště – čistá pravidla bez závislostí (čte je námořnictvo bez cyklu importů). Flotily země `o` se smí opravovat a doplňovat
// letouny v přístavech země `c`: vlastní, členové téhož bloku, pán a loutky vždy, ostatní podle dohody `state.dip.dock = [{ g, r }]`
// (země `g` dovolila kotvit zemi `r`). Válku řeší volající.

/** Smí flotily země `o` kotvit v přístavech země `c`? Čistá funkce nad `dip`. */
export function hasDock(dip, o, c) {
  if (o === c) return true;
  const f = dip.fac[o];
  if (f && f === dip.fac[c]) return true;
  if (dip.sub[o] === c || dip.sub[c] === o) return true;
  const d = dip.dock;
  if (d) for (let i = 0; i < d.length; i++) if (d[i].g === c && d[i].r === o) return true;
  return false;
}

/** Dovolila `g` výslovnou dohodou kotvit zemi `r`? (blok a poddanství se nepočítají) */
export const dockGrants = (dip, g, r) => (dip.dock || []).some((x) => x.g === g && x.r === r);
