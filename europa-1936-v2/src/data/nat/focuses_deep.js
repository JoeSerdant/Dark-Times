// P21: prohloubení voleb. Každá volba ve stromu (cíl, který vylučuje jiné cíle – `excl`) pokračuje vlastní cestou dolů:
// pod konec její větve se připojí řetěz dalších cílů. Kdo si něco vybere, má kam pokračovat.
//  • obecné volby (stejné ve všech stromech, `gen`): pokračování podle klíče volby (id bez předpony země) – GENERIC_DEEP,
//  • historická politická cesta (`path: 'hist'`): pokračování podle ideologie vlády na začátku hry – HIST_DEEP,
//  • vlastní volby zemí: pokračování podle id volby – NATIONAL_DEEP (focuses_deep_nat.js).
// Řetězy se připojují na konec stromu s nejnižší prioritou AI; historická AI je nebere dřív než dosavadní cíle
// (a pod historickou cestu nikdy, protože kořen cesty historická AI nevybírá). Vlastní obsah, názvy a čísla.
// Řádek řetězu: [název, dny, účinky, doplňky { info, mod }].
import { COUNTRIES } from '../countries.js';
import { NATIONAL_DEEP } from './focuses_deep_nat.js';

const F = (id, n, x, y, days, req, fx, extra = {}) => ({ id, n, x, y, days, req, fx, any: [], excl: [], mod: null, ai: 100, info: '', path: '', ...extra });
const civ = (n = 1) => ({ t: 'factory', k: 'civ', n });
const mil = (n = 1) => ({ t: 'factory', k: 'mil', n });
const stab = (v) => ({ t: 'stab', v });
const ws = (v) => ({ t: 'ws', v });
const pp = (v) => ({ t: 'pp', v });
const man = (v) => ({ t: 'man', v });
const infra = (n = 1) => ({ t: 'infra', n });
const stock = (eq, n) => ({ t: 'stock', eq, n });
const boost = (id, v = 0.3) => ({ t: 'boost', id, v });
const slot = (v = 0.25) => ({ t: 'boostslot', v });
const xp = (b, n = 20) => ({ t: 'xp', b, n });
const spirit = (id) => ({ t: 'spirit', id });
const bld = (k, n = 1) => ({ t: 'bld', k, n });
const party = (i, v) => ({ t: 'party', i, v });
const NAMES = { GER: 'Německo', ITA: 'Itálie', SOV: 'SSSR', ENG: 'Británie', FRA: 'Francie', USA: 'Spojené státy' };
const rel = (tag, v) => ({ t: 'rel', tag, nm: NAMES[tag] || tag, v });

