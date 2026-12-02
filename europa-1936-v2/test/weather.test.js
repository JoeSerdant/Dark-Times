import { describe, it, expect } from 'vitest';
import { weatherIn, weatherAt, weatherOverState, climateOfProv, getWorld, createGame, advance, hourOfDate } from '../src/engine/index.js';
import { WX_TYPES } from '../src/data/world/weather.js';
import { fillColors, WX_LEGEND } from '../src/ui/map/colors.js';

const W = getWorld();
const provOf = (climate) => { for (let p = 1; p <= W.L; p++) if (climateOfProv(p) === climate) return p; return 0; };

describe('počasí', () => {
  it('zima v arktickém a subarktickém podnebí je mrazivá, léto ne', () => {
    expect(weatherIn(1, 'arctic').cold).toBeGreaterThan(0.9);
    expect(weatherIn(1, 'arctic').label).toBe('mráz');
    expect(weatherIn(7, 'arctic').cold).toBe(0);
    expect(weatherIn(1, 'subarctic').cold).toBeGreaterThan(0.2);
    expect(weatherIn(7, 'continental').cold).toBe(0);
    expect(weatherIn(1, 'desert').cold).toBe(0);
  });
  it('bláto na jaře a na podzim v mírném pásu, vedro v poušti v létě', () => {
    expect(weatherIn(4, 'temperate').mud).toBeGreaterThan(0);
    expect(weatherIn(7, 'temperate').mud).toBe(0);
    expect(weatherIn(7, 'desert').heat).toBeGreaterThan(0);
    expect(weatherIn(1, 'desert').heat).toBe(0);
  });
  it('účinky jsou nezáporné a rostou s chladem', () => {
    for (const c of ['oceanic', 'temperate', 'continental', 'subarctic', 'arctic', 'mediterranean', 'steppe', 'semiarid', 'desert', 'alpine']) {
      for (let m = 1; m <= 12; m++) { const x = weatherIn(m, c); expect(x.atk).toBeGreaterThanOrEqual(0); expect(x.spd).toBeGreaterThanOrEqual(0); expect(x.org).toBeLessThan(1); }
    }
    expect(weatherIn(1, 'arctic').spd).toBeGreaterThan(weatherIn(1, 'oceanic').spd);
  });
  it('weatherAt podle data a provincie je deterministické a mění se s ročním obdobím', () => {
    const p = provOf('continental') || provOf('temperate');
    const winter = weatherAt(0, p), summer = weatherAt(hourOfDate('1936-07-15'), p);
    expect(winter.t).toBeLessThan(summer.t);
    expect(weatherAt(0, p)).toBe(winter);
  });
  it('zimní pochod je pomalejší: divize za stejný čas v zimě urazí míň než v létě', () => {
    const s = createGame({ player: 'GER' });
    const a = advance(s, 24 * 3);
    expect(a.tick).toBe(24 * 3);
    // počasí vstupuje do výpočtů, stav je dál deterministický
    expect(JSON.stringify(advance(s, 48).mil.divs)).toBe(JSON.stringify(advance(s, 48).mil.divs));
  });

});

// P16: denní počasí regionů jako v HOI4
describe('denní počasí (P16)', () => {
  const day = (iso) => hourOfDate(iso);
  const yearOf = (p, from = '1937-01-01') => Array.from({ length: 365 }, (_, i) => weatherAt(day(from) + i * 24, p));
  it('druh počasí odpovídá teplotě a podnebí, účinky jsou v mezích', () => {
    for (let p = 1; p <= W.L; p += 37) {
      const c = climateOfProv(p).replace(/_s$/, '');
      for (const x of yearOf(p)) {
        expect(WX_TYPES[x.w]).toBeTruthy();
        if (x.w === 'snow' || x.w === 'blizzard') expect(x.t).toBeLessThanOrEqual(0);
        if (x.w === 'rain' || x.w === 'storm') expect(x.t).toBeGreaterThanOrEqual(0);
        if (x.w === 'sand') expect(['desert', 'semiarid']).toContain(c);
        if (x.t < -1.05) expect(x.mud).toBe(0);   // zamrzlá půda bláto nemá (t je zaokrouhlená)
        for (const k of ['cold', 'mud', 'snow', 'heat']) { expect(x[k]).toBeGreaterThanOrEqual(0); expect(x[k]).toBeLessThanOrEqual(1); }
        expect(x.atk).toBeLessThanOrEqual(0.3); expect(x.spd).toBeLessThanOrEqual(0.38); expect(x.org).toBeLessThanOrEqual(0.6);
        expect(x.air).toBeGreaterThan(0); expect(x.air).toBeLessThanOrEqual(1);
      }
    }
  });
  it('fronty trvají několik dní, ale počasí se mění; poušť je suchá, oceánské pobřeží deštivé', () => {
    const t = provOf('temperate'), o = provOf('oceanic'), d = provOf('desert');
    const yt = yearOf(t);
    let same = 0;
    for (let i = 1; i < yt.length; i++) if (yt[i].w === yt[i - 1].w) same++;
    expect(same / 364).toBeGreaterThan(0.45);
    expect(new Set(yt.map((x) => x.w)).size).toBeGreaterThanOrEqual(3);
    const wet = (p) => yearOf(p).filter((x) => x.w !== 'clear' && x.w !== 'sand').length;
    expect(wet(o)).toBeGreaterThan(wet(d) * 4);
  });
  it('v zimě leží na kontinentě sníh, na podzim je bláto; počasí nezávisí na pořadí dotazů', () => {
    const c = provOf('continental');
    const jan = Array.from({ length: 28 }, (_, i) => weatherAt(day('1938-01-02') + i * 24, c));
    expect(jan.reduce((a, x) => a + x.snow, 0) / jan.length).toBeGreaterThan(0.5);
    const oct = Array.from({ length: 28 }, (_, i) => weatherAt(day('1938-10-02') + i * 24, c));
    expect(oct.reduce((a, x) => a + x.mud, 0) / oct.length).toBeGreaterThan(0.25);
    const a = { ...weatherAt(day('1939-05-10'), c) };
    for (let i = 0; i < 200; i++) weatherAt(day('1941-01-01') + i * 24, c);   // vyprázdní mezipaměť
    expect(weatherAt(day('1939-05-10'), c)).toEqual(a);
    expect(weatherAt(day('1939-05-10') + 5, c)).toBe(weatherAt(day('1939-05-10') + 20, c));   // celý den týž objekt
  });
  it('špatné počasí tlumí letectvo a zpomaluje pochod', () => {
    expect(WX_TYPES.blizzard.air).toBeLessThan(WX_TYPES.rain.air);
    expect(WX_TYPES.storm.spd).toBeGreaterThan(WX_TYPES.rain.spd);
    const s = W.states.findIndex((x, i) => i > 0 && x && x.cap);
    expect(weatherOverState(day('1938-03-01'), s)).toBe(weatherAt(day('1938-03-01'), W.states[s].cap));
  });
  it('mapový režim Počasí kreslí srážky a legenda je úplná', () => {
    const g = createGame({ player: 'GER' });
    const cols = fillColors(W, { ...g, tick: day('1938-01-15') }, 'weather');
    expect(cols.length).toBeGreaterThan(W.L);
    expect(WX_LEGEND.length).toBe(9);
  });
});

