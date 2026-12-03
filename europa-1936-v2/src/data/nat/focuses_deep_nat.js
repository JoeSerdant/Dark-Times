// P21: pokračování vlastních voleb zemí – každá volba vede dál dolů vlastní cestou (klíč = id volby, cíle `<id>_k1…`).
// Vlastní obsah, názvy a čísla; skutečné osoby, strany a místa jen jménem. Řádek: [název, dny, účinky, doplňky { info, mod }].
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
const NAMES = {
  GER: 'Německo', SOV: 'SSSR', FRA: 'Francie', ENG: 'Británie', ITA: 'Itálie', USA: 'Spojené státy', JAP: 'Japonsko', POL: 'Polsko', CZE: 'Československo',
  HUN: 'Maďarsko', ROM: 'Rumunsko', YUG: 'Jugoslávie', BUL: 'Bulharsko', GRE: 'Řecko', AUS: 'Rakousko', SWE: 'Švédsko', NOR: 'Norsko', FIN: 'Finsko',
  DEN: 'Dánsko', HOL: 'Nizozemsko', BEL: 'Belgie', TUR: 'Turecko', LIT: 'Litva', SPR: 'Španělsko', PER: 'Persie', IRQ: 'Irák', AFG: 'Afghánistán', PRC: 'Čínští komunisté',
};
const rel = (tag, v) => ({ t: 'rel', tag, nm: NAMES[tag] || tag, v });

