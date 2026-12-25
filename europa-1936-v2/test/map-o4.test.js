// O4: rychlejší kreslení mapy – podklad z dlaždic (a mlhy) při stojící kameře, ořez stínových vrstev, předkreslené žetony.
// Node nemá Canvas: falešné plátno zaznamenává kreslení obrázků (`drawImage`). Shodu pixelů ověřuje prohlížeč (viz SPEC, O4).
import { describe, it, expect, beforeEach } from 'vitest';
import { getWorld } from '../src/engine/world.js';
import { buildGeometry } from '../src/ui/map/geometry.js';
import { MapRenderer } from '../src/ui/map/renderer.js';
import { createCamera, resizeCamera } from '../src/ui/map/camera.js';
import { activeCells } from '../src/ui/map/shade.js';
import { CounterSprites, counterLook } from '../src/ui/map/counters.js';

const W = getWorld();

function fakeDom() {
  const log = [];
  const mk = () => {
    const cv = { width: 0, height: 0 };
    const target = {
      measureText: (s) => ({ width: String(s).length * 50 }), createPattern: () => ({}), createLinearGradient: () => ({ addColorStop() {} }),
      getTransform: () => ({ a: 1 }),
      drawImage: (img) => { log.push({ into: cv, img }); },
    };
    const ctx = new Proxy(target, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
    cv.getContext = () => ctx;
    return cv;
  };
  globalThis.Path2D = class { moveTo() {} lineTo() {} closePath() {} };
  globalThis.document = { createElement: () => mk() };
  return { canvas: mk(), log };
}

describe('O4: podklad mapy při stojící kameře', () => {
  const geo = buildGeometry(W);
  let dom, r, cam;
  const frame = () => { const n = dom.log.length; r.draw(cam, 1); return dom.log.slice(n).filter((e) => e.into === dom.canvas); };
  beforeEach(() => {
    dom = fakeDom();
    r = new MapRenderer(dom.canvas, W, geo);
    cam = createCamera(W.frame.w, W.frame.h);
    resizeCamera(cam, 1280, 720);
    cam.zoom = 1; cam.x = 1100; cam.y = 900;
  });

  it('první snímek skládá dlaždice, druhý je uloží, další jen zkopíruje podklad', () => {
    const a = frame();
    expect(a.length).toBeGreaterThan(4);                       // dlaždice
    expect(r.bases.tiles.key).toBe('');                         // první snímek kamery se neukládá (mohla by se hýbat)
    frame();
    expect(r.bases.tiles.key).not.toBe('');
    const c = frame();
    expect(c).toHaveLength(1);                                  // jediné kreslení: uložený podklad
    expect(c[0].img).toBe(r.bases.tiles.canvas);
    expect(r.stats.baseHits).toBe(1);
  });

  it('posun kamery a zneplatnění dlaždic podklad nepoužijí; změněná provincie se dokreslí do plátna i podkladu', () => {
    frame(); frame();
    cam.x += 3;
    expect(frame().length).toBeGreaterThan(4);
    expect(r.bases.tiles.key).toBe('');                         // kamera se hýbe – nic se neukládá
    frame(); frame();
    expect(r.stats.baseHits).toBe(1);
    r.invalidate();
    expect(frame().length).toBeGreaterThan(4);
    frame();
    // změna okupace v jedné provincii ve výřezu: podklad platí dál, překreslí se jen okolí jedné dlaždice
    let p = 1;
    while (!(W.land[p] && W.land[p].c && Math.abs(W.land[p].c[0] - cam.x) < 200 && Math.abs(W.land[p].c[1] - cam.y) < 200)) p++;
    r.invalidateProvinces([p]);
    const n = dom.log.length;
    const f = frame();
    expect(f[0].img).toBe(r.bases.tiles.canvas);
    expect(r.stats.rendered).toBeGreaterThan(0);
    expect(r.stats.rendered).toBeLessThan(5);
    const intoBase = dom.log.slice(n).filter((e) => e.into === r.bases.tiles.canvas);
    expect(intoBase.length).toBeGreaterThan(0);                 // i do podkladu
    expect(frame()).toHaveLength(1);                            // pak zase jen kopie
  });

  it('změna velikosti plátna nebo hustoty pixelů podklad zneplatní', () => {
    frame(); frame(); frame();
    resizeCamera(cam, 1000, 700);
    expect(frame().length).toBeGreaterThan(1);
    frame();
    expect(frame()).toHaveLength(1);
    r.draw(cam, 2);
    expect(r.bases.tiles.canvas.width).toBe(1000);
  });
});

describe('O4: ořez stínových vrstev', () => {
  it('obdélník obsahuje všechny nenulové buňky ve výřezu (s okrajem), bez nich null', () => {
    const w = 50, h = 40, res = 8, a = new Uint8Array(w * h);
    expect(activeCells(a, w, h, [0, 0, 400, 320], res)).toBeNull();
    a[10 * w + 20] = 9; a[15 * w + 25] = 9;
    expect(activeCells(a, w, h, [0, 0, 400, 320], res)).toEqual([18, 8, 28, 18]);
    expect(activeCells(a, w, h, [300, 200, 400, 320], res)).toBeNull();           // nenulové buňky mimo výřez
    expect(activeCells(a, w, h, [210, 0, 400, 320], res)).toEqual([23, 13, 28, 18]); // jen buňka v dosahu výřezu (25, 15)
    a[0] = 1; a[w * h - 1] = 1;
    expect(activeCells(a, w, h, [-50, -50, 500, 500], res)).toEqual([0, 0, w, h]);   // u okraje se ořízne na mřížku
  });

  it('náhodné masky: mimo obdélník nejsou ve výřezu nenulové buňky ani jejich sousedé', () => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    for (let k = 0; k < 40; k++) {
      const w = 30 + Math.floor(rnd() * 30), h = 20 + Math.floor(rnd() * 30), res = 8, a = new Uint8Array(w * h);
      for (let i = 0; i < 6; i++) a[Math.floor(rnd() * w * h)] = 200;
      const view = [rnd() * w * res * 0.5, rnd() * h * res * 0.5, (0.5 + rnd() * 0.6) * w * res, (0.5 + rnd() * 0.6) * h * res];
      const r = activeCells(a, w, h, view, res);
      const vx0 = Math.floor(view[0] / res) - 1, vy0 = Math.floor(view[1] / res) - 1, vx1 = Math.ceil(view[2] / res) + 1, vy1 = Math.ceil(view[3] / res) + 1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (!a[y * w + x] || x < vx0 || x >= vx1 || y < vy0 || y >= vy1) continue;
        expect(r).not.toBeNull();
        expect(x - 1 >= r[0] || x - 1 < 0).toBe(true);
        expect(x + 2 <= r[2] || x + 2 > w).toBe(true);
        expect(y - 1 >= r[1] || y - 1 < 0).toBe(true);
        expect(y + 2 <= r[3] || y + 2 > h).toBe(true);
      }
    }
  });
});

