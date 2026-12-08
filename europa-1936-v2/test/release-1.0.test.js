// Verze 1.0: instalace a hra bez internetu (manifesty, ikony, service worker), ochrana proti pádu, okno O hře,
// upozornění na telefonu, hudba a označení verze – plná hra i Dark Times lite.
import { describe, it, expect, vi, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, getWorld } from '../src/engine/index.js';
import { gameStore, uiStore, setUi } from '../src/ui/store.js';
import { describeError, reportCrash, clearCrash, crashReport, watchGlobalErrors, rescueSave, RESCUE_SLOT } from '../src/ui/crash.js';
import { SLOTS, slotName } from '../src/ui/saves.js';
import { isPage, respond } from '../src/pwa/sw.js';
import { registerSW } from '../src/pwa/register.js';
import { swSource } from '../vite.config.js';
import { REQUIRED, checkInputs, localRefs } from '../check-build.mjs';
import { midiFreq, CHORDS, MOODS, moodOf, melodyNotes, musicOn, musicVolume, setMusic, setMusicVolume, initMusic } from '../src/ui/music.js';
import { contentStats, CREDITS } from '../src/ui/menu/About.jsx';
import { isPhone } from '../src/ui/menu/MainMenu.jsx';
import { VERSION_LABEL } from '../src/version.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
/** Rozměry PNG z hlavičky IHDR. */
const pngSize = (rel) => { const b = fs.readFileSync(path.join(ROOT, rel)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('verze 1.0', () => {
  it('označení verze a balíček', () => {
    expect(VERSION_LABEL).toMatch(/Verze 1\.0\b/);
    expect(JSON.parse(read('package.json')).version).toMatch(/^1\.0\.\d+$/);
    expect(read('public/lite.html')).toMatch(/const LITE_VERSION='1\.0'/);
  });
});

describe('instalace: manifesty a ikony', () => {
  for (const [file, start] of [['public/manifest.webmanifest', './'], ['public/lite.webmanifest', './lite.html']]) {
    it(`${file} je platný a všechny ikony existují ve správné velikosti`, () => {
      const m = JSON.parse(read(file));
      expect(m.name).toMatch(/^Dark Times/);
      expect(m.start_url).toBe(start);
      expect(m.display).toBe('standalone');
      expect(m.icons.some((i) => i.purpose === 'maskable')).toBe(true);
      for (const icon of m.icons) {
        const rel = `public/${icon.src.replace(/^\.\//, '')}`;
        expect(fs.existsSync(path.join(ROOT, rel)), rel).toBe(true);
        if (icon.type === 'image/png') expect(pngSize(rel).join('x'), rel).toBe(icon.sizes);
      }
    });
  }
  it('stránky odkazují na manifest, ikonu pro iPhone a načítací obrazovku', () => {
    const html = read('index.html');
    expect(localRefs(html)).toEqual(expect.arrayContaining(['manifest.webmanifest', 'icon-192.png', 'apple-touch-icon.png']));
    expect(html).toMatch(/class="boot"/);
    expect(pngSize('public/apple-touch-icon.png')).toEqual([180, 180]);
    const lite = read('public/lite.html');
    expect(lite).toMatch(/rel="manifest" href="lite\.webmanifest"/);
    expect(lite).toMatch(/id="mFull" href="\.\/"/);   // odkaz z lite na plnou hru
  });
});

describe('build: kontrola vstupů a service worker', () => {
  it('soubory z public/, na které odkazuje index.html, kontrola přijme; chybějící ohlásí', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'e1936-pub-'));
    try {
      const html = '<html><head><link rel="manifest" href="/manifest.webmanifest"></head><body><script type="module" src="/src/main.jsx"></script></body></html>';
      for (const rel of REQUIRED) {
        fs.mkdirSync(path.dirname(path.join(tmp, rel)), { recursive: true });
        fs.writeFileSync(path.join(tmp, rel), rel === 'index.html' ? html : 'x');
      }
      expect(checkInputs(tmp).problems.map((p) => p.file)).toEqual(['manifest.webmanifest']);
      fs.mkdirSync(path.join(tmp, 'public'));
      fs.writeFileSync(path.join(tmp, 'public/manifest.webmanifest'), '{}');
      expect(checkInputs(tmp).ok).toBe(true);
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
    expect(checkInputs(ROOT).ok).toBe(true);   // skutečný projekt
  });

  /** Spustí hotový service worker s podvrženým prostředím; vrací obsluhy událostí a co uložil / smazal. */
  function runSw(src, scope) {
    const on = {}, added = [], deleted = [], opened = new Set();
    const self = {
      addEventListener: (t, f) => { on[t] = f; }, skipWaiting: vi.fn(), clients: { claim: vi.fn() },
      location: { origin: 'https://hra.test' }, registration: { scope },
    };
    const caches = {
      open: async (name) => { opened.add(name); return { add: async (u) => { added.push(u); }, put: async () => {} }; },
      keys: async () => ['darktimes-full-old1', 'darktimes-full-abc123', 'darktimes-lite-old2', 'darktimes-lite-abc123', 'cizi-mezipamet'],
      delete: async (k) => { deleted.push(k); return true; },
      match: async () => undefined,
    };
    new Function('self', 'caches', 'fetch', src)(self, caches, () => Promise.reject(new Error('offline')));
    const run = (type) => new Promise((done) => on[type]({ waitUntil: (p) => p.then(done) }));
    return { on, self, added, deleted, opened, run };
  }

  it('hotový service worker je klasický skript: předem uloží soubory a smaže starou mezipaměť', async () => {
    const files = ['index.html', 'index-1a.js', 'jost.woff', 'jost.woff2', 'lite.html', 'lite.webmanifest', 'lite-192.png', 'icon-192.png'];
    const src = swSource(read('src/pwa/sw.js'), 'abc123', files);
    expect(src).not.toMatch(/^\s*(export|import)\s/m);
    expect(src).not.toMatch(/__VERSION__|__PRECACHE__/);
    const full = runSw(src, 'https://hra.test/');
    expect(Object.keys(full.on).sort()).toEqual(['activate', 'fetch', 'install']);
    await full.run('install');
    expect(full.added).toEqual(['./', './index-1a.js', './jost.woff2', './lite.html', './lite.webmanifest', './lite-192.png', './icon-192.png']);
    expect([...full.opened]).toEqual(['darktimes-full-abc123']);
    expect(full.self.skipWaiting).toHaveBeenCalled();
    await full.run('activate');
    expect(full.deleted).toEqual(['darktimes-full-old1']);   // mezipaměť lite nechá být
    // lite (vlastní registrace s rozsahem lite.html) si uloží jen svoje soubory, ne plnou hru
    const lite = runSw(src, 'https://hra.test/lite.html');
    await lite.run('install');
    expect(lite.added).toEqual(['./lite.html', './lite.webmanifest', './lite-192.png']);
    expect([...lite.opened]).toEqual(['darktimes-lite-abc123']);
    await lite.run('activate');
    expect(lite.deleted).toEqual(['darktimes-lite-old2']);
    expect(read('public/lite.html')).toMatch(/register\('\.\/sw\.js',\{scope:'\.\/lite\.html'\}\)/);
    const { on } = full;
    // cizí původ a jiné metody než GET jdou mimo service worker
    const respondWith = vi.fn();
    on.fetch({ request: { method: 'POST', url: 'https://hra.test/x' }, respondWith });
    on.fetch({ request: { method: 'GET', url: 'https://jinde.test/x.js' }, respondWith });
    expect(respondWith).not.toHaveBeenCalled();
  });

  it('stránky jdou ze sítě napřed (bez sítě z mezipaměti), ostatní soubory z mezipaměti napřed', async () => {
    expect(isPage({ mode: 'navigate' }, new URL('https://h.test/hra/'))).toBe(true);
    expect(isPage({ mode: 'cors' }, new URL('https://h.test/lite.html'))).toBe(true);
    expect(isPage({ mode: 'cors' }, new URL('https://h.test/manifest.webmanifest'))).toBe(true);
    expect(isPage({ mode: 'cors' }, new URL('https://h.test/index-1a.js'))).toBe(false);

    const store = new Map([['./', 'stránka hry'], ['./lite.html', 'stránka lite'], ['https://h.test/index-1a.js', 'skript z mezipaměti']]);
    const put = vi.fn(async () => {});
    vi.stubGlobal('caches', {
      match: async (req) => store.get(typeof req === 'string' ? req : req.url),
      open: async () => ({ put }),
    });
    const ok = { ok: true, type: 'basic', clone: () => 'kopie' };
    vi.stubGlobal('fetch', vi.fn(async () => ok));
    expect(await respond({ url: 'https://h.test/lite.html', mode: 'navigate' })).toBe(ok);   // online: ze sítě a uloží se
    await Promise.resolve();
    expect(put).toHaveBeenCalled();
    expect(await respond({ url: 'https://h.test/index-1a.js', mode: 'cors' })).toBe('skript z mezipaměti');
    expect(fetch).toHaveBeenCalledTimes(1);   // soubor z mezipaměti nejde na síť

    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
    expect(await respond({ url: 'https://h.test/lite.html?x=1', mode: 'navigate' })).toBe('stránka lite');
    expect(await respond({ url: 'https://h.test/', mode: 'navigate' })).toBe('stránka hry');
  });

  it('registrace jen na http(s) s podporou service workeru', () => {
    expect(registerSW(null)).toBe(false);
    const win = (protocol, sw = true, readyState = 'complete') => {
      const register = vi.fn(async () => ({}));
      const listeners = {};
      return {
        register, listeners,
        location: { protocol },
        document: { readyState },
        navigator: sw ? { serviceWorker: { register } } : {},
        addEventListener: (t, f) => { listeners[t] = f; },
      };
    };
    expect(registerSW(win('https:', false))).toBe(false);
    expect(registerSW(win('file:'))).toBe(false);
    const now = win('https:');
    expect(registerSW(now)).toBe(true);
    expect(now.register).toHaveBeenCalledWith('./sw.js');
    const later = win('http:', true, 'loading');
    expect(registerSW(later)).toBe(true);
    expect(later.register).not.toHaveBeenCalled();
    later.listeners.load();
    expect(later.register).toHaveBeenCalledWith('./sw.js');
  });
});