export const NATIONAL_DEEP = {
  // ---------------------------------------------------------------- Československo
  cze_little: [
    ['Společný štáb Malé dohody', 49, [xp('land', 15), rel('YUG', 10), rel('ROM', 10)]],
    ['Zbraně pro spojence', 35, [rel('ROM', 10), rel('YUG', 10), pp(15)]],
    ['Železnice ke spojencům', 49, [infra()], { info: 'Trať přes Podkarpatskou Rus do Rumunska: cesta pro zbraně i vojáky.' }],
    ['Pevná Malá dohoda', 70, [ws(0.03), rel('ROM', 15), rel('YUG', 15)]],
  ],
  cze_west: [
    ['Francouzská vojenská mise', 35, [xp('land', 20), rel('FRA', 10)]],
    ['Úvěr z Paříže', 49, [civ(), rel('FRA', 10)]],
    ['Spojenecké letectvo', 49, [xp('air', 15), boost('sti2', 0.2)]],
    ['Smlouva s Londýnem', 70, [rel('ENG', 20), rel('FRA', 15), ws(0.03)]],
  ],
  cze_e_activists: [
    ['Smíšené obecní rady', 35, [stab(0.03)]],
    ['Zakázky pro pohraničí', 49, [civ(), stab(0.02)], { info: 'Státní zakázky pro sklárny a textilky v krizí zasaženém pohraničí.' }],
    ['Občané jednoho státu', 70, [stab(0.03)], { mod: { stab: 0.02 }, info: 'Němečtí občané republiky ji berou za svou.' }],
  ],
  cze_e_border: [
    ['Výjimečný stav v okresech', 35, [ws(0.03), stab(-0.01)]],
    ['Pohraniční prapory', 49, [man(0.002), xp('land', 15)]],
    ['Hranice na stráži', 70, [ws(0.03), stock('pusky', 1000)], { mod: { ws: 0.02 } }],
  ],
  cze_e_autonomy: [
    ['Slovenská vláda v Bratislavě', 35, [stab(0.03), pp(15)]],
    ['Slovenské školy a univerzita', 49, [boost('vyz1', 0.2), stab(0.02)]],
    ['Industrializace Slovenska', 70, [civ(), infra()]],
    ['Rovnoprávný svazek', 70, [stab(0.03)], { mod: { stab: 0.02 }, info: 'Češi a Slováci jako dva rovnoprávné národy jednoho státu.' }],
  ],
  cze_e_unitary: [
    ['Ústřední úřady v Praze', 35, [pp(30)]],
    ['Čeští učitelé na Slovensko', 35, [boost('vyz1', 0.2), stab(-0.01)]],
    ['Jednotná armáda republiky', 49, [man(0.002), xp('land', 15)]],
    ['Československý národ', 70, [ws(0.03)], { mod: { ws: 0.02 } }],
  ],
  cze_e_sell: [
    ['Zbrojní zakázky pro Balkán', 35, [pp(25), rel('ROM', 10), rel('YUG', 10)]],
    ['Devizový fond', 49, [civ()], { mod: { build: 0.02 } }],
    ['Zbrojovka světa', 70, [mil(), slot(0.2)], { info: 'Zakázky z celého světa platí vlastní vývoj zbraní.' }],
  ],
  cze_e_keep: [
    ['Výzbroj pro čtyřicet divizí', 49, [stock('pusky', 2000), stock('dela', 80)]],
    ['Tanky pro rychlé svazky', 49, [stock('ltanky', 40), boost('ltank3')]],
    ['Armáda bez nedostatku', 70, [mil()], { mod: { prod: 0.02 } }],
  ],
  cze_e_mountains: [
    ['Horské pluky', 49, [boost('inf_hory', 0.4), xp('land', 10)]],
    ['Dělostřelecké tvrze', 49, [stock('dela', 80)]],
    ['Pevnost v srdci Evropy', 70, [spirit('k_horska_valka')]],
  ],
  cze_e_mobile: [
    ['Motorizované dělostřelectvo', 35, [boost('art_mot', 0.4)]],
    ['Obrněné zálohy', 49, [stock('ltanky', 30), boost('tank_rad')]],
    ['Úder do boku', 70, [spirit('k_rychle_divize')]],
  ],
  cze_e_soviet: [
    ['Sovětští letci v Čechách', 35, [xp('air', 20), rel('SOV', 10)]],
    ['Společný štáb se SSSR', 49, [xp('land', 15), rel('SOV', 10)]],
    ['Pakt o vojenské pomoci', 70, [rel('SOV', 20), ws(0.04)]],
  ],
  cze_e_poland: [
    ['Těšínská dohoda', 35, [stab(0.02), rel('POL', 15)]],
    ['Společná výroba zbraní', 49, [mil(), rel('POL', 10)]],
    ['Slovanský obranný svaz', 70, [rel('POL', 20), ws(0.04)]],
  ],
  cze_e_danube: [
    ['Dunajská plavební společnost', 35, [infra(), rel('AUS', 10)]],
    ['Společná měnová rada', 49, [civ(), rel('HUN', 10)]],
    ['Podunajská konfederace', 70, [rel('AUS', 20), rel('HUN', 15), rel('YUG', 10), stab(0.02)]],
  ],
  // ---------------------------------------------------------------- velmoci
  ger_trade: [
    ['Zámořské obchodní linky', 35, [civ()]],
    ['Clearingové dohody s Balkánem', 49, [pp(25)], { mod: { imp: -0.03 } }],
    ['Dovoz ropy a kaučuku', 49, [boost('ind_kauc')]],
    ['Obchodní velmoc', 70, [civ()], { mod: { build: 0.02 } }],
  ],
  fra_40h: [
    ['Placená dovolená', 35, [stab(0.03)]],
    ['Lidová rekreace', 35, [stab(0.02)]],
    ['Zbrojovky v rukou státu', 49, [mil()]],
    ['Sociální republika', 70, [stab(0.03)], { mod: { stab: 0.02 } }],
  ],
  fra_overtime: [
    ['Šedesátihodinový týden', 35, [stab(-0.02)], { mod: { prod: 0.02 } }],
    ['Nové letecké továrny', 49, [boost('sti3'), bld('afb')]],
    ['Tankové programy', 49, [boost('mtank')]],
    ['Zbrojní mobilizace', 70, [mil()], { mod: { prod: 0.02 } }],
  ],
  ita_axis: [
    ['Italsko-německý štáb', 49, [xp('land', 15), rel('GER', 10)]],
    ['Válka po boku Říše', 70, [ws(0.04)]],
  ],
  ita_stresa: [
    ['Francouzsko-italská dohoda', 35, [rel('FRA', 15)]],
    ['Hráz na Brenneru', 49, [stock('dela', 60), ws(0.02)]],
    ['Garant rakouské nezávislosti', 70, [rel('AUS', 25), rel('ENG', 15), ws(0.02)]],
  ],
  sov_collective: [
    ['Smlouvy o vzájemné pomoci', 35, [rel('FRA', 15), rel('CZE', 15)]],
    ['Lidové fronty v Evropě', 35, [pp(25)]],
    ['Vojenské mise na Západě', 49, [xp('land', 15)]],
    ['Fronta proti agresorům', 70, [ws(0.04), rel('ENG', 15)]],
  ],
  sov_pact: [
    ['Obchodní dohoda s Berlínem', 35, [civ(), rel('GER', 10)]],
    ['Nové pohraničí', 49, [ws(0.02), infra()]],
    ['Čas na přezbrojení', 49, [mil()]],
    ['Klid na západní hranici', 70, [stab(0.03)], { mod: { prod: 0.02 } }],
  ],
  usa_intervene: [
    ['Loďstvo dvou oceánů', 49, [boost('cv2')]],
    ['Branná povinnost v míru', 35, [man(0.003)]],
    ['Výcvikové tábory', 49, [xp('land', 20)]],
    ['Připravená demokracie', 70, [ws(0.04)], { mod: { ws: 0.02 } }],
  ],
  jap_bb: [
    ['Superbitevní lodě', 70, [boost('bb4', 0.2), bld('dok')]],
    ['Noční torpédové útoky', 35, [boost('nav_torp')]],
    ['Plán rozhodující bitvy', 49, [xp('sea', 25)]],
    ['Loďstvo velkých děl', 70, [boost('bb4'), xp('sea', 15)]],
  ],
  jap_cv: [
    ['Letci loďstva', 49, [xp('air', 20), boost('pal2')]],
    ['Rychlé svazy letadlových lodí', 49, [boost('cv3')]],
    ['Dálkové údery', 49, [boost('tac3', 0.2), xp('sea', 15)]],
    ['Vzdušná nadvláda nad mořem', 70, [boost('pal3'), xp('air', 20)]],
  ],
  jap_northern: [
    ['Kwantungská armáda', 35, [xp('land', 20)]],
    ['Zimní výcvik v Mandžusku', 49, [boost('inf_zima', 0.4)]],
    ['Tanky pro step', 49, [boost('mtank'), stock('ltanky', 30)]],
    ['Severní armáda', 70, [spirit('k_zimni_valka')]],
  ],
  jap_southern: [
    ['Výsadky na ostrovech', 49, [boost('nav_vysad')]],
    ['Ropná pole na jihu', 70, [ws(0.03), xp('sea', 15)]],
  ],
  chi_front: [
    ['Partyzáni za frontou', 49, [man(0.002), xp('land', 15)]],
    ['Válka celého národa', 70, [ws(0.04)], { mod: { ws: 0.02 } }],
  ],
  chi_purge: [
    ['Obkličovací tažení', 49, [xp('land', 20), stab(0.02)]],
    ['Hnutí za nový život', 35, [stab(0.03)]],
    ['Divize podle německého vzoru', 49, [xp('land', 20), boost('pusky2')]],
    ['Ústřední vláda', 70, [stab(0.03)], { mod: { stab: 0.02 } }],
  ],
  // ---------------------------------------------------------------- výchozí strom
  def_trade: [
    ['Obchodní komory v cizině', 35, [pp(20)]],
    ['Přístavní sklady', 49, [infra()]],
    ['Smluvní partneři', 35, [civ()]],
    ['Země obchodníků', 70, [pp(20)], { mod: { imp: -0.03 } }],
  ],
  def_autarky: [
    ['Náhražky dovozu', 35, [boost('synt1', 0.2)]],
    ['Domácí suroviny', 49, [boost('tez2', 0.2)], { mod: { extract: 0.02 } }],
    ['Vlastní továrny', 49, [civ()]],
    ['Soběstačná země', 70, [mil()], { mod: { prod: 0.01 } }],
  ],
  def_demo: [
    ['Svobodné odbory', 35, [stab(0.02)]],
    ['Demokratické volby', 35, [party('democracy', 5)]],
    ['Obrana republiky', 49, [ws(0.03)]],
    ['Svobodná společnost', 70, [stab(0.03)], { mod: { stab: 0.02 } }],
  ],
  def_auth: [
    ['Zmocňovací zákon', 35, [pp(30)]],
    ['Národní milice', 35, [man(0.002), ws(0.02)]],
    ['Kult vůdce', 49, [ws(0.03), stab(0.01)]],
    ['Pevný režim', 70, [ws(0.02)], { mod: { stab: 0.02 } }],
  ],
  def_left: [
    ['Dělnické výbory', 35, [stab(0.02), man(0.001)]],
    ['Půda rolníkům', 49, [stab(0.03)]],
    ['Lidové milice', 49, [man(0.003)]],
    ['Republika práce', 70, [civ()], { mod: { build: 0.02 } }],
  ],
  def_neutral: [
    ['Neutrální obchod', 35, [pp(25)]],
    ['Domobrana na hranicích', 35, [xp('land', 10), ws(0.02)]],
    ['Zprostředkování míru', 49, [stab(0.03)]],
    ['Ostrov míru', 70, [stab(0.03)], { mod: { stab: 0.02 } }],
  ],
  // ---------------------------------------------------------------- Polsko
  pol_france: [
    ['Úvěr z Rambouillet', 49, [mil(), rel('FRA', 10)]],
    ['Společné plány obrany', 35, [xp('land', 15), rel('FRA', 10)]],
    ['Britská záruka', 49, [rel('ENG', 25), ws(0.03)]],
    ['Spojenecká fronta na východě', 70, [ws(0.04), rel('FRA', 15), rel('ENG', 15)]],
  ],
  pol_intermarium: [
    ['Rada států Mezimoří', 35, [pp(20), rel('ROM', 10), rel('HUN', 10)]],
    ['Baltsko-černomořská železnice', 49, [infra()]],
    ['Společné zbrojní zakázky', 49, [mil(), rel('ROM', 10)]],
    ['Federace mezi moři', 70, [rel('ROM', 15), rel('HUN', 15), rel('LIT', 15), ws(0.03)]],
  ],
  pol_e_ozon: [
    ['Sjednocení legionářů', 35, [ws(0.03), party('gov', 3)]],
    ['Vojáci ve správě státu', 35, [stab(0.02), xp('land', 10)]],
    ['Branný fond', 49, [stock('pusky', 1500)]],
    ['Stát vojáků', 70, [ws(0.03)], { mod: { ws: 0.02 } }],
  ],
  pol_e_morges: [
    ['Návrat opozice do sejmu', 35, [stab(0.03)]],
    ['Koaliční vláda', 49, [stab(0.03), party('democracy', 4)]],
    ['Rolnické reformy', 49, [stab(0.02)], { mod: { stab: 0.01 } }],
    ['Svornost národa', 70, [ws(0.03), stab(0.02)]],
  ],
  // ---------------------------------------------------------------- Španělsko a Portugalsko
  spr_neutral: [
    ['Mezinárodní kontrola hranic', 35, [stab(0.03)]],
    ['Obnova zničených měst', 49, [civ()]],
    ['Usmíření stran', 49, [stab(0.04)]],
    ['Mír pro Španělsko', 70, [stab(0.03)], { mod: { stab: 0.02 } }],
  ],
  spr_axis: [
    ['Legie dobrovolníků', 35, [xp('land', 20), rel('GER', 10)]],
    ['Italské tanky a letadla', 49, [stock('ltanky', 30), xp('air', 15)]],
    ['Zbrojovky v Bilbau', 49, [mil()]],
    ['Nové Španělsko', 70, [ws(0.04), party('fascism', 5)]],
  ],
  spr_republic: [
    ['Mezinárodní brigády', 35, [man(0.002), xp('land', 10)]],
    ['Milice v pravidelné armádě', 49, [man(0.003)]],
    ['Francouzské dodávky', 49, [stock('pusky', 1500), rel('FRA', 10)]],
    ['Ubráněná republika', 70, [stab(0.04), ws(0.03)]],
  ],
  por_alliance: [
    ['Britské loděnice', 49, [boost('dd2'), rel('ENG', 10)]],
    ['Námořní spolupráce', 35, [xp('sea', 15)]],
    ['Atlantické ostrovy', 49, [bld('nb')]],
    ['Věrný spojenec', 70, [rel('ENG', 20), ws(0.03)]],
  ],
  por_iberia: [
    ['Hraniční dohoda', 35, [stab(0.02), rel('SPR', 10)]],
    ['Iberský obchod', 49, [civ()]],
    ['Společná neutralita', 49, [stab(0.03)]],
    ['Iberský blok', 70, [rel('SPR', 20), ws(0.02)], { mod: { stab: 0.01 } }],
  ],
  por_e_help: [
    ['Dobrovolníci za hranicí', 35, [xp('land', 15), ws(0.02)]],
    ['Zbraně přes hranici', 35, [rel('SPR', 15), pp(-10)]],
    ['Vděk Madridu', 49, [rel('SPR', 20), civ()]],
    ['Iberská pravice', 70, [party('fascism', 5), ws(0.03)]],
  ],
  por_e_nonint: [
    ['Pozorovatelé na hranici', 35, [stab(0.02)]],
    ['Londýnský výbor', 35, [rel('ENG', 10), pp(15)]],
    ['Uprchlíci z války', 49, [man(0.001), stab(-0.01)]],
    ['Mírová politika', 70, [stab(0.03)], { mod: { stab: 0.01 } }],
  ],
  // ---------------------------------------------------------------- střední Evropa a Balkán
  hun_axis: [
    ['Revizní liga', 35, [ws(0.03)]],
    ['Zbraně z Itálie', 49, [stock('pusky', 1500), rel('ITA', 10)]],
    ['Nárokované kraje', 49, [ws(0.03), rel('GER', 10)]],
    ['Velké Maďarsko', 70, [ws(0.04)], { mod: { ws: 0.02 } }],
  ],
  hun_west: [
    ['Vyslanec v Londýně', 35, [rel('ENG', 15)]],
    ['Polský most', 35, [rel('POL', 15), pp(15)]],
    ['Utajené zálohy', 49, [man(0.002), stock('pusky', 800)]],
    ['Plán vystoupení z války', 70, [stab(0.03), rel('ENG', 15)]],
  ],
  hun_e_ban: [
    ['Soudy s radikály', 35, [stab(0.03)]],
    ['Konzervativní vláda', 35, [party('gov', 4), stab(0.02)]],
    ['Umírněný tisk', 35, [stab(0.02)]],
    ['Klidná země', 70, [stab(0.03)], { mod: { stab: 0.02 } }],
  ],
  hun_e_arrow: [
    ['Ozbrojené stranické oddíly', 35, [ws(0.03), man(0.001)]],
    ['Stranický tisk', 35, [ws(0.03)]],
    ['Mobilizace národa', 49, [man(0.003), stab(-0.02)]],
    ['Válka do konce', 70, [ws(0.04)], { mod: { ws: 0.02 } }],
  ],
  rom_west: [
    ['Balkánský štáb', 35, [xp('land', 15)]],
    ['Obchod s balkánskými sousedy', 35, [civ()]],
    ['Společná obrana Dunaje', 49, [rel('YUG', 15), rel('GRE', 10), rel('TUR', 10)]],
    ['Pevný Balkán', 70, [ws(0.03), stab(0.02)]],
  ],
  rom_axis: [
    ['Ropné smlouvy s Berlínem', 35, [pp(25), rel('GER', 10)]],
    ['Německé zbraně', 49, [stock('dela', 60), stock('ltanky', 20)]],
    ['Německá vojenská mise', 49, [xp('land', 20)]],
    ['Ropný spojenec', 70, [rel('GER', 20), ws(0.03)]],
  ],
  rom_e_royal: [
    ['Fronta národní obrody', 35, [party('gov', 5)]],
    ['Královská mládež', 35, [man(0.001), ws(0.02)]],
    ['Opevnění Moldávie', 49, [stock('pdela', 60), ws(0.02)]],
    ['Trůn nade vším', 70, [stab(0.03)], { mod: { stab: 0.02 } }],
  ],
  rom_e_guard: [
    ['Legionářské pracovní tábory', 35, [infra(), ws(0.02)]],
    ['Zelené košile v ulicích', 35, [ws(0.03), stab(-0.02)]],
    ['Legionářský stát', 49, [party('fascism', 6), stab(-0.02)]],
    ['Válka za ztracené kraje', 70, [ws(0.04), man(0.002)]],
  ],
  rom_e_parl: [
    ['Nové volby', 35, [stab(0.03)]],
    ['Rolnická strana ve vládě', 35, [party('democracy', 5)]],
    ['Úvěry rolníkům', 49, [stab(0.03)]],
    ['Ústavní monarchie', 70, [stab(0.03)], { mod: { stab: 0.02 } }],
  ],
  yug_federal: [
    ['Zemské sněmy', 35, [stab(0.03)]],
    ['Samospráva národů', 49, [stab(0.03)]],
    ['Federální armáda', 49, [man(0.002), xp('land', 10)]],
    ['Svazek rovných národů', 70, [stab(0.03)], { mod: { stab: 0.02 } }],
  ],
  yug_central: [
    ['Královská garda', 35, [xp('land', 15)]],
    ['Jednotná správa', 35, [pp(30)]],
    ['Četnictvo v každé obci', 49, [stab(0.02), ws(0.01)]],
    ['Jugoslávská koruna', 70, [ws(0.03)], { mod: { ws: 0.02 } }],
  ],
  yug_e_accord: [
    ['Bánovina Chorvatsko', 35, [stab(0.03)]],
    ['Chorvatští ministři', 35, [stab(0.02), party('gov', 3)]],
    ['Srbsko-chorvatská spolupráce', 49, [stab(0.03)]],
    ['Smíření národů', 70, [stab(0.02)], { mod: { stab: 0.02 } }],
  ],
  yug_e_central: [
    ['Srbská správa provincií', 35, [pp(25)]],
    ['Zákony o státní jednotě', 35, [stab(-0.01), ws(0.02)]],
    ['Armáda v Chorvatsku', 49, [xp('land', 10), stab(0.01)]],
    ['Jeden stát, jedna vláda', 70, [ws(0.02)], { mod: { ws: 0.02 } }],
  ],
  yug_e_axis_trade: [
    ['Clearingové dohody', 35, [civ()]],
    ['Německé stroje', 49, [boost('ind_obr', 0.2), rel('GER', 5)]],
    ['Vývoz mědi a bauxitu', 35, [pp(25)], { mod: { extract: 0.02 } }],
    ['Hospodářsky v Ose', 70, [civ(), rel('GER', 10)]],
  ],
  yug_e_west_trade: [
    ['Francouzské úvěry', 35, [civ(), rel('FRA', 10)]],
    ['Britský kapitál v dolech', 49, [boost('tez2', 0.2)], { mod: { extract: 0.02 } }],
    ['Obchod přes Jadran', 35, [pp(20)]],
    ['Na straně Západu', 70, [rel('ENG', 15), rel('FRA', 15), ws(0.02)]],
  ],
  bul_e_friend: [
    ['Pakt věčného přátelství', 35, [rel('YUG', 15)]],
    ['Otevřená hranice', 35, [civ()]],
    ['Balkánský smír', 49, [stab(0.03)]],
    ['Mírové Bulharsko', 70, [stab(0.02)], { mod: { stab: 0.02 } }],
  ],
  bul_e_revanche: [
    ['Makedonská otázka', 35, [ws(0.03)]],
    ['Tajné zbrojení', 49, [stock('pusky', 1200), stock('dela', 50)]],
    ['Zbraně z Německa', 49, [stock('ltanky', 20), rel('GER', 10)]],
    ['Sjednocené Bulharsko', 70, [ws(0.04), man(0.002)]],
  ],
  gre_e_metaxas: [
    ['Linie na severní hranici', 49, [stock('dela', 80), ws(0.02)]],
    ['Třetí helénská civilizace', 35, [ws(0.03)]],
    ['Odhodlání k odporu', 70, [ws(0.03)], { mod: { ws: 0.02 } }],
  ],
  gre_e_venizel: [
    ['Návrat exulantů', 35, [stab(0.02)]],
    ['Parlamentní vláda', 35, [party('democracy', 4)]],
    ['Britské loďstvo v Pireu', 49, [rel('ENG', 15), xp('sea', 10)]],
    ['Svornost Řeků', 70, [stab(0.03)], { mod: { stab: 0.01 } }],
  ],
  alb_e_loans: [
    ['Italské silnice', 49, [infra()]],
    ['Italští důstojníci', 35, [xp('land', 15)]],
    ['Italské ropné vrty', 49, [pp(20)], { mod: { extract: 0.02 } }],
    ['Pod italskou ochranou', 70, [rel('ITA', 20), stab(0.02)]],
  ],
  alb_e_free: [
    ['Vlastní banka', 35, [stab(0.02)]],
    ['Strážní věže v horách', 49, [xp('land', 10), ws(0.02)]],
    ['Přátelé na Balkáně', 35, [rel('YUG', 10), rel('GRE', 10)]],
    ['Nezávislá Albánie', 70, [ws(0.03)], { mod: { ws: 0.02 } }],
  ],
  aus_e_habsburg: [
    ['Legitimistické spolky', 35, [stab(0.02)]],
    ['Návrat korunního prince', 49, [stab(0.03), ws(0.02)]],
    ['Spolek s Maďarskem', 49, [rel('HUN', 20)]],
    ['Rakouská koruna', 70, [ws(0.03)], { mod: { stab: 0.02 } }],
  ],
  aus_e_berlin: [
    ['Ministr z národní opozice', 35, [rel('GER', 10), stab(-0.02)]],
    ['Hospodářská spolupráce s Říší', 49, [civ()]],
    ['Manévry s Říší', 49, [xp('land', 15)]],
    ['Německý směr', 70, [rel('GER', 20), ws(0.02)]],
  ],
  aus_e_social: [
    ['Propuštění vězňů', 35, [stab(0.02)]],
    ['Obnovené odbory', 35, [stab(0.02), man(0.001)]],
    ['Dělnické prapory', 49, [man(0.002), ws(0.02)]],
    ['Rakousko všech', 70, [stab(0.03)], { mod: { stab: 0.02, ws: 0.01 } }],
  ],
  // ---------------------------------------------------------------- Turecko a Siam
  tur_west: [
    ['Britské úvěry na zbraně', 49, [mil()]],
    ['Britské letouny', 35, [xp('air', 15), boost('sti2', 0.2)]],
    ['Trojspolek s Londýnem a Paříží', 49, [rel('ENG', 15), rel('FRA', 15)]],
    ['Strážce úžin', 70, [ws(0.03), xp('sea', 15)]],
  ],
  tur_balance: [
    ['Balkánský pakt', 35, [rel('GRE', 15), rel('ROM', 10), rel('YUG', 10)]],
    ['Východní pakt', 35, [rel('PER', 15), rel('IRQ', 15), rel('AFG', 10)], { info: 'Smlouva o neútočení se sousedy na východě.' }],
    ['Obchod s oběma stranami', 49, [civ()]],
    ['Mír na Blízkém východě', 70, [stab(0.03)], { mod: { stab: 0.02 } }],
  ],
  tur_e_chief: [
    ['Republikánská lidová strana', 35, [party('gov', 4)]],
    ['Lidové domy', 35, [stab(0.02)], { mod: { research: 0.01 } }],
    ['Pětiletý průmyslový plán', 49, [civ()]],
    ['Kemalistický stát', 70, [stab(0.03)], { mod: { stab: 0.02 } }],
  ],
  tur_e_second: [
    ['Opoziční noviny', 35, [stab(0.01), pp(10)]],
    ['Volby s více kandidáty', 35, [party('democracy', 5)]],
    ['Uvolnění obchodu', 49, [civ()]],
    ['Turecká demokracie', 70, [stab(0.03)], { mod: { stab: 0.01, research: 0.01 } }],
  ],
  sia_japan: [
    ['Japonští poradci', 35, [xp('land', 10), rel('JAP', 10)]],
    ['Japonské lodě a letadla', 49, [xp('sea', 10), xp('air', 10)]],
    ['Ztracená území', 49, [ws(0.04)]],
    ['Thajský nacionalismus', 70, [ws(0.03)], { mod: { ws: 0.02 } }],
  ],
  sia_west: [
    ['Britští obchodníci', 35, [civ(), rel('ENG', 10)]],
    ['Hraniční dohoda s Francií', 35, [stab(0.02), rel('FRA', 10)]],
    ['Americké letouny', 49, [xp('air', 15), rel('USA', 10)]],
    ['Nezávislé království', 70, [stab(0.03)], { mod: { stab: 0.02 } }],
  ],
  // ---------------------------------------------------------------- západní a severní Evropa
  ire_e_peace: [
    ['Anglo-irská dohoda', 35, [rel('ENG', 15), civ()]],
    ['Vývoz dobytka', 35, [pp(20)]],
    ['Irské loďstvo', 49, [boost('dd2', 0.2), xp('sea', 10)]],
    ['Dobrý soused', 70, [stab(0.03)], { mod: { stab: 0.01 } }],
  ],
  ire_e_self: [
    ['Cukrovary a mlýny', 35, [civ()]],
    ['Elektrifikace venkova', 49, [civ(), infra()]],
    ['Irský průmysl', 49, [mil()]],
    ['Soběstačný ostrov', 70, [stab(0.02)], { mod: { imp: -0.03 } }],
  ],
  hol_e_gold: [
    ['Pevný gulden', 35, [stab(0.02), pp(15)]],
    ['Úspory státu', 35, [pp(30)]],
    ['Banky z Amsterdamu', 49, [civ()]],
    ['Pevná měna', 70, [stab(0.02)], { mod: { stab: 0.01, build: 0.01 } }],
  ],
  hol_e_works: [
    ['Nové poldery', 49, [infra(), stab(0.02)]],
    ['Práce pro nezaměstnané', 35, [stab(0.03)]],
    ['Nové přístavy a kanály', 49, [civ()]],
    ['Země, která se staví', 70, [civ()], { mod: { build: 0.02 } }],
  ],
  bel_e_rex: [
    ['Rexistické noviny', 35, [ws(0.02), party('fascism', 4)]],
    ['Volební tažení', 35, [stab(-0.02), pp(20)]],
    ['Rexistické oddíly', 49, [man(0.001), ws(0.02)]],
    ['Rex u moci', 70, [party('fascism', 6), ws(0.03)]],
  ],
  bel_e_unity: [
    ['Koaliční kabinet', 35, [stab(0.03)]],
    ['Jazykové zákony', 49, [stab(0.03)]],
    ['Obrana neutrality', 49, [ws(0.03)]],
    ['Jedna Belgie', 70, [stab(0.03)], { mod: { stab: 0.02 } }],
  ],
  swi_e_transit: [
    ['Zisky z tranzitu', 35, [pp(25)]],
    ['Švýcarské banky', 49, [civ()]],
    ['Přesné stroje pro sousedy', 49, [boost('ind_obr')]],
    ['Bohatá neutralita', 70, [civ()], { mod: { build: 0.01 } }],
  ],
  swi_e_strict: [
    ['Kontrola vývozu', 35, [stab(0.02)]],
    ['Zásoby na válku', 49, [stock('pusky', 1000), stock('podpora', 50)]],
    ['Ozbrojená hranice', 49, [ws(0.03), xp('land', 10)]],
    ['Neutrální pevnost', 70, [ws(0.03)], { mod: { ws: 0.02 } }],
  ],
  den_e_pact: [
    ['Obchod s Říší', 35, [civ()]],
    ['Omezení armády', 35, [pp(30), ws(-0.01)]],
    ['Klid na hranici', 49, [stab(0.03)]],
    ['Vzorná neutralita', 70, [stab(0.02)], { mod: { stab: 0.02 } }],
  ],
  den_e_nordic: [
    ['Severské ministerské rady', 35, [pp(15), rel('SWE', 10)]],
    ['Společná protiletadlová obrana', 49, [bld('aa')]],
    ['Severská zbrojní výroba', 49, [mil()]],
    ['Severský obranný svaz', 70, [rel('SWE', 15), rel('NOR', 15), ws(0.03)]],
  ],
  nor_e_labour: [
    ['Krizová dohoda', 35, [stab(0.03)]],
    ['Veřejné práce na severu', 49, [infra()]],
    ['Rybářská družstva', 35, [stab(0.02)], { mod: { extract: 0.01 } }],
    ['Norský model', 70, [stab(0.03)], { mod: { stab: 0.02 } }],
  ],
  nor_e_ns: [
    ['Stranická garda', 35, [ws(0.02), man(0.001)]],
    ['Národní tábory', 35, [ws(0.02)]],
    ['Ozbrojené oddíly strany', 49, [man(0.002)]],
    ['Nový řád na severu', 70, [party('fascism', 6), ws(0.03)]],
  ],
  swe_e_allow: [
    ['Vlaky přes Švédsko', 35, [pp(20), rel('GER', 5)]],
    ['Zakázky pro Říši', 49, [civ()]],
    ['Ruda za uhlí', 49, [pp(20)], { mod: { extract: 0.02 } }],
    ['Neutralita pod tlakem', 70, [stab(0.02)], { mod: { stab: 0.01 } }],
  ],
  swe_e_deny: [
    ['Zavřená nádraží', 35, [ws(0.02)]],
    ['Pohotovost armády', 35, [xp('land', 15), ws(0.02)]],
    ['Letectvo nad severem', 49, [xp('air', 15), boost('sti3', 0.2)]],
    ['Neohrožená neutralita', 70, [ws(0.03)], { mod: { ws: 0.02 } }],
  ],
  fin_e_reconcile: [
    ['Rudo-zelená koalice', 35, [stab(0.03)]],
    ['Odbory a zaměstnavatelé', 35, [stab(0.02), civ()]],
    ['Jednota národa', 49, [ws(0.03)]],
    ['Duch zimní války', 70, [spirit('k_zimni_valka')]],
  ],
  fin_e_lapua: [
    ['Hnutí lidové vlasti', 35, [party('fascism', 4), ws(0.02)]],
    ['Akademická karelská společnost', 35, [ws(0.02)]],
    ['Velké Finsko', 49, [ws(0.04), man(0.002)]],
    ['Válka za Karélii', 70, [ws(0.03), xp('land', 15)]],
  ],
  est_e_assembly: [
    ['Dvoukomorový parlament', 35, [stab(0.03)]],
    ['Volby do sněmu', 35, [party('democracy', 4)]],
    ['Kulturní autonomie menšin', 49, [stab(0.02)]],
    ['Estonská demokracie', 70, [stab(0.03)], { mod: { stab: 0.01 } }],
  ],
  est_e_vaps: [
    ['Veteráni války za nezávislost', 35, [ws(0.03)]],
    ['Pochody veteránů', 35, [ws(0.02), stab(-0.01)]],
    ['Ozbrojený svaz veteránů', 49, [man(0.002)]],
    ['Vláda veteránů', 70, [party('fascism', 5), ws(0.02)]],
  ],
  lat_e_leader: [
    ['Komory povolání', 35, [stab(0.02)]],
    ['Hospodářství v rukou státu', 49, [civ()]],
    ['Mládež vůdce', 35, [man(0.001), ws(0.02)]],
    ['Národ jednoho vůdce', 70, [stab(0.02)], { mod: { stab: 0.02 } }],
  ],
  lat_e_saeima: [
    ['Svobodné strany', 35, [stab(0.01), party('democracy', 3)]],
    ['Volby do Saeimy', 35, [stab(0.02)]],
    ['Zemědělská reforma', 49, [stab(0.02)], { mod: { extract: 0.01 } }],
    ['Lotyšská republika', 70, [stab(0.03)], { mod: { stab: 0.01 } }],
  ],
  lit_e_vilnius: [
    ['Svaz osvobození Vilniusu', 35, [ws(0.03)]],
    ['Střelci v každé obci', 35, [man(0.002)]],
    ['Armáda pro Vilnius', 49, [xp('land', 15), stock('pusky', 800)]],
    ['Nevzdat se nároku', 70, [ws(0.03)], { mod: { ws: 0.02 } }],
  ],
  lit_e_warsaw: [
    ['Diplomatické styky', 35, [rel('POL', 15)]],
    ['Obchod přes hranici', 35, [civ()]],
    ['Společná obrana Baltu', 49, [rel('POL', 10), ws(0.02)]],
    ['Litevsko-polská dohoda', 70, [rel('POL', 20), stab(0.02)]],
  ],
};
