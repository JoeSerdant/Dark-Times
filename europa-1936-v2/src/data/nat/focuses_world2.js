// P21: nové volby pro všechny země. Každá volba vede dolů dlouhou vlastní cestou: pod každou možností je řetěz
// aspoň čtyř dalších cílů, takže kdo si vybere, má kam pokračovat. Regiony: Latinská Amerika, Asie, Blízký východ
// a Afrika, britská dominia, Evropa (i výchozí strom); velmoci mají vlastní volby psané ručně.
// Řádek: [id, název, dny, předpoklady, účinky, doplňky] jako `grow` (focuses_big.js); id `<země>_w_…`.
// Cíle se připojují na konec stromu: AI je bere až po všech dosavadních, historická AI se tím nemění.
// Vlastní obsah, názvy a čísla; skutečná místa a pojmy jen jménem.
import { NAMES as TAG_NAMES, NEAR } from './focuses_alt.js';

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
const rel = (tag, v) => ({ t: 'rel', tag, nm: TAG_NAMES[tag] || tag, v });

/**
 * Volba: kořen, vzájemně se vylučující možnosti a pod každou možností řetěz cílů.
 * root = [id, název, dny, předpoklady, účinky, doplňky]; možnost = [id, název, dny, účinky, doplňky, řetěz];
 * řádek řetězu = [název, dny, účinky, doplňky]; id cílů řetězu = id možnosti + pořadí (1, 2, …).
 */
export function choice(root, opts) {
  const [rid, rn, rdays, rreq, rfx, rx = {}] = root;
  const ids = opts.map((o) => o[0]);
  const rows = [[rid, rn, rdays, rreq, rfx, rx]];
  for (const [id, n, days, fx, x = {}] of opts) rows.push([id, n, days, [rid], fx, { ...x, excl: ids.filter((i) => i !== id) }]);
  for (const [id, , , , , chain] of opts) {
    let prev = id;
    chain.forEach(([n, days, fx, x = {}], k) => { const cid = `${id}${k + 1}`; rows.push([cid, n, days, [prev], fx, x]); prev = cid; });
  }
  return rows;
}