/** Pokračování obecných voleb (klíč = id volby bez předpony země). */
export const GENERIC_DEEP = {
  // armáda (volba doktríny už má pod sebou tři cíle – přidávají se další tři)
  px_qual: [
    ['Elitní útvary', 49, [xp('land', 25), boost('inf_komando')], { info: 'Nejlepší vojáci do zvláštních praporů s vlastním výcvikem.' }],
    ['Sbor poddůstojníků z povolání', 35, [boost('sup_vys'), xp('land', 15)]],
    ['Armáda specialistů', 70, [spirit('k_specialiste')], { info: 'Každý voják ovládá víc než jednu zbraň; útvary vydrží víc a rychleji se vzpamatují.' }],
  ],
  px_mass: [
    ['Branné sbory v okresech', 35, [man(0.003), ws(0.02)]],
    ['Rychlokurzy pro záložníky', 49, [xp('land', 15), stock('pusky', 1000)]],
    ['Národ ve zbrani', 70, [man(0.004), ws(0.03)], { mod: { man: 0.03 }, info: 'Každý muž schopný služby zná svůj útvar a své místo.' }],
  ],
  px_mob: [
    ['Motorizované brigády', 49, [boost('mech'), stock('auta', 200)]],
    ['Rádiové velení', 35, [boost('tank_rad'), boost('sup_vys', 0.2)]],
    ['Hluboký průlom', 70, [spirit('k_hluboky_prulom')], { info: 'Rychlé svazky nezastaví po průlomu a jdou dál do týlu nepřítele.' }],
  ],
  // průmysl
  px_heavy: [
    ['Nové vysoké pece', 49, [boost('tez2')], { mod: { extract: 0.03 } }],
    ['Strojírenské kombináty', 70, [mil(), boost('ind_obr')]],
    ['Zbrojní arzenál národa', 70, [mil()], { mod: { prod: 0.03 } }],
  ],
  px_cons: [
    ['Obchodní domy', 35, [civ(), stab(0.02)]],
    ['Rádio do každé rodiny', 35, [stab(0.03), boost('el_radio', 0.2)]],
    ['Prosperující střední třída', 70, [civ()], { mod: { stab: 0.02, cons: -0.02 } }],
  ],
  px_res: [
    ['Geologické mapy', 35, [boost('tez2')]],
    ['Důlní železnice', 49, [infra(), boost('ind_mech')]],
    ['Vývoz rud', 49, [pp(30)], { mod: { extract: 0.04 } }],
  ],
  // zahraniční politika (volba bloku)
  px_neut: [
    ['Neutrální přístavy', 35, [pp(20), stab(0.02)]],
    ['Hlídky na hranicích', 35, [xp('land', 15), ws(0.02)]],
    ['Prostředník mezi mocnostmi', 49, [pp(40)], { mod: { stab: 0.02 } }],
    ['Nedotknutelná neutralita', 70, [stab(0.03), ws(0.03)], { mod: { ws: 0.02 }, info: 'Kdo by zemi napadl, narazí na odhodlaný odpor celého národa.' }],
  ],
  px_dem: [
    ['Kulturní dohody se Západem', 35, [rel('ENG', 10), rel('FRA', 10), stab(0.02)]],
    ['Půjčky z Londýna', 49, [civ(), rel('ENG', 10)]],
    ['Výměna důstojníků', 35, [xp('land', 15), rel('USA', 10)]],
    ['Smlouva o vzájemné pomoci', 70, [rel('ENG', 20), rel('USA', 15), ws(0.03)]],
  ],
  px_axis: [
    ['Obchod s Berlínem', 35, [civ(), rel('GER', 10)]],
    ['Italští instruktoři', 35, [xp('air', 15), rel('ITA', 10)]],
    ['Zbraně z Říše', 49, [stock('pusky', 1500), stock('dela', 60), rel('GER', 10)]],
    ['Pakt o spolupráci', 70, [rel('GER', 20), rel('ITA', 15), ws(0.03)]],
  ],
  px_com: [
    ['Poradci z Moskvy', 35, [xp('land', 15), rel('SOV', 10)]],
    ['Dodávky obilí a strojů', 49, [civ(), rel('SOV', 10)]],
    ['Licence na tanky', 49, [boost('ltank2'), boost('mtank', 0.2)]],
    ['Smlouva o přátelství', 70, [rel('SOV', 25), ws(0.03)]],
  ],
  // hospodářství
  p2_eco3a: [
    ['Plánovací úřad', 35, [boost('org2', 0.2), pp(20)]],
    ['Státní zbrojovky', 70, [mil()]],
    ['Pevné ceny', 35, [stab(0.02)], { mod: { prod: 0.02 } }],
    ['Řízená výroba', 70, [mil(), boost('org3', 0.2)]],
  ],
  p2_eco3b: [
    ['Burza a banky', 35, [pp(25)], { mod: { build: 0.02 } }],
    ['Soukromé stavební firmy', 49, [civ()]],
    ['Nízké daně', 35, [stab(0.03)]],
    ['Hospodářský rozmach', 70, [civ()], { mod: { build: 0.03 } }],
  ],
  // věda
  p2_sci3a: [
    ['Armádní zkušebny', 35, [boost('art_opt'), boost('art_rad', 0.2)]],
    ['Tajné laboratoře', 49, [slot(0.3)]],
    ['Zbraně budoucnosti', 49, [boost('rakety'), boost('el_radar')]],
    ['Vojenská akademie věd', 70, [boost('el_comp', 0.2)], { mod: { research: 0.03 } }],
  ],
  p2_sci3b: [
    ['Mezinárodní kongresy', 35, [boost('vyz2')]],
    ['Univerzitní laboratoře', 49, [boost('lab2')]],
    ['Výměna profesorů', 35, [slot(0.2), stab(0.01)]],
    ['Akademie svobodného bádání', 70, [boost('vyz3', 0.2)], { mod: { research: 0.04 } }],
  ],
  // pozemní vojsko
  p2_land3a: [
    ['Zákopy a zátarasy', 35, [boost('inf_zak', 0.4)]],
    ['Protitankové pásmo', 49, [boost('pdela3'), stock('pdela', 60)]],
    ['Pevnostní dělostřelectvo', 49, [stock('dela', 80), boost('dela3', 0.2)]],
    ['Obrana v pásmech', 70, [spirit('k_obrana_do_hloubky')], { info: 'Několik obranných pásem za sebou: průlom jednoho nic nerozhodne.' }],
  ],
  p2_land3b: [
    ['Úderné skupiny', 35, [boost('inf_komando')]],
    ['Palebný val', 49, [boost('art_rad'), stock('dela', 60)]],
    ['Doprovodné zbraně pěchoty', 35, [boost('inf_mino'), boost('inf_tez')]],
    ['Útok s podporou všech zbraní', 70, [spirit('k_utocna_doktrina')], { info: 'Pěchota, dělostřelectvo, tanky i letadla útočí podle jednoho plánu.' }],
  ],
  // letectvo
  p2_air2a: [
    ['Hlásná služba', 35, [boost('el_radar')]],
    ['Záchytné perutě', 49, [boost('sti3'), xp('air', 15)]],
    ['Noční stíhací perutě', 49, [boost('air_noc', 0.4)]],
    ['Štít nad městy', 70, [bld('aa'), xp('air', 20)]],
  ],
  p2_air2b: [
    ['Letečtí návodčí', 35, [boost('air_rad'), xp('air', 10)]],
    ['Útočné letouny', 49, [boost('bit3')]],
    ['Polní letiště u fronty', 35, [bld('afb')]],
    ['Vzdušná podpora útoku', 70, [boost('tac3'), xp('air', 20)]],
  ],
  // námořnictvo
  p2_sea2a: [
    ['Velké loděnice', 70, [bld('dok')]],
    ['Těžká lodní děla', 49, [boost('bb3')]],
    ['Pancéřové paluby', 49, [boost('nav_dmg'), boost('ca3', 0.2)]],
    ['Flotila na širém moři', 70, [xp('sea', 30), boost('nav_radar', 0.2)]],
  ],
  p2_sea2b: [
    ['Ponorkové základny', 49, [bld('nb')]],
    ['Ponorkové smečky', 35, [boost('ss3'), xp('sea', 15)]],
    ['Spolehlivá torpéda', 35, [boost('nav_torp')]],
    ['Válka proti obchodu', 70, [boost('ss4'), xp('sea', 20)]],
  ],
  // vnitřní politika
  p2_pol2a: [
    ['Kulatý stůl stran', 35, [stab(0.03), pp(15)]],
    ['Smírčí výbory', 35, [stab(0.02)], { mod: { stab: 0.01 } }],
    ['Vláda široké koalice', 49, [stab(0.04), party('gov', 3)]],
    ['Společenská smlouva', 70, [stab(0.03)], { mod: { stab: 0.02 } }],
  ],
  p2_pol2b: [
    ['Střelecké spolky', 35, [man(0.002), stock('pusky', 500)]],
    ['Letecké kroužky', 35, [xp('air', 10), ws(0.02)]],
    ['Branné závody', 35, [ws(0.03)]],
    ['Generace připravená k obraně', 70, [man(0.003)], { mod: { ws: 0.02 } }],
  ],
  p3_dip2a: [
    ['Vyslanci u mocností', 35, [pp(25)]],
    ['Vojenské mise', 35, [xp('land', 15)]],
    ['Společná cvičení', 49, [xp('land', 15), xp('air', 10)]],
    ['Obranná aliance', 70, [ws(0.04), stab(0.02)]],
  ],
  p3_dip2b: [
    ['Vlastní zbrojní výroba', 49, [mil()]],
    ['Strategické zásoby', 35, [stock('pusky', 1000), stock('podpora', 60)]],
    ['Obrana vlastními silami', 49, [man(0.002), ws(0.03)]],
    ['Nikomu nepodřízeni', 70, [ws(0.03)], { mod: { ws: 0.02 } }],
  ],
  p3_war3a: [
    ['Válečná hospodářská rada', 35, [pp(20), boost('org3', 0.2)]],
    ['Přídělové lístky', 35, [stab(0.02)], { mod: { cons: -0.02 } }],
    ['Výrobní plán', 49, [mil()]],
    ['Válečné plánování', 70, [boost('ind_pas', 0.2)], { mod: { prod: 0.03 } }],
  ],
  p3_war3b: [
    ['Stavební tábory', 35, [infra()]],
    ['Brigády na polích', 35, [stab(0.02)], { mod: { extract: 0.02 } }],
    ['Úderné stavby', 49, [civ()]],
    ['Budovatelské nadšení', 70, [civ()], { mod: { build: 0.03 } }],
  ],
  p3_soc2a: [
    ['Nemocenské pojištění', 35, [stab(0.03)]],
    ['Dělnické domy', 49, [civ(), stab(0.01)]],
    ['Starobní důchody', 35, [stab(0.03), pp(-10)]],
    ['Jistota pro každého', 70, [stab(0.02)], { mod: { stab: 0.02 } }],
  ],
  p3_soc2b: [
    ['Sportovní hřiště', 35, [stab(0.02)]],
    ['Tělocvičné spolky', 35, [man(0.002)]],
    ['Celostátní slet', 49, [ws(0.03), stab(0.02)]],
    ['Zdatný národ', 70, [man(0.002)], { mod: { man: 0.02 } }],
  ],
  // nevelmoci (P4)
  p4_agr3a: [
    ['Družstevní mlékárny', 35, [stab(0.02)]],
    ['Strojní stanice', 49, [boost('ind_mech', 0.2), stab(0.01)]],
    ['Zemědělské školy', 35, [boost('vyz1', 0.2)]],
    ['Soběstačný venkov', 70, [stab(0.02)], { mod: { imp: -0.03 } }],
  ],
  p4_agr3b: [
    ['Vývozní plodiny', 35, [pp(25)]],
    ['Statkové železnice', 49, [infra()]],
    ['Zpracovatelské závody', 49, [civ()]],
    ['Agrární velmoc', 70, [pp(20)], { mod: { extract: 0.03 } }],
  ],
  p4_arm2a: [
    ['Zbrojní komise v cizině', 35, [stock('pusky', 800)]],
    ['Nákup letadel', 49, [xp('air', 15), boost('sti2', 0.2)]],
    ['Nákup dělostřelectva', 49, [stock('dela', 80), stock('pdela', 40)]],
    ['Moderně vyzbrojená armáda', 70, [stock('ltanky', 30), xp('land', 15)]],
  ],
  p4_arm2b: [
    ['Licenční dílny', 49, [mil()]],
    ['Vlastní úpravy vzorů', 35, [boost('pusky3')]],
    ['Domácí konstruktéři', 49, [boost('dela3', 0.2), boost('pdela3', 0.2)]],
    ['Zbraně domácí výroby', 70, [mil()], { mod: { prod: 0.02 } }],
  ],
  p4_ind2a: [
    ['Cizí banky', 35, [pp(20)], { mod: { build: 0.01 } }],
    ['Montovny', 49, [civ()]],
    ['Elektrárny na úvěr', 49, [civ(), pp(-10)]],
    ['Otevřené hospodářství', 70, [pp(20)], { mod: { build: 0.03 } }],
  ],
  p4_ind2b: [
    ['Státní doly', 35, [boost('tez2', 0.2)], { mod: { extract: 0.02 } }],
    ['Státní železárny', 49, [mil()]],
    ['Státní elektrárny', 49, [civ()]],
    ['Národní průmyslový koncern', 70, [boost('ind_auto', 0.2)], { mod: { prod: 0.03 } }],
  ],
  p4_pol1a: [
    ['Ústavní soud', 35, [stab(0.02)]],
    ['Volební zákon', 35, [stab(0.02), party('gov', 3)]],
    ['Nezávislé soudy', 35, [stab(0.02)], { mod: { stab: 0.01 } }],
    ['Právní stát', 70, [stab(0.03)], { mod: { stab: 0.02 } }],
  ],
  p4_pol1b: [
    ['Vládní nařízení', 35, [pp(30)]],
    ['Státní policie', 35, [stab(0.03), ws(-0.01)]],
    ['Jednotná vládní strana', 49, [party('gov', 5), stab(0.02)]],
    ['Neotřesitelný režim', 70, [stab(0.03)], { mod: { stab: 0.02 } }],
  ],
};