describe('ochrana proti pádu', () => {
  it('popis chyby a hlášení do schránky', () => {
    const d = describeError(new Error('rozbitá fronta'));
    expect(d.msg).toBe('rozbitá fronta');
    expect(d.stack.split('\n').length).toBeLessThanOrEqual(8);
    expect(describeError('text').msg).toBe('text');
    expect(describeError({ kod: 7 }).msg).toBe('{"kod":7}');
    const r = crashReport({ where: 'krok hry', msg: 'boom', stack: 'at x' }, VERSION_LABEL);
    expect(r.split('\n')).toEqual([`Dark Times ${VERSION_LABEL}`, 'Kde: krok hry', 'Chyba: boom', 'at x']);
  });

  it('pád zastaví hru a otevře jediné okno chyby', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    gameStore.setState({ ...createGame({ player: 'GER', aiLevel: 0 }), paused: false });
    setUi({ crash: null });
    expect(reportCrash(new Error('boom'), 'krok hry')).toBe(true);
    expect(uiStore.getState().crash).toMatchObject({ where: 'krok hry', msg: 'boom' });
    expect(gameStore.getState().paused).toBe(true);
    expect(reportCrash(new Error('další'))).toBe(false);   // okno už je otevřené
    expect(uiStore.getState().crash.msg).toBe('boom');
    clearCrash();
    expect(uiStore.getState().crash).toBe(null);
  });

  it('záchranný slot: jen pro uložení po chybě, bez rozehrané hry se nic neukládá', async () => {
    expect(SLOTS).toContain(RESCUE_SLOT);
    expect(slotName(RESCUE_SLOT)).toBe('Záchranné uložení');
    gameStore.setState(createGame({ player: null }));
    expect(await rescueSave(0)).toBe('Není co uložit – hra neběží.');
  });

  it('chyby mimo hru jen oznámí (nejvýš jednou za 20 s) a neškodné hlášky prohlížeče přeskočí', () => {
    const on = {}, off = [];
    const win = { addEventListener: (t, f) => { on[t] = f; }, removeEventListener: (t) => off.push(t) };
    const notify = vi.fn();
    let now = 1_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const stop = watchGlobalErrors(win, notify);
    on.error({ message: 'ResizeObserver loop completed with undelivered notifications.' });
    on.unhandledrejection({ reason: { name: 'AbortError', message: 'AbortError: zrušeno' } });
    expect(notify).not.toHaveBeenCalled();
    on.error({ error: new Error('chyba v okně') });
    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify.mock.calls[0][0]).toMatch(/chyba v okně.*uložte/);
    now += 5000;
    on.unhandledrejection({ reason: new Error('slib') });
    expect(notify).toHaveBeenCalledTimes(1);
    now += 20000;
    on.unhandledrejection({ reason: new Error('slib') });
    expect(notify).toHaveBeenCalledTimes(2);
    stop();
    expect(off.sort()).toEqual(['error', 'unhandledrejection']);
    expect(watchGlobalErrors(null, notify)()).toBeUndefined();
  });
});