// ---------------------------------------------------------------- Latinská Amerika
const AMERICAS = ['MEX', 'GUA', 'HON', 'ELS', 'NIC', 'COS', 'PAN', 'CUB', 'HAI', 'DOM', 'COL', 'VEN', 'ECU', 'PRU', 'BOL', 'CHL', 'ARG', 'URG', 'PAR', 'BRA'];
/** Hlavní vývoz země a název vrcholu vývozní cesty. */
const GOODS = {
  MEX: ['ropa a stříbro', 'Mexická ropa'], GUA: ['káva a banány', 'Guatemalská káva'], HON: ['banány a dřevo', 'Honduraské plantáže'],
  ELS: ['káva', 'Salvadorská káva'], NIC: ['káva a dřevo', 'Nikaragujská káva'], COS: ['káva a banány', 'Kostarické plantáže'],
  PAN: ['průplav a banány', 'Brána dvou oceánů'], CUB: ['cukr a tabák', 'Kubánský cukr'], HAI: ['káva a sisal', 'Haitská káva'],
  DOM: ['cukr a kakao', 'Dominikánský cukr'], COL: ['káva a ropa', 'Kolumbijská káva'], VEN: ['ropa', 'Venezuelská ropa'],
  ECU: ['kakao a banány', 'Ekvádorské kakao'], PRU: ['měď a bavlna', 'Peruánská měď'], BOL: ['cín', 'Bolivijský cín'],
  CHL: ['měď a ledek', 'Chilská měď'], ARG: ['hovězí a obilí', 'Argentinské obilí'], URG: ['vlna a maso', 'Uruguayská vlna'],
  PAR: ['dřevo a maté', 'Paraguayské maté'], BRA: ['káva a kaučuk', 'Brazilská káva'],
};
function americas(t) {
  const p = t.toLowerCase(), [goods, top] = GOODS[t];
  return [
    ...choice([`${p}_w_econ`, 'Spor o bohatství země', 35, [], [pp(20)], { info: `Hlavní vývoz: ${goods}. Jak s ním naložit?` }], [
      [`${p}_w_export`, 'Vývozní hospodářství', 35, [civ()], { info: 'Prodávat do světa a z výnosů stavět.' }, [
        ['Obchodní smlouvy se Severem', 35, [rel('USA', 10), pp(15)]],
        ['Nové přístavní hráze', 49, [infra(), civ()]],
        ['Vývozní banka', 49, [civ()], { mod: { build: 0.02 } }],
        [top, 70, [civ(2)], { mod: { imp: -0.03 }, info: `${goods[0].toUpperCase()}${goods.slice(1)} na trzích celého světa.` }],
      ]],
      [`${p}_w_industry`, 'Industrializace za cly', 35, [civ()], { info: 'Vlastní továrny místo dovozu; cla platí jejich stavbu.' }, [
        ['Ochranná cla', 35, [pp(15), stab(0.01)]],
        ['Průmyslová úvěrová banka', 49, [civ()], { mod: { build: 0.02 } }],
        ['Národní ocelárna', 70, [mil(), boost('ind_slit')]],
        ['Země továren', 70, [civ(), mil()], { mod: { prod: 0.02 } }],
      ]],
      [`${p}_w_nation`, 'Znárodnění surovin', 49, [pp(25), stab(0.02)], { info: 'Doly a vrty cizích společností převezme stát.' }, [
        ['Vyvlastnění cizích koncesí', 35, [stab(0.02), rel('USA', -10)], { mod: { extract: 0.02 } }],
        ['Státní těžařská společnost', 49, [civ()], { mod: { extract: 0.03 } }],
        ['Národní inženýři', 49, [boost('tez2')]],
        ['Bohatství patří národu', 70, [civ(), stab(0.03)]],
      ]],
    ]),
    ...choice([`${p}_w_army`, 'Spor o místo armády', 35, [], [xp('land', 10)], { info: 'Kdo vládne zemi: politici, generálové, nebo ozbrojený lid?' }], [
      [`${p}_w_civil`, 'Armáda pod civilní vládou', 35, [stab(0.03)], {}, [
        ['Civilní ministr války', 35, [pp(20)]],
        ['Akademie podle evropského vzoru', 49, [xp('land', 20)]],
        ['Důstojníci z povolání', 49, [boost('org2')]],
        ['Armáda ústavy', 70, [stab(0.03), ws(0.02)], { mod: { stab: 0.01 } }],
      ]],
      [`${p}_w_guard`, 'Armáda strážcem národa', 35, [ws(0.03)], {}, [
        ['Generálové ve vládě', 35, [ws(0.02), stab(-0.01)]],
        ['Nová kasárna', 49, [man(0.002), stock('pusky', 1000)]],
        ['Pochodové prapory', 49, [xp('land', 20), man(0.002)]],
        ['Vláda uniforem', 70, [ws(0.03)], { mod: { ws: 0.02 } }],
      ]],
      [`${p}_w_people`, 'Lidová domobrana', 35, [man(0.002)], {}, [
        ['Dělnické milice', 35, [man(0.002), stab(0.01)]],
        ['Rolnické oddíly', 35, [man(0.002)]],
        ['Výcvik v obcích', 49, [xp('land', 15)]],
        ['Národ v pohotovosti', 70, [ws(0.03)], { mod: { man: 0.02 } }],
      ]],
    ]),
  ];
}