/** Pokračování historické politické cesty podle ideologie vlády na začátku hry. */
export const HIST_DEEP = {
  democracy: [
    ['Parlamentní reformy', 35, [stab(0.03), pp(15)]],
    ['Nezávislý tisk a rozhlas', 35, [stab(0.02)], { mod: { stab: 0.01 } }],
    ['Sociální zákonodárství', 49, [stab(0.03), civ()]],
    ['Obrana demokracie', 49, [ws(0.04)], { info: 'Svobodná společnost se naučí bránit sama sebe.' }],
    ['Pevná republika', 70, [stab(0.03)], { mod: { stab: 0.02, ws: 0.02 } }],
  ],
  neutrality: [
    ['Upevnění vlády', 35, [stab(0.03), pp(20)]],
    ['Věrné úřednictvo', 35, [pp(25)], { mod: { stab: 0.01 } }],
    ['Armáda oporou státu', 49, [xp('land', 15), ws(0.02)]],
    ['Řízený tisk', 35, [stab(0.03), ws(0.01)]],
    ['Režim bez otřesů', 70, [stab(0.03)], { mod: { stab: 0.02 } }],
  ],
  fascism: [
    ['Jednotná strana', 35, [party('gov', 5), stab(0.02)]],
    ['Státní propaganda', 35, [ws(0.04)]],
    ['Mládežnické svazy', 49, [man(0.002), ws(0.02)]],
    ['Korporace práce', 49, [mil(), stab(0.01)]],
    ['Národ v pochodu', 70, [ws(0.03)], { mod: { ws: 0.03 } }],
  ],
  communism: [
    ['Stranická škola', 35, [pp(25), stab(0.02)]],
    ['Plán pro každý závod', 49, [civ()]],
    ['Pracovní armády', 49, [infra(), stab(0.01)]],
    ['Politruci v armádě', 35, [ws(0.03), xp('land', 10)]],
    ['Socialistická výstavba', 70, [civ()], { mod: { build: 0.03 } }],
  ],
};

