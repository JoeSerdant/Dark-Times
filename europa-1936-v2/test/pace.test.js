// O2: tempo a rozlišení kreslení – testovací mód (?test), volba Výkon, brána snímků, rozpočet enginu a dočasně plná kvalita pro snímky obrazovky.
import { describe, it, expect, afterEach } from 'vitest';
import fs from 'node:fs';
import {
  parseTestMode, frameGate, budgetScale, pace, setTestMode, testMode, setPerfPref, perfPref, boostPace, onPace, testApi,
  PERF_OPTS, PERF_PRESETS, TEST_DEFAULT, RESTORE_MS,
} from '../src/ui/pace.js';
import { MapController } from '../src/ui/map/controller.js';

const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

afterEach(() => { setTestMode(null); setPerfPref('full'); });

describe('testovací mód z adresy', () => {
  it('bez `test` není, výchozí 10 snímků a poloviční rozlišení, hodnoty se omezí', () => {
    expect(parseTestMode('')).toBe(null);
    expect(parseTestMode('?debug=1')).toBe(null);
    expect(parseTestMode('?test=0')).toBe(null);
    expect(parseTestMode('?test')).toEqual(TEST_DEFAULT);
    expect(parseTestMode('?debug=1&test=1')).toEqual({ fps: 10, res: 0.5 });
    expect(parseTestMode('?test&fps=30&res=0.75')).toEqual({ fps: 30, res: 0.75 });
    expect(parseTestMode('?test&fps=0')).toEqual({ fps: 0, res: 0.5 });          // 0 = bez omezení
    expect(parseTestMode('?test&fps=2&res=0.1')).toEqual({ fps: 5, res: 0.25 });
    expect(parseTestMode('?test&fps=500&res=3')).toEqual({ fps: 120, res: 1 });
    expect(parseTestMode('?test&fps=abc&res=')).toEqual(TEST_DEFAULT);
  });
});

describe('brána snímků a rozpočet enginu', () => {
  const count = (fps, hz = 60, secs = 1) => {
    const gate = frameGate(() => fps);
    let n = 0;
    for (let i = 0; i < hz * secs; i++) if (gate(i * (1000 / hz))) n++;
    return n;
  };
  it('propustí nejvýš `fps` snímků za sekundu; bez omezení a při 60 snímcích na 60 Hz každý', () => {
    expect(count(0)).toBe(60);
    expect(count(60)).toBe(60);
    expect(count(30)).toBe(30);
    expect(count(20)).toBe(20);
    expect(count(10)).toBe(10);
    expect(count(30, 144)).toBeLessThanOrEqual(31);
    expect(count(30, 144)).toBeGreaterThanOrEqual(28);
  });
  it('při omezení snímků dostane engine úměrně delší rozpočet (stejný podíl času jako při 60 snímcích)', () => {
    expect(budgetScale(0)).toBe(1);
    expect(budgetScale(60)).toBe(1);
    expect(budgetScale(120)).toBe(1);
    expect(budgetScale(30)).toBe(2);
    expect(budgetScale(10)).toBe(6);
  });
});

describe('platné tempo: volba Výkon, testovací mód, dočasně plná kvalita', () => {
  it('volba Výkon má tři stupně; testovací mód má přednost; zvýšení kvality vždy plné', () => {
    expect(PERF_OPTS.map(([id]) => id)).toEqual(['full', 'eco', 'low']);
    expect(pace()).toEqual(PERF_PRESETS.full);
    let calls = 0;
    const off = onPace(() => calls++);
    setPerfPref('eco');
    expect(perfPref()).toBe('eco');
    expect(pace()).toEqual({ fps: 30, res: 0.75 });
    setPerfPref('nesmysl');
    expect(perfPref()).toBe('eco');
    setTestMode({ fps: 10, res: 0.5 });
    expect(testMode()).toEqual({ fps: 10, res: 0.5 });
    expect(pace()).toEqual({ fps: 10, res: 0.5 });
    boostPace(true); boostPace(true);
    expect(pace()).toEqual(PERF_PRESETS.full);
    boostPace(false);
    expect(pace()).toEqual(PERF_PRESETS.full);   // vnořené zvýšení
    boostPace(false); boostPace(false);           // víc vrácení než zvýšení nevadí
    expect(pace()).toEqual({ fps: 10, res: 0.5 });
    off();
    expect(calls).toBe(7);
  });

  it('ladicí rozhraní: boost počká na dokreslení, restore vrátí kvalitu po chvíli a další boost návrat zruší', async () => {
    setTestMode({ fps: 10, res: 0.5 });
    const timers = new Map();
    let id = 0, drawn = 0;
    const api = testApi(async () => { drawn++; }, { set: (f, ms) => { timers.set(++id, { f, ms }); return id; }, clear: (k) => timers.delete(k) });
    expect(api.active).toBe(true);
    expect(await api.boost()).toEqual(PERF_PRESETS.full);
    expect(drawn).toBe(1);
    api.restore();
    expect(api.boosted).toBe(true);
    expect([...timers.values()][0].ms).toBe(RESTORE_MS);
    await api.boost();                       // další snímek krátce po sobě: návrat se zruší, kvalita zůstane
    expect(timers.size).toBe(0);
    expect(api.pace).toEqual(PERF_PRESETS.full);
    api.restore();
    [...timers.values()][0].f();             // uplynul čas klidu
    expect(api.boosted).toBe(false);
    expect(api.pace).toEqual({ fps: 10, res: 0.5 });
    await api.boost();
    api.restore(0);                          // hned
    expect(api.pace).toEqual({ fps: 10, res: 0.5 });
    expect(api.restore()).toEqual({ fps: 10, res: 0.5 });   // bez zvýšení nic nedělá
  });
});