// ---------------------------------------------------------------- Asie
const ASIA = ['MAN', 'PRC', 'SIK', 'TIB', 'MON', 'TAN', 'SIA', 'AFG', 'NEP', 'PHI', 'BHU', 'GXC', 'YUN', 'SHX', 'XSM', 'MEN', 'MAL'];
const PATRON = { MAN: 'JAP', PRC: 'SOV', SIK: 'SOV', TIB: 'ENG', MON: 'SOV', TAN: 'SOV', SIA: 'JAP', AFG: 'GER', NEP: 'ENG', PHI: 'USA', BHU: 'ENG', GXC: 'ENG', YUN: 'FRA', SHX: 'USA', XSM: 'SOV', MEN: 'JAP', MAL: 'ENG' };
function asia(t) {
  const p = t.toLowerCase(), P = PATRON[t];
  return [
    ...choice([`${p}_w_modern`, 'Spor o modernizaci', 35, [], [pp(20)], { info: 'Měnit zemi rychle podle cizích vzorů, nebo stavět na tom, co drží lidi pohromadě?' }], [
      [`${p}_w_reform`, 'Reformy shora', 35, [civ(), stab(-0.01)], {}, [
        ['Nové školy', 35, [boost('vyz1')]],
        ['Cesty do odlehlých krajů', 49, [infra()]],
        ['První továrny', 49, [civ()]],
        ['Moderní stát', 70, [civ(), stab(0.02)], { mod: { build: 0.02 } }],
      ]],
      [`${p}_w_tradition`, 'Víra otců', 35, [stab(0.03)], {}, [
        ['Rady starších', 35, [stab(0.02)]],
        ['Chrámové školy', 35, [stab(0.02), pp(15)]],
        ['Domácí řemesla', 49, [civ()]],
        ['Nezlomná tradice', 70, [stab(0.03)], { mod: { stab: 0.02 } }],
      ]],
      [`${p}_w_patron`, 'Ochrana mocnosti', 35, [rel(P, 15)], { info: `Opřít se o mocnost: ${TAG_NAMES[P]}.` }, [
        ['Cizí poradci', 35, [xp('land', 15)]],
        ['Úvěr od mocnosti', 49, [civ(), rel(P, 10)]],
        ['Dodávky zbraní', 49, [stock('pusky', 1500), stock('dela', 40)]],
        ['Pod křídly mocnosti', 70, [rel(P, 20), ws(0.03)]],
      ]],
    ]),
    ...choice([`${p}_w_army`, 'Budování armády', 35, [], [xp('land', 10)], { info: 'Armáda podle cizích vzorů, nebo vojska, která znají vlastní zemi?' }], [
      [`${p}_w_regular`, 'Pravidelná armáda', 35, [xp('land', 15)], {}, [
        ['Vojenská škola', 35, [xp('land', 15)]],
        ['Dělostřelecký sbor', 49, [stock('dela', 50), boost('dela2')]],
        ['Jednotná výzbroj', 49, [stock('pusky', 1500)]],
        ['Armáda nového typu', 70, [boost('org2'), ws(0.02)]],
      ]],
      [`${p}_w_irregular`, 'Vojska znalá terénu', 35, [man(0.002)], {}, [
        ['Místní milice', 35, [man(0.002)]],
        ['Jezdecké oddíly', 35, [xp('land', 15)]],
        ['Válka z hor a stepí', 49, [boost('inf_hory')]],
        ['Nepolapitelná vojska', 70, [spirit('k_odboj')]],
      ]],
    ]),
  ];
}

// ---------------------------------------------------------------- Blízký východ a Afrika
const MIDEAST = ['EGY', 'IRQ', 'PER', 'SAU', 'OMA', 'YEM', 'ETH', 'LBR'];
const RULER = { EGY: 'Silný král', IRQ: 'Silný král', PER: 'Silný šáh', SAU: 'Silný král', OMA: 'Silný sultán', YEM: 'Silný imám', ETH: 'Silný císař', LBR: 'Silný prezident' };
function mideast(t) {
  const p = t.toLowerCase();
  return [
    ...choice([`${p}_w_wealth`, 'Poklady pod zemí', 35, [], [pp(20)], { info: 'Kdo bude těžit bohatství země – cizí společnosti, stát, nebo zůstane u půdy?' }], [
      [`${p}_w_concession`, 'Koncese cizím společnostem', 35, [civ()], {}, [
        ['Podíl z výnosů', 35, [pp(25)]],
        ['Přístavy a železnice za koncese', 49, [infra(), civ()]],
        ['Cizí inženýři', 49, [boost('tez2')]],
        ['Bohatství z koncesí', 70, [civ(2)]],
      ]],
      [`${p}_w_ownmine`, 'Vlastní těžba', 49, [stab(0.02)], { mod: { extract: 0.02 } }, [
        ['Národní důlní úřad', 35, [pp(15)], { mod: { extract: 0.02 } }],
        ['Domácí inženýrská škola', 49, [boost('vyz1', 0.2)]],
        ['Rafinerie v domácích rukou', 70, [boost('ind_rafin'), civ()]],
        ['Pánem vlastní půdy', 70, [stab(0.03), civ()]],
      ]],
      [`${p}_w_water`, 'Půda a voda', 35, [stab(0.02)], {}, [
        ['Zavlažovací kanály', 49, [infra()]],
        ['Nové osady', 49, [man(0.002)]],
        ['Zemědělská banka', 49, [civ()]],
        ['Úrodná země', 70, [stab(0.03)], { mod: { stab: 0.01 } }],
      ]],
    ]),
    ...choice([`${p}_w_throne`, 'Otázka moci', 35, [], [pp(20)], { info: 'Pevná ruka vládce, ústava a sněm, nebo národní hnutí?' }], [
      [`${p}_w_ruler`, RULER[t], 35, [stab(0.02)], {}, [
        ['Osobní garda', 35, [xp('land', 10), stab(0.01)]],
        ['Úřednictvo oddané vládci', 35, [pp(25)]],
        ['Výnosy bez sněmu', 49, [stab(0.02), ws(0.01)]],
        ['Pevná ruka vládce', 70, [stab(0.03)], { mod: { stab: 0.02 } }],
      ]],
      [`${p}_w_assembly`, 'Ústava a sněm', 35, [stab(0.01), party('democracy', 3)], {}, [
        ['Shromáždění předáků', 35, [stab(0.02)]],
        ['Psaná ústava', 49, [stab(0.02)]],
        ['Volený sněm', 49, [party('democracy', 4)]],
        ['Vláda zákona', 70, [stab(0.03)], { mod: { stab: 0.01, research: 0.01 } }],
      ]],
      [`${p}_w_national`, 'Hnutí za nezávislost', 35, [ws(0.03)], {}, [
        ['Národní kluby', 35, [ws(0.02)]],
        ['Mládežnické spolky', 35, [man(0.001), ws(0.02)]],
        ['Bojkot cizího zboží', 49, [civ()]],
        ['Plná nezávislost', 70, [ws(0.03), stab(0.02)]],
      ]],
    ]),
  ];
}

