// Registrace service workeru (1.0): jen v sestavené hře na http(s) – při vývoji (`npm run dev`) se nic neregistruje,
// aby mezipaměť nepřekážela úpravám. Chyba registrace hru nezastaví (hra jen nebude fungovat bez internetu).

/** Zaregistruje `./sw.js` po načtení stránky; vrací true, pokud se o registraci pokusí. */
export function registerSW(win = typeof window === 'undefined' ? null : window) {
  const nav = win && win.navigator;
  if (!nav || !('serviceWorker' in nav) || !/^https?:$/.test(win.location.protocol)) return false;
  const go = () => { nav.serviceWorker.register('./sw.js').catch(() => {}); };
  if (win.document && win.document.readyState === 'complete') go();
  else win.addEventListener('load', go, { once: true });
  return true;
}
