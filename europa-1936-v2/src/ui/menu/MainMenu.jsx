import { useEffect, useState } from 'react';
import { mapController as mc } from '../map/controller.js';
import { goSelect, startGame, setHelp, openSaveDialog, INSETS } from '../actions.js';
import { VERSION_LABEL } from '../../version.js';
import { pxOf } from '../map/sun.js';
import { setAbout } from './About.jsx';
import { musicOn, setMusic } from '../music.js';

/** 1.0: telefon nebo malý tablet (dotyk a krátká strana obrazovky) – plná verze je pro počítač, nabídneme verzi lite. */
export function isPhone(win = typeof window === 'undefined' ? null : window) {
  try { return !!win && win.matchMedia('(pointer: coarse)').matches && Math.min(win.screen.width, win.screen.height) < 820; } catch { return false; }
}
const MOBILE_KEY = 'dt.mobileOk';
const mobileOk = () => { try { return sessionStorage.getItem(MOBILE_KEY) === '1'; } catch { return false; } };

// dva pohledy, mezi kterými se mapa v pozadí pomalu pohybuje (zbytek obrazovky zakrývá levý sloupec)
function startDrift() {
  mc.setInsets({ l: Math.round(mc.cam.w * 0.34), r: 0, t: 0, b: 0 });
  // W1: pohledy podle zeměpisných souřadnic (mapa celého světa): západní Evropa a Středomoří → východní Evropa a Blízký východ
  const box = (lo0, la0, lo1, la1) => { const [x0, y0] = pxOf(lo0, la0), [x1, y1] = pxOf(lo1, la1); return [x0, y0, x1, y1]; };
  const a = mc.viewForBox(box(-14, 64, 30, 34), 0, 1.3);
  const b = mc.viewForBox(box(5, 62, 50, 36), 0, 1.3);
  mc.startDrift([{ ...a, zoom: a.zoom * 1.06 }, { ...b, zoom: b.zoom * 1.18 }], 90000);
}

/** Hlavní menu: nad pomalu se pohybující mapou. */
export function MainMenu() {
  const phone = isPhone();
  const [stay, setStay] = useState(mobileOk);
  const [mus, setMus] = useState(musicOn());
  const keepFull = () => { try { sessionStorage.setItem(MOBILE_KEY, '1'); } catch { /* jen pro tuto návštěvu */ } setStay(true); };
  useEffect(() => {
    startDrift();
    const onResize = () => startDrift();
    window.addEventListener('resize', onResize);
    return () => { window.removeEventListener('resize', onResize); mc.stopDrift(); mc.setInsets(INSETS.menu); };
  }, []);
  return (
    <div className={`menu${phone ? ' menu-phone' : ''}`}>
      <div className="menu-col">
        <header className="cartouche">
          <h1>Dark Times</h1>
          <p>Velká strategie 1936–1945 na celém světě</p>
        </header>
        {phone && !stay ? (
          <aside className="menu-mobile" aria-label="Verze pro telefon">
            <b>Hrajete na telefonu nebo tabletu?</b>
            <p>Plná verze je dělaná pro počítač s myší a klávesnicí. Na dotykové obrazovce je pohodlnější Dark Times lite – fronty, výroba a dobývání na jedno klepnutí.</p>
            <a className="btn primary big" href="./lite.html">Hrát Dark Times lite</a>
            <button className="btn big" onClick={keepFull}>Pokračovat v plné verzi</button>
          </aside>
        ) : (
          <nav className="menu-buttons" aria-label="Hlavní menu">
            <button className="btn primary big" onClick={goSelect}>Nová hra</button>
            <button className="btn big" onClick={() => openSaveDialog('load')}>Načíst hru</button>
            <button className="btn big" onClick={() => startGame(null)}>Prohlížet mapu</button>
            <button className="btn big" onClick={() => setHelp(true)}>Ovládání</button>
            <a className="btn big menu-lite" href="./lite.html" title="Zjednodušená verze hry pro telefon a tablet (otevře se jako samostatná stránka)">Verze pro mobil</a>
            <button className="btn big" onClick={() => setAbout(true)}>O hře</button>
          </nav>
        )}
        <footer>
          <span>{VERSION_LABEL}</span>
          <button className="menu-music" aria-pressed={mus} onClick={() => { setMusic(!mus); setMus(!mus); }} title="Vlastní syntetizovaná hudba">Hudba: {mus ? 'zapnutá' : 'vypnutá'}</button>
        </footer>
      </div>
    </div>
  );
}