describe('O4: předkreslené žetony', () => {
  it('stejná podoba se kreslí jednou, změna měřítka mezipaměť zahodí a snímek se kreslí přímo', () => {
    const dom = fakeDom();
    const sp = new CounterSprites();
    const ctx = dom.canvas.getContext('2d'), look = counterLook('#4a6b8a');
    const c = { cls: 'inf', n: 1, hp: 0.8, org: 0.5 };
    expect(sp.frame(1, 1)).toBe(false);                          // nové měřítko: tento snímek přímo
    expect(sp.frame(1, 1)).toBe(true);
    expect(sp.draw(ctx, c, 100, 100, look, 'own')).toBe(true);
    expect(sp.draw(ctx, { ...c, hp: 0.2, org: 0.9 }, 300, 140, look, 'own')).toBe(true);   // jiné ukazatele = stejný obrázek
    expect(sp.map.size).toBe(1);
    sp.draw(ctx, { ...c, n: 3, fight: true }, 300, 140, look, 'own');
    sp.draw(ctx, c, 300, 140, look, 'enemy');
    expect(sp.map.size).toBe(3);
    expect(sp.frame(1.05, 1)).toBe(false);
    expect(sp.map.size).toBe(0);
    expect(sp.frame(1.05, 1.5)).toBe(false);                     // necelá hustota pixelů – vždy přímo
  });
});
