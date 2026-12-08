import { useEffect } from 'react';
import { useUi, uiStore, gameStore } from './ui/store.js';
import { play } from './ui/sound.js';
import { initMusic, moodOf } from './ui/music.js';
import { getWorld, hasWar } from './engine/index.js';
import { MapView } from './ui/map/MapView.jsx';
import { MainMenu } from './ui/menu/MainMenu.jsx';
import { CountrySelect } from './ui/menu/CountrySelect.jsx';
import { Hud } from './ui/hud/Hud.jsx';
import { Tooltip } from './ui/hud/Tooltip.jsx';
import { Help } from './ui/common/Help.jsx';
import { SaveDialog } from './ui/saves/SaveDialog.jsx';
import { CrashDialog } from './ui/common/Crash.jsx';
import { AboutDialog } from './ui/menu/About.jsx';
import { useGameLoop, useHotkeys } from './ui/hooks.js';
import { openBattle, mapClick, contextClick, clickCounter, clickFleet, boxSelect, pickCountry, ownerTagAt } from './ui/actions.js';

/** Kořen aplikace: jedno trvalé plátno mapy a nad ním obrazovka podle `screen` (menu / výběr země / hra). */
export default function App() {
  const screen = useUi((s) => s.screen);
  useGameLoop(screen === 'game');
  useHotkeys();
  useEffect(() => initMusic(() => {   // 1.0: hudba – nálada podle obrazovky a toho, zda hráč válčí
    const g = gameStore.getState(), me = g && g.player ? getWorld().ownerIdx[g.player] : 0;
    return moodOf(uiStore.getState().screen, g, !!me && hasWar(g.mil, me));
  }), []);
  useEffect(() => {
    // zvuk kliknutí na tlačítka a záložky (delegace; zvuk se spustí až po první akci uživatele)
    const down = (e) => {
      const b = e.target.closest && e.target.closest('button:not(:disabled), [role="tab"]');
      if (b) play(b.closest('.menubar, .side-tabs, .ind-tabs') ? 'tab' : 'click');
    };
    document.addEventListener('pointerdown', down);
    return () => document.removeEventListener('pointerdown', down);
  }, []);

  const inGame = screen === 'game';
  const onPick = (l, mods) => {
    if (inGame) mapClick(l, mods);
    else if (screen === 'select') { const tag = ownerTagAt(l); if (tag) pickCountry(tag); }
  };

  return (
    <div className={`app screen-${screen}`}>
      <MapView interactive={screen !== 'menu'} units={inGame} onPick={onPick} onCounter={inGame ? clickCounter : undefined} onFleet={inGame ? clickFleet : undefined} onBox={inGame ? boxSelect : undefined} onContext={inGame ? contextClick : undefined} onBattle={inGame ? openBattle : undefined} />
      {screen === 'menu' && <MainMenu />}
      {screen === 'select' && <CountrySelect />}
      {screen === 'game' && <Hud />}
      {screen !== 'menu' && <Tooltip />}
      <Help />
      <SaveDialog />
      <AboutDialog />
      <CrashDialog />
    </div>
  );
}
