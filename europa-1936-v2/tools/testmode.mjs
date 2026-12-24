// O2: testovací mód pro automatické kontroly v prohlížeči (Playwright). Hra se otevře s `?test` (nízké FPS a rozlišení mapy, bez zvuku –
// šetří procesor) a snímky obrazovky se pořizují s dočasně plnou kvalitou (`shot`), aby byly čitelné. Vypnutí: TEST=0, ladění: FPS=…, RES=….
//   import { testUrl, shot } from './testmode.mjs';
//   await page.goto(testUrl('http://localhost:5179/'));
//   await shot(page, { path: 'tools/preview/x.png' });

export const TEST = process.env.TEST !== '0';

/** Adresa hry s ladicím přístupem (`debug`) a – pokud není TEST=0 – s testovacím módem (`test`, volitelně `fps`, `res`). */
export function testUrl(base, opts = {}) {
  const u = new URL(base);
  u.searchParams.set('debug', '1');
  const on = opts.test ?? TEST;
  if (on) {
    u.searchParams.set('test', '1');
    const fps = opts.fps ?? process.env.FPS, res = opts.res ?? process.env.RES;
    if (fps !== undefined && fps !== '') u.searchParams.set('fps', String(fps));
    if (res !== undefined && res !== '') u.searchParams.set('res', String(res));
  }
  const worker = opts.worker ?? process.env.WORKER;   // O3: WORKER=0 → hra bez vlákna enginu (smyčka v hlavním vlákně)
  if (worker === '0' || worker === false) u.searchParams.set('worker', '0');
  return u.href;
}

/** Zvedne kvalitu (plné FPS a rozlišení mapy) a počká na dokreslení mapy; vrací, zda stránka běží v testovacím módu. */
export async function boost(page) {
  return page.evaluate(async () => {
    const t = window.__e1936 && window.__e1936.test;
    if (!t || !t.active) return false;
    await t.boost();
    return true;
  }).catch(() => false);
}

/** Vrátí testovací kvalitu po `boost`. */
export async function restore(page) {
  await page.evaluate(() => { const t = window.__e1936 && window.__e1936.test; if (t) t.restore(); }).catch(() => {});
}

/** Snímek obrazovky v plné kvalitě: na chvíli zvedne FPS a rozlišení mapy, počká na dokreslení, vyfotí a vrátí testovací kvalitu. */
export async function shot(page, opts = {}) {
  const boosted = await boost(page);
  try {
    return await page.screenshot(opts);
  } finally {
    if (boosted) await restore(page);
  }
}

/** Provede `fn` v plné kvalitě (např. měření rychlosti kreslení, které má odpovídat běžné hře). */
export async function withFullQuality(page, fn) {
  const boosted = await boost(page);
  try {
    return await fn();
  } finally {
    if (boosted) await restore(page);
  }
}