describe('řadič mapy', () => {
  it('rozlišení mapy = hustota pixelů × podíl z tempa', () => {
    const c = new MapController();
    c.resize(1000, 600, 2);
    expect(c.dpr).toBe(2);
    setTestMode({ fps: 10, res: 0.5 });
    c.applyPace();
    expect(c.dpr).toBe(1);
    c.resize(1000, 600, 3);   // hustota nad 2 se omezí
    expect(c.dpr).toBe(1);
    setTestMode(null);
    c.applyPace();
    expect(c.dpr).toBe(2);
  });

  it('den a noc: hodina, která přišla během omezení překreslení, se dokreslí později (i po zastavení času)', () => {
    const c = new MapController();
    let draws = 0;
    c.renderer = { game: null, setGame(g) { this.game = g; }, options: { daynight: true }, showUnits: false, pending: 0, draw() { draws++; } };
    const g0 = { tick: 100, stateOwner: [], player: null, ctrl: [], mil: {}, nav: {}, air: {} };
    c.setGame(g0);
    const t0 = performance.now();
    c.step(t0);
    expect(draws).toBe(1);
    c.setGame({ ...g0, tick: 101 });        // hned po překreslení (O2: každé překreslení posune i interval noci) – jen se poznamená
    c.step(t0 + 50);
    expect(draws).toBe(1);
    c.step(t0 + 200);
    expect(draws).toBe(2);
    expect(c.renderer.game.tick).toBe(101);
    c.setGame({ ...g0, tick: 102 });
    c.step(c.nightAt + 50);
    expect(draws).toBe(2);
    c.step(c.nightAt + 200);
    expect(draws).toBe(3);
    expect(c.renderer.game.tick).toBe(102);
    c.step(c.nightAt + 400);
    expect(draws).toBe(3);                  // dál už nic nečeká
  });

  it('O2: každé překreslení (i kamerou) splní čekající změnu jednotek – žádné druhé překreslení hned po něm', () => {
    const c = new MapController();
    let draws = 0;
    c.renderer = { game: null, setGame(g) { this.game = g; }, options: { daynight: false }, showUnits: true, pending: 0, draw() { draws++; } };
    const g0 = { tick: 100, stateOwner: [], player: null, ctrl: [], mil: { divs: [], battles: [], wars: [] }, nav: { fleets: [] }, air: { wings: [] } };
    c.setGame(g0);
    const t0 = performance.now();
    c.step(t0);
    expect(draws).toBe(1);
    c.setGame({ ...g0, tick: 101, mil: { ...g0.mil, divs: [null] } });   // pohyb jednotek těsně po překreslení – počká
    expect(c.gameDue).toBe(true);
    c.requestDraw();                        // posun kamery překreslí hned (s aktuálním stavem)
    c.step(t0 + 30);
    expect(draws).toBe(2);
    expect(c.gameDue).toBe(false);
    c.step(t0 + 150);                       // dřív by tu přišlo zbytečné druhé překreslení
    expect(draws).toBe(2);
  });
});

describe('nástroje a nabídka', () => {
  it('smoke a měření v prohlížeči používají testovací mód a snímky v plné kvalitě; nabídka má volbu Výkon', () => {
    const smoke = read('tools/smoke.mjs');
    expect(smoke).toMatch(/from '\.\/testmode\.mjs'/);
    expect(smoke).toMatch(/shotOf\(page/);
    expect(smoke).not.toMatch(/page\.screenshot\(/);
    expect(read('tools/perf-browser.mjs')).toMatch(/testUrl\(/);
    const tm = read('tools/testmode.mjs');
    expect(tm).toMatch(/t\.boost\(\)/);
    expect(tm).toMatch(/searchParams\.set\('test'/);
    expect(read('src/ui/hud/GameMenu.jsx')).toMatch(/Výkon: \{PERF_OPTS/);
    expect(read('src/main.jsx')).toMatch(/testMode\(\) \|\|/);
    expect(read('src/ui/music.js')).toMatch(/testMode\(\)\) return/);
  });
});