describe('hudba', () => {
  it('ladění a akordy postupů', () => {
    expect(midiFreq(69)).toBe(440);
    expect(midiFreq(81)).toBeCloseTo(880);
    expect(midiFreq(57)).toBeCloseTo(220);
    for (const [name, m] of Object.entries(MOODS)) {
      expect(m.len, name).toBeGreaterThan(0);
      for (const prog of m.prog) for (const c of prog) expect(CHORDS[c], `${name}: ${c}`).toBeTruthy();
    }
    expect(MOODS.war.drums).toBe(true);
    expect(MOODS.peace.drums).toBe(false);
  });

  it('nálada podle obrazovky a války', () => {
    const g = { player: 'GER' };
    expect(moodOf('menu', g, true)).toBe('menu');
    expect(moodOf('game', { player: null }, false)).toBe('menu');
    expect(moodOf('game', g, false)).toBe('peace');
    expect(moodOf('game', g, true)).toBe('war');
  });

  it('melodie zůstává u tónů akordu (± průchodný tón)', () => {
    let s = 7;
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    for (const chord of Object.keys(CHORDS)) {
      for (let k = 0; k < 20; k++) {
        const notes = melodyNotes(chord, rnd);
        expect(notes.length).toBeGreaterThanOrEqual(2);
        expect(notes.length).toBeLessThanOrEqual(4);
        const tones = CHORDS[chord].pad.map((m) => m + 12);
        for (const n of notes) expect(tones.some((t) => Math.abs(t - n) <= 2), `${chord} ${n}`).toBe(true);
      }
    }
  });

  it('zapnutí a hlasitost; bez prohlížeče se hudba nespustí ani nespadne', () => {
    expect(musicOn()).toBe(true);
    expect(musicVolume()).toBe(0.5);
    setMusic(false);
    expect(musicOn()).toBe(false);
    setMusic(true);
    setMusicVolume(3);
    expect(musicVolume()).toBe(1);
    setMusicVolume('x');
    expect(musicVolume()).toBe(0);
    setMusicVolume(0.5);
    expect(initMusic(() => 'menu', null)()).toBeUndefined();
    const on = {}, off = [];
    const win = { addEventListener: (t, f) => { on[t] = f; }, removeEventListener: (t) => off.push(t), setInterval: vi.fn(), clearInterval: vi.fn() };
    const stop = initMusic(() => 'menu', win);
    expect(Object.keys(on).sort()).toEqual(['keydown', 'pointerdown']);
    expect(() => on.pointerdown()).not.toThrow();   // bez Web Audio se jen nic nestane
    expect(off.sort()).toEqual(['keydown', 'pointerdown']);
    expect(win.setInterval).not.toHaveBeenCalled();
    stop();
  });
});