/** Klíč volby: obecná volba → id bez předpony země, historická cesta → `hist`, jinak id volby. */
function deepKey(f, pre) {
  if (f.path === 'hist' && !(f.req || []).length) return 'hist';
  if (f.gen && f.id.startsWith(`${pre}_`)) return f.id.slice(pre.length + 1);
  return f.id;
}

/**
 * Připojí pod každou volbu stromu řetěz pokračování (pokud pro ni existuje). Řetěz začíná pod nejhlubším cílem větve volby
 * (vnořené volby se přeskočí – pokračování patří k volbě, ne k jedné z jejích podvoleb). Vrací nový strom (původní cíle beze změny).
 */
export function deepen(tree, tag) {
  const pre = tag === 'DEFAULT' ? 'def' : tag.toLowerCase();
  const byId = new Map(tree.map((f) => [f.id, f]));
  const kids = new Map();
  for (const f of tree) for (const r of f.req || []) { if (!kids.has(r)) kids.set(r, []); kids.get(r).push(f.id); }
  const deepest = (id, seen = new Set()) => {
    let best = [0, id];
    if (seen.has(id)) return best;
    seen.add(id);
    for (const k of kids.get(id) || []) {
      if ((byId.get(k).excl || []).length) continue;
      const [d, e] = deepest(k, seen);
      if (d + 1 > best[0]) best = [d + 1, e];
    }
    return best;
  };
  const ideo = (COUNTRIES[tag] && COUNTRIES[tag].ideology) || 'neutrality';
  let ai = Math.max(...tree.map((f) => f.ai)) + 1;
  const y0 = Math.max(...tree.map((f) => f.y)) + 1;   // polohy v datech zůstanou jedinečné: každý řetěz má vlastní sloupec pod stromem
  const add = [];
  let col = 0;
  for (const f of tree) {
    if (!(f.excl || []).length) continue;
    const key = deepKey(f, pre);
    const rows = key === 'hist' ? HIST_DEEP[ideo] || HIST_DEEP.neutrality : f.gen ? GENERIC_DEEP[key] : NATIONAL_DEEP[key];
    if (!rows) continue;
    const anchor = byId.get(deepest(f.id)[1]);
    let prev = anchor.id;
    rows.forEach(([n, days, fx, extra = {}], i) => {
      const id = `${f.id}_k${i + 1}`;
      add.push(F(id, n, col, y0 + i, days, [prev], fx, { ai: ai + i / 100, ...extra, ...(f.gen ? { gen: 1 } : {}) }));
      prev = id;
    });
    ai += 1;
    col += 1;
  }
  return add.length ? [...tree, ...add] : tree;
}
