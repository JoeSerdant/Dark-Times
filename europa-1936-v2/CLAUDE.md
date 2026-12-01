# Dark Times – pokyny pro Claude (zkráceno; podrobnosti systémů jsou v `SPEC.md`)

Hra ve stylu Hearts of Iron IV (React + Canvas), vlastní kód, mapa, texty a grafika. Jen pro počítač. Uživatel píše česky.

## Jak pracovat
- **Velké kroky**: zadání dělej v jedné dávce bez zastavování; jeden PR na dávku, pak merge (merge_method `merge`, přes `gh api`).
  Po merge: `git fetch origin main && git checkout -B claude/lucid-fermi-tdboqq origin/main && git push --force-with-lease -u origin claude/lucid-fermi-tdboqq`.
- Kontrola před PR: `npx vitest run`; smoke `URL=http://localhost:5179/ node tools/smoke.mjs 1920 1080` a `1366 768` (po změně rozložení i `1280 720`, `2560 1440`; dev server `npx vite --port 5179 --strictPort`; po smoke vrať `tools/preview`).
- Změna enginu, AI, hospodářství nebo cílů = simulace `SEED=7|42|99 npm run sim -- milestones` (+ `SEED=7 HIST=0`), výsledky v `sim/out/`. Musí sedět: Polsko 9/1939, Francie 22. 6. 1940, Indočína 2. 10. 1940, Barbarossa 22. 6. 1941, Itálie 27. 8. 1943, Německo 8. 5. 1945, Japonsko 15. 8. 1945.
- Při změně verze uprav `src/version.js`; změna tvaru stavu = `GAME_VERSION` v `engine/game.js` + `validateState`.
- Hlášení uživateli krátce česky, jeden doporučený další krok. Nejasné designové rozhodnutí = zeptat se.

## Pevná pravidla
1. `src/engine/` je čistá logika: bez Reactu/DOM, bez `Math.random`/`Date.now`; náhoda jen `rng.js` nebo hash `rand01`, čas jen `state.tick` (1 tick = 1 h).
2. Stav = jeden serializovatelný JSON; příkazy `(state, …) → state`, neplatný vstup vrací tentýž objekt. Svět je neměnný, do stavu se nekopíruje.
3. Obsah (jednotky, technologie, cíle, události, poradci, rozhodnutí) jsou data v `src/data/`, ne podmínky v kódu.
4. `src/data/world.json` je generovaný (`npm run world`), needituj ručně.
5. Texty a komentáře česky, identifikátory bez diakritiky.
6. AI volá stejné příkazy jako hráč, nesahá do stavu napřímo, nespotřebovává `state.rng`. Engine má AI vypnutou (`aiLevel` 0), testy AI ji zapínají.
7. Historie se **nevyvažuje**: odchylku řeš kolejí v `HIST_STRATEGIES` (`holdout`, `defend`, `push`, `armistice`…), ne laděním čísel; koleje se nedotknou hráčovy země.
8. Z HOI4 se nikdy nekopíruje mapa, text, data ani obrázek (ani z repozitáře `darktimesefference`) – jen k pochopení mechanik. Jména historických osob smíš, vlastnosti a čísla jsou vlastní.
9. Vlajky: bez státních znaků; nikdy hákový kříž ani jeho obměny. Německo = válečná vlajka se železným křížem, SSSR = srp, kladivo a hvězda. Kreslí je jen `ui/common/Flag.jsx` z vrstev v datech.
10. Mapa se nekreslí z Reactu: `mapController` + `MapRenderer` (dlaždice, `invalidate()`); jednotky v `ui/map/units.js` (zjednodušení podle `unitLod`). Snímek 3–8 ms.
11. Selektory `useGame`/`useUi` vrací stabilní hodnoty (primitiva nebo existující objekty).
12. UI: graficky (karty, dlaždice, ikony, ukazatele), žádné `<select>` ani tabulky; ve stylech `var(--uvw)`/`var(--uvh)` místo `vw`/`vh`, zlomy přes `:root.uw-N`. Akce UI v `ui/actions.js`, klávesy v `ui/hooks.js`.
13. Build musí projít i na čisté kopii a dát plochý `dist/` (`assetsDir: ''`, `base: './'`); `check-build.mjs` zůstává v kořeni.

## Kde co je (jediné místo pro danou věc)
- Bonusy země: `polModsOf` (zákony, poradci, cíle, duchové, průběžný cíl, cíle bloku, vlastnost vůdce); rozpis v `ui/hud/breakdown.js` (`modSources`).
- Poradci: data `data/politics/advisors.js` + osobnosti `people.js` (`ADV_TRAITS`, `LEADER_TRAITS`); dostupnost jen `advBlock`/`advOptions`.
- Národní cíle: stromy v `data/nat/focuses*.js`; společná rozšíření všech zemí `pathRows`, `moreRows` (P2), `moreRows3`/`altDeepRows` (P3), `moreRows4` (P4, jen nevelmoci) připojená přes `grow` ve `focuses.js`; účinky jen typy z `nat/effects.js` (`applyOne`) + popis v `data/nat/describe.js`; boosty jen existujících technologií; polohu ve stromu počítá jen `focusLayout`.
- Rozhodnutí: data `DECISIONS`, podmínky jen v `decisionBlock`; formovatelné národy `data/nat/formables.js` (`form`, `countryTitle`, `formOf`); regionální události a rozhodnutí nevelmocí `data/nat/regions.js` (`regionOf`, `MINORS`); počáteční duchové nevelmocí `data/nat/spirits_minor.js`.
- Armáda `engine/army/` (čísla `ARMY`), průmysl `engine/industry/` (`IND`), výzkum `engine/research/`, politika `engine/politics/`, diplomacie `engine/dip/` (válka přes `startWar`, kapitulace přes `capitulate`), AI `engine/ai/` (strategie `decideStrategy`), námořnictvo `engine/nav/`, letectvo `engine/air/`, zásobování `army/supply.js` + `logistics.js`, mlha války `engine/fog.js`.
- Uložené hry: `engine/save.js` (`packGame`/`unpackGame`/`validateState`), úložiště `ui/saves.js`.
- Každý systém má vlastní test v `test/` (název podle systému); nová věc = test.