// ---------------------------------------------------------------- britská dominia a Indie
const DOMINIONS = ['CAN', 'AST', 'NZL', 'SAF', 'RAJ'];
function dominion(t) {
  const p = t.toLowerCase();
  return [
    ...choice([`${p}_w_crown`, 'Imperiální konference', 35, [], [pp(20)], { info: 'Stát po boku Londýna, nebo jít vlastní cestou?' }], [
      [`${p}_w_empire`, 'Věrnost impériu', 35, [rel('ENG', 15)], {}, [
        ['Imperiální preference', 35, [civ()]],
        ['Výcvik u britských pluků', 49, [xp('land', 20)]],
        ['Lodě pro královské loďstvo', 49, [xp('sea', 15), boost('dd2')]],
        ['Pilíř impéria', 70, [rel('ENG', 20), ws(0.03)]],
      ]],
      [`${p}_w_ownway`, 'Vlastní cesta', 35, [stab(0.02)], {}, [
        ['Vlastní vyslanci', 35, [pp(20)]],
        ['Domácí zbrojovky', 49, [mil()]],
        ['Vlastní generální štáb', 49, [xp('land', 15)]],
        ['Svéprávný národ', 70, [stab(0.03), ws(0.02)]],
      ]],
    ]),
    ...choice([`${p}_w_wareff`, 'Plán pro případ války', 35, [], [ws(0.02)], { info: 'Čím nejvíc pomoci, až přijde válka?' }], [
      [`${p}_w_school`, 'Výcvikové středisko impéria', 35, [xp('air', 15)], {}, [
        ['Letecké školy', 49, [bld('afb')]],
        ['Instruktoři z Británie', 35, [xp('air', 15), rel('ENG', 5)]],
        ['Tisíce pilotů', 49, [xp('air', 25)]],
        ['Letci impéria', 70, [boost('sti3'), xp('air', 20)]],
      ]],
      [`${p}_w_arsenal`, 'Zbrojovka impéria', 35, [mil()], {}, [
        ['Muniční závody', 49, [mil()]],
        ['Loděnice pro konvoje', 49, [bld('dok')]],
        ['Tanky z domácích dílen', 49, [stock('ltanky', 30), boost('mtank', 0.2)]],
        ['Arzenál impéria', 70, [mil(2)]],
      ]],
      [`${p}_w_expedition`, 'Expediční sbor', 35, [man(0.002)], {}, [
        ['Dobrovolnické divize', 35, [man(0.003)]],
        ['Zámořský výcvik', 49, [xp('land', 20)]],
        ['Zkušení důstojníci', 49, [boost('org2')]],
        ['Sbor na všech frontách', 70, [ws(0.03), xp('land', 20)]],
      ]],
    ]),
  ];
}