describe('O hře a telefon', () => {
  it('obsah v číslech se počítá z dat', () => {
    const stats = Object.fromEntries(contentStats());
    const w = getWorld();
    expect(stats['zemí']).toBe(w.owners.length - 1);
    expect(stats['provincií']).toBe(w.L);
    for (const [what, n] of contentStats()) expect(Number.isInteger(n) && n > 0, what).toBe(true);
  });

  it('zdroje a licence', () => {
    const c = Object.fromEntries(CREDITS);
    expect(c.Mapa).toMatch(/Natural Earth/);
    expect(c['Písma']).toMatch(/Open Font License/);
    expect(c.Knihovny).toMatch(/MIT/);
    expect(c['Upozornění']).toMatch(/není spojena/);
  });

  it('telefon = dotyková obrazovka s kratší stranou pod 820 px (tablet ani počítač ne)', () => {
    const win = (coarse, w, h) => ({ matchMedia: () => ({ matches: coarse }), screen: { width: w, height: h } });
    expect(isPhone(win(true, 390, 844))).toBe(true);
    expect(isPhone(win(true, 844, 390))).toBe(true);
    expect(isPhone(win(true, 1024, 1366))).toBe(false);
    expect(isPhone(win(false, 390, 844))).toBe(false);
    expect(isPhone(null)).toBe(false);
    expect(isPhone({ matchMedia: () => { throw new Error('x'); } })).toBe(false);
  });
});
