import { useUi, setUi } from '../store.js';
import { getWorld } from '../../engine/index.js';
import { FOCUS_BY_ID } from '../../data/nat/focuses.js';
import { TECHS } from '../../data/research/techs.js';
import { DECISIONS } from '../../data/nat/decisions.js';
import { EVENTS } from '../../data/nat/events.js';
import { VERSION_LABEL } from '../../version.js';
import { fmtNum } from '../format.js';

/** Obsah hry v číslech (počítá se z dat, takže sedí i po dalších úpravách). */
export function contentStats(w = getWorld()) {
  return [
    ['zemí', w.owners.length - 1],
    ['provincií', w.L],
    ['států', w.states.length],
    ['národních cílů', Object.keys(FOCUS_BY_ID).length],
    ['technologií', Object.keys(TECHS).length],
    ['rozhodnutí', DECISIONS.length],
    ['událostí', EVENTS.length],
  ];
}

/** Zdroje a licence (vše, co hra používá a není náš vlastní kód nebo obsah). */
export const CREDITS = [
  ['Mapa', 'Hranice, pobřeží, řeky a jezera vycházejí z veřejných geodat Natural Earth (naturalearthdata.com, volné dílo). Hranice roku 1936, provincie, státy, terén a zásobování jsou vlastní úprava.'],
  ['Písma', 'Jost a Barlow Semi Condensed – SIL Open Font License 1.1 (balíčky Fontsource).'],
  ['Knihovny', 'React a Vite – licence MIT.'],
  ['Zvuk a hudba', 'Syntetizují se přímo v prohlížeči (Web Audio) – žádné nahrávky.'],
  ['Obsah', 'Kód, texty, ikony, vlajky, národní cíle, události i čísla jsou vlastní. Historické osobnosti vystupují jen jménem, jejich vlastnosti ve hře jsou smyšlené.'],
  ['Upozornění', 'Fanouškovská hra inspirovaná žánrem velkých strategií; není spojena s autory ani vydavateli jiných her. Hra zobrazuje válku let 1936–1945 bez oslavy jakékoli ideologie.'],
];

export const setAbout = (v) => setUi({ aboutOpen: !!v });

/** Okno O hře: verze, obsah v číslech, zdroje a licence, odkaz na verzi lite. */
export function AboutDialog() {
  const open = useUi((s) => s.aboutOpen);
  if (!open) return null;
  return (
    <div className="scrim" onClick={() => setAbout(false)}>
      <div className="panel dialog wide about" role="dialog" aria-label="O hře" onClick={(e) => e.stopPropagation()}>
        <h2>O hře</h2>
        <p className="about-lead"><b>Dark Times</b> – velká strategie 1936–1945 na celém světě. Povedete stát od ledna 1936: armády a fronty,
          průmysl, výzkum, politiku, diplomacii, námořnictvo i letectvo. Hra běží celá v prohlížeči a po prvním načtení i bez internetu.</p>
        <ul className="about-stats" aria-label="Obsah hry">
          {contentStats().map(([what, n]) => <li key={what}><b>{fmtNum(n, 0)}</b><span>{what}</span></li>)}
        </ul>
        <dl className="about-credits">
          {CREDITS.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
        <p className="muted about-lite">Na telefonu a tabletu hrajte zjednodušenou verzi <a href="./lite.html">Dark Times lite</a>.</p>
        <p className="muted about-ver">{VERSION_LABEL}</p>
        <button className="btn primary" onClick={() => setAbout(false)}>Zavřít</button>
      </div>
    </div>
  );
}