// ---------------------------------------------------------------- Evropa (nevelmoci) a výchozí strom
const EUROPE = ['POL', 'CZE', 'SPR', 'IRE', 'HOL', 'BEL', 'LUX', 'SWI', 'AUS', 'POR', 'DEN', 'NOR', 'SWE', 'FIN', 'EST', 'LAT', 'LIT', 'HUN', 'ROM', 'YUG', 'BUL', 'GRE', 'ALB', 'ICE', 'TUR', 'DNZ'];
/** Velmoci, o jejichž záruky se země uchází. */
const GUAR = { HUN: ['ITA', 'GER'], BUL: ['GER', 'ITA'], AUS: ['ITA', 'ENG'], ALB: ['ITA', 'ENG'], POL: ['FRA', 'ENG'], ROM: ['FRA', 'ENG'], YUG: ['FRA', 'ENG'], CZE: ['FRA', 'SOV'], SPR: ['FRA', 'ENG'], DNZ: ['GER', 'ENG'] };
function europe(t) {
  const p = t === 'DEFAULT' ? 'def' : t.toLowerCase();
  const [g1, g2] = GUAR[t] || ['ENG', 'FRA'], [n1, n2] = NEAR[t] || ['ENG', 'FRA'];
  return choice([`${p}_w_storm`, 'Bouře nad Evropou', 35, [], [ws(0.02)], { info: 'Velká válka se blíží. Jak se na ni připravit?' }], [
    [`${p}_w_armed`, 'Neutralita pod zbraní', 35, [ws(0.02), stab(0.01)], {}, [
      ['Pohraniční opevnění', 49, [stock('pdela', 40), ws(0.02)]],
      ['Zásoby na dlouhou válku', 49, [stock('pusky', 1500), stock('podpora', 40)]],
      ['Mobilizační plán', 49, [man(0.003)]],
      ['Nedobytná země', 70, [spirit('k_pevnostni_armada')]],
    ]],
    [`${p}_w_guarantee`, 'Hledat ochránce', 35, [rel(g1, 15)], { info: `Hledat ochranu: ${TAG_NAMES[g1]} a ${TAG_NAMES[g2]}.` }, [
      ['Vojenská mise velmoci', 35, [xp('land', 15)]],
      ['Úvěr na zbraně', 49, [mil()]],
      ['Společné plány s ochránci', 49, [rel(g1, 10), rel(g2, 10)]],
      ['Pod ochranou velmocí', 70, [ws(0.03), rel(g1, 15)]],
    ]],
    [`${p}_w_bloc`, 'Blok sousedních zemí', 35, [pp(20)], { info: `Spojit se se sousedy: ${TAG_NAMES[n1]} a ${TAG_NAMES[n2]}.` }, [
      ['Konference sousedů', 35, [rel(n1, 15), rel(n2, 15)]],
      ['Společná zbrojní komise', 49, [mil()]],
      ['Společné manévry', 49, [xp('land', 20)]],
      ['Svaz sousedních národů', 70, [ws(0.03), stab(0.02)]],
    ]],
  ]);
}

