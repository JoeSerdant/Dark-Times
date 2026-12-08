// Ochrana proti pádu (1.0): chyba ve vykreslování (React) nebo v kroku hry zastaví čas a otevře okno, ze kterého jde rozehranou hru
// uložit do záchranného slotu, zkusit pokračovat nebo se vrátit do menu. Chyby mimo hru (obsluha událostí, časovače) jen krátce oznámí.
import { gameStore, uiStore, setUi } from './store.js';
import { writeSave } from './saves.js';
import { setPaused } from '../engine/index.js';

export const RESCUE_SLOT = 'rescue';

/** Hlášky prohlížeče, které nejsou chybou hry (přetečení ResizeObserveru, rozšíření prohlížeče, zrušené načítání). */
const BENIGN = /ResizeObserver loop|Script error\.?$|chrome-extension:|moz-extension:|AbortError|Load failed/i;

/** Chyba → { msg, stack } pro okno (zásobník zkrácený na pár řádků). */
export function describeError(error) {
  const e = error instanceof Error ? error : new Error(typeof error === 'string' ? error : JSON.stringify(error));
  const stack = String(e.stack || '').split('\n').slice(0, 8).join('\n');
  return { msg: e.message || String(e), stack };
}

/** Zapíše pád: hra se pozastaví a otevře se okno chyby. Další pády, dokud je okno otevřené, se jen vypíšou do konzole. */
export function reportCrash(error, where = 'hra') {
  try { console.error(`[Dark Times] chyba (${where}):`, error); } catch { /* bez konzole */ }
  if (uiStore.getState().crash) return false;
  const g = gameStore.getState();
  try { if (g && g.player && !g.paused) gameStore.update(setPaused, true); } catch { /* stav může být sám poškozený */ }
  setUi({ crash: { ...describeError(error), where } });
  return true;
}

/** Zavře okno chyby (hra zůstává pozastavená, hráč ji pustí sám). */
export const clearCrash = () => setUi({ crash: null });

/** Uloží rozehranou hru do záchranného slotu; vrací null, nebo český popis chyby. */
export async function rescueSave(now = Date.now()) {
  const g = gameStore.getState();
  if (!g || !g.player) return 'Není co uložit – hra neběží.';
  try {
    return await writeSave(RESCUE_SLOT, g, new Date(now).toLocaleString('cs-CZ'), now);
  } catch {
    return 'Hru se nepodařilo uložit.';
  }
}

/** Text pro schránku (hlášení chyby): verze, kde, zpráva, zásobník. */
export function crashReport(crash, version = '') {
  return [`Dark Times ${version}`.trim(), `Kde: ${crash.where}`, `Chyba: ${crash.msg}`, crash.stack].filter(Boolean).join('\n');
}

/**
 * Chyby mimo React a mimo krok hry (`window.onerror`, nezachycené sliby): hra běží dál, hráč dostane krátké oznámení
 * (nejvýš jednou za 20 s). Vrací funkci, která sledování zruší.
 */
export function watchGlobalErrors(win, notify) {
  if (!win || !win.addEventListener) return () => {};
  let lastAt = -Infinity;
  const handle = (err, text) => {
    const msg = String((err && err.message) || text || '');
    if (!msg || BENIGN.test(msg)) return;
    const now = Date.now();
    if (now - lastAt < 20000) return;
    lastAt = now;
    notify(`Nastala chyba: ${msg.slice(0, 140)}. Hra pokračuje – pro jistotu ji uložte (F6).`);
  };
  const onError = (e) => handle(e.error, e.message);
  const onRejection = (e) => handle(e.reason, e.reason && String(e.reason));
  win.addEventListener('error', onError);
  win.addEventListener('unhandledrejection', onRejection);
  return () => { win.removeEventListener('error', onError); win.removeEventListener('unhandledrejection', onRejection); };
}