// ---------------------------------------------------------------- velmoci
const MAJORS = {
  GER: choice(['ger_w_war', 'Spor generálů o vedení války', 35, [], [xp('land', 10)], { info: 'Rychlé tažení, dlouhá válka, nebo nové zbraně?' }], [
    ['ger_w_blitz', 'Rychlé tažení', 35, [boost('tank_rad')], {}, [
      ['Tankové divize v prvním sledu', 49, [stock('mtanky', 40)]],
      ['Střemhlavá podpora tanků', 49, [boost('tac3')]],
      ['Pěchota na pásových vozech', 49, [stock('auta', 200)]],
      ['Útok klínem', 49, [xp('land', 20)]],
      ['Válka v pohybu', 70, [spirit('k_rychle_divize')]],
    ]],
    ['ger_w_attrition', 'Válka na vyčerpání', 35, [mil()], {}, [
      ['Zásoby surovin', 49, [pp(25)], { mod: { extract: 0.02 } }],
      ['Obranné pásmo na západě', 49, [stock('dela', 80)]],
      ['Druhá zbrojní vlna', 70, [mil(2)]],
      ['Pevný týl', 49, [stab(0.03)]],
      ['Vytrvalost národa', 70, [ws(0.03)], { mod: { ws: 0.02 } }],
    ]],
    ['ger_w_wonder', 'Zázračné zbraně', 35, [slot(0.2)], {}, [
      ['Raketový ústav', 49, [boost('rakety', 0.4)]],
      ['Proudové letouny', 70, [boost('el_jet')]],
      ['Elektrické ponorky', 49, [boost('ss4')]],
      ['Řízené střely', 70, [boost('rakety2')]],
      ['Zbraně odplaty', 70, [slot(0.25), ws(0.02)]],
    ]],
  ]),
  SOV: choice(['sov_w_def', 'Spor o obranu vlasti', 35, [], [xp('land', 10)], { info: 'Útočná doktrína, opevněné hranice, nebo průmysl daleko od fronty?' }], [
    ['sov_w_deep', 'Úder do celé hloubky', 35, [xp('land', 15)], {}, [
      ['Mechanizované sbory', 49, [stock('ltanky', 60)]],
      ['Parašutisté do týlu', 49, [xp('land', 15), man(0.002)]],
      ['Dělostřelecké divize průlomu', 49, [stock('dela', 100)]],
      ['Druhý sled útoku', 49, [man(0.003)]],
      ['Operace do hloubky', 70, [spirit('k_utocna_doktrina')]],
    ]],
    ['sov_w_fort', 'Pevnostní pásma', 35, [stock('dela', 60)], {}, [
      ['Linie opevněných oblastí', 70, [ws(0.02), stock('pdela', 60)]],
      ['Pohraniční armády', 49, [man(0.003)]],
      ['Protitankové zálohy', 49, [boost('pdela3')]],
      ['Výcvik v mrazu', 49, [boost('inf_zima')]],
      ['Země, která se nevzdá', 70, [spirit('k_zimni_valka')]],
    ]],
    ['sov_w_east', 'Průmysl za Uralem', 49, [civ()], {}, [
      ['Nová průmyslová města', 70, [civ(2)]],
      ['Tankové město', 70, [mil(2)]],
      ['Železnice na Sibiř', 49, [infra(2)]],
      ['Evakuační plány', 49, [stab(0.03)]],
      ['Nedobytný týl', 70, [mil(), ws(0.02)]],
    ]],
  ]),
  ENG: choice(['eng_w_empire', 'Budoucnost impéria', 35, [], [pp(20)], { info: 'Loďstvo, letectvo, nebo společenství národů?' }], [
    ['eng_w_fleet', 'Vláda nad moři', 35, [xp('sea', 15)], {}, [
      ['Bitevní lodě nové generace', 70, [boost('bb3')]],
      ['Letadlové lodě loďstva', 70, [boost('cv2')]],
      ['Eskortní skupiny', 49, [boost('dd3')]],
      ['Základny po celém světě', 49, [bld('nb')]],
      ['Neporazitelné loďstvo', 70, [xp('sea', 25), ws(0.02)]],
    ]],
    ['eng_w_air', 'Letecká obrana ostrovů', 35, [bld('radar')], {}, [
      ['Řetěz radarů', 49, [bld('radar')]],
      ['Stíhací velitelství', 49, [boost('sti3')]],
      ['Strategické bombardování', 70, [boost('str2')]],
      ['Továrny na letadla', 70, [mil(2)]],
      ['Nadvláda ve vzduchu', 70, [xp('air', 25)]],
    ]],
    ['eng_w_commonwealth', 'Společenství národů', 35, [stab(0.02)], {}, [
      ['Imperiální obchodní preference', 49, [civ()]],
      ['Indická armáda', 49, [man(0.003)]],
      ['Vojska dominií', 49, [rel('CAN', 15), rel('AST', 15)]],
      ['Konvoje z dominií', 49, [xp('sea', 15), pp(20)]],
      ['Svobodné společenství', 70, [ws(0.03), stab(0.02)]],
    ]],
  ]),
  FRA: choice(['fra_w_def', 'Spor o obranu Francie', 35, [], [xp('land', 10)], { info: 'Prodloužit pevnosti, postavit obrněné divize, nebo povolat říši?' }], [
    ['fra_w_line', 'Prodloužená linie', 49, [stock('dela', 60)], {}, [
      ['Opevnění v Ardenách', 70, [ws(0.02), stock('pdela', 60)]],
      ['Pevnosti na belgické hranici', 70, [stock('dela', 80)]],
      ['Pevnostní posádky', 49, [man(0.002)]],
      ['Protitankové příkopy', 49, [stock('pdela', 40)]],
      ['Nepřekročitelná hranice', 70, [spirit('k_pevnostni_armada')]],
    ]],
    ['fra_w_armor', 'Tankové sbory', 49, [boost('mtank')], {}, [
      ['Obrněné záložní divize', 49, [stock('mtanky', 40)]],
      ['Rádia do tanků', 49, [boost('tank_rad')]],
      ['Rychlé motorizované sbory', 49, [stock('auta', 200)]],
      ['Protiúder', 49, [xp('land', 20)]],
      ['Moderní armáda republiky', 70, [spirit('k_rychle_divize')]],
    ]],
    ['fra_w_empire', 'Armáda z kolonií', 35, [man(0.003)], {}, [
      ['Koloniální divize', 49, [man(0.003)]],
      ['Základny v severní Africe', 49, [bld('nb'), infra()]],
      ['Suroviny ze zámoří', 49, [pp(20)], { mod: { extract: 0.02 } }],
      ['Zbrojovky v Africe', 70, [mil()]],
      ['Říše za zády', 70, [ws(0.03)]],
    ]],
  ]),
  ITA: choice(['ita_w_mare', 'Spor o Středomoří', 35, [], [xp('sea', 10)], { info: 'Loďstvo, africká říše, nebo obrana poloostrova?' }], [
    ['ita_w_navy', 'Loďstvo pro Středomoří', 49, [boost('bb3')], {}, [
      ['Rychlé křižníky', 49, [boost('ca2')]],
      ['Rychlé torpédové svazy', 35, [boost('nav_torp')]],
      ['Letadlová loď', 70, [boost('cv2')]],
      ['Námořní letectvo', 49, [xp('air', 15)]],
      ['Pánové Středomoří', 70, [xp('sea', 25), ws(0.02)]],
    ]],
    ['ita_w_africa', 'Africká říše', 35, [man(0.002)], {}, [
      ['Silnice v Libyi', 49, [infra()]],
      ['Koloniální armáda', 49, [man(0.003), xp('land', 10)]],
      ['Zásoby v Africe', 49, [stock('auta', 150), stock('pusky', 1000)]],
      ['Vodní cisterny pro pochody', 35, [stock('podpora', 40)]],
      ['Válka v poušti', 70, [spirit('k_valka_v_pousti')]],
    ]],
    ['ita_w_home', 'Obrana poloostrova', 35, [ws(0.02)], {}, [
      ['Opevnění Alp', 49, [stock('dela', 60)]],
      ['Pobřežní baterie', 49, [stock('dela', 50), xp('sea', 10)]],
      ['Zbrojovky na severu', 70, [mil(2)]],
      ['Protiletadlová obrana měst', 49, [bld('aa')]],
      ['Pevnost Itálie', 70, [spirit('k_horska_valka')]],
    ]],
  ]),
  USA: choice(['usa_w_arsenal', 'Spor o americkou sílu', 35, [], [civ()], { info: 'Zbrojit pro spojence, bránit polokouli, nebo se obrátit k Pacifiku?' }], [
    ['usa_w_democracy', 'Výroba pro svobodný svět', 49, [mil()], {}, [
      ['Přestavba automobilek', 70, [mil(2)]],
      ['Loděnice svobody', 70, [bld('dok')]],
      ['Bombardéry z montážních linek', 70, [boost('str2')]],
      ['Zbraně pro Británii', 49, [rel('ENG', 15)]],
      ['Výrobní zázrak', 70, [mil(2)], { mod: { prod: 0.02 } }],
    ]],
    ['usa_w_fortress', 'Pevnost Amerika', 35, [ws(0.02)], {}, [
      ['Základny v Karibiku', 49, [bld('nb')]],
      ['Pobřežní letectvo', 49, [bld('afb')]],
      ['Panamerická konference', 49, [rel('MEX', 15), rel('BRA', 15)]],
      ['Hlídky na Atlantiku', 49, [xp('sea', 15)]],
      ['Nedotknutelný kontinent', 70, [ws(0.03), stab(0.02)]],
    ]],
    ['usa_w_pacific', 'Pacifik na prvním místě', 35, [xp('sea', 10)], {}, [
      ['Základny na ostrovech', 49, [bld('nb')]],
      ['Loďstvo letadlových lodí', 70, [boost('cv3')]],
      ['Výsadkové svazy námořní pěchoty', 49, [boost('nav_vysad')]],
      ['Ponorky do Pacifiku', 49, [boost('ss3')]],
      ['Cesta přes ostrovy', 70, [spirit('k_ostrovni_valka')]],
    ]],
  ]),
  JAP: choice(['jap_w_res', 'Spor o suroviny', 35, [], [pp(20)], { info: 'Vzít si ropu silou, vybudovat blok na pevnině, nebo se dohodnout se Západem?' }], [
    ['jap_w_oil', 'Ropa za každou cenu', 35, [ws(0.02)], {}, [
      ['Zásoby ropy', 49, [pp(25)]],
      ['Tankery pro loďstvo', 49, [bld('dok')]],
      ['Benzín z uhlí', 70, [boost('synt1')]],
      ['Rafinerie v Mandžusku', 70, [civ()]],
      ['Palivo pro válku', 70, [mil()], { mod: { extract: 0.02 } }],
    ]],
    ['jap_w_sphere', 'Hospodářský blok na pevnině', 35, [pp(20)], {}, [
      ['Společná měna bloku', 49, [civ()]],
      ['Poradci pro spojence', 49, [rel('MAN', 15), rel('SIA', 15)]],
      ['Suroviny z pevniny', 49, [pp(20)], { mod: { extract: 0.02 } }],
      ['Asijské zbrojovky', 70, [mil()]],
      ['Blok pod vedením Tokia', 70, [ws(0.03)]],
    ]],
    ['jap_w_trade', 'Dohoda se Západem', 35, [rel('USA', 10)], {}, [
      ['Obchodní jednání ve Washingtonu', 49, [rel('USA', 15)]],
      ['Dovoz šrotu a ropy', 49, [civ()]],
      ['Stažení z pevniny', 70, [stab(0.03), ws(-0.02)]],
      ['Mírový obchod', 49, [civ()]],
      ['Prosperující ostrovy', 70, [civ(2)], { mod: { build: 0.02 } }],
    ]],
  ]),
  CHI: choice(['chi_w_rebuild', 'Obnova země', 35, [], [pp(20)], { info: 'Pomoc ze Západu, průmysl ve vnitrozemí, nebo jednotná fronta?' }], [
    ['chi_w_west', 'Pomoc Západu', 35, [rel('USA', 10)], {}, [
      ['Barmská silnice', 70, [infra()]],
      ['Americká letecká skupina', 49, [xp('air', 20)]],
      ['Zbraně přes Himálaj', 49, [stock('pusky', 2000)]],
      ['Výcvikové tábory v Indii', 49, [xp('land', 20)]],
      ['Nová armáda', 70, [boost('org2'), ws(0.02)]],
    ]],
    ['chi_w_interior', 'Průmysl ve vnitrozemí', 49, [civ()], {}, [
      ['Převoz továren do vnitrozemí', 70, [civ()]],
      ['Arzenál v horách', 70, [mil()]],
      ['Doly v Jün-nanu', 49, [pp(20)], { mod: { extract: 0.02 } }],
      ['Družstevní dílny', 49, [civ()]],
      ['Svobodná Čína pracuje', 70, [mil()], { mod: { prod: 0.01 } }],
    ]],
    ['chi_w_united', 'Fronta národní jednoty', 35, [stab(0.02), rel('PRC', 10)], {}, [
      ['Společné velení', 49, [xp('land', 15)]],
      ['Partyzánské základny', 49, [man(0.003)]],
      ['Národní spása', 49, [ws(0.03)]],
      ['Celonárodní odboj', 70, [spirit('k_odboj')]],
      ['Čína nepadne', 70, [ws(0.04)]],
    ]],
  ]),
};

/** Nové volby každé země (klíč = země stromu), připojí je `grow` ve focuses.js. */
export const WORLD_NEW = { ...MAJORS };
for (const t of AMERICAS) WORLD_NEW[t] = americas(t);
for (const t of ASIA) WORLD_NEW[t] = asia(t);
for (const t of MIDEAST) WORLD_NEW[t] = mideast(t);
for (const t of DOMINIONS) WORLD_NEW[t] = dominion(t);
for (const t of [...EUROPE, 'DEFAULT']) WORLD_NEW[t] = europe(t);
