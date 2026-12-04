// P23: pokračování nových voleb světa (P20/P21, id `…_w_klíč`) pod koncem jejich cesty.
// Klíč = id volby bez předpony země a bez čísla; `klíč:ZEMĚ` má přednost (stejný klíč u velmoci a u dominií).
// Poslední řádek je vrchol cesty. Řádek: [název, dny, účinky, doplňky { info, mod }]. Vlastní obsah, názvy a čísla.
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
const xp = (b, n = 15) => ({ t: 'xp', b, n });
const bld = (k, n = 1) => ({ t: 'bld', k, n });
const relN = (i, v) => ({ t: 'rel', tag: `$N${i}`, v });

export const W_DEEP = {
  // velmoci
  w_blitz: [
    ['Tankové armády', 49, [boost('mtank3'), xp('land', 20)]],
    ['Letecké sbory pro tankové klíny', 49, [boost('air_pan'), boost('tac3', 0.2)]],
    ['Tažení na týdny, ne na roky', 70, [xp('land', 25), boost('mech2')], { info: 'Tankové armády a letectvo rozhodnou válku dřív, než se nepřítel vzpamatuje.' }],
  ],
  w_attrition: [
    ['Sklady na dlouhou válku', 49, [stock('pusky', 3000), stock('dela', 200)]],
    ['Náhradní hmoty', 49, [boost('synt2'), boost('ind_kauc', 0.2)]],
    ['Válka na roky', 70, [mil()], { mod: { prod: 0.02 } }],
  ],
  w_wonder: [
    ['Proudové stíhací letouny', 49, [boost('el_jet'), boost('air_turbo', 0.2)]],
    ['Ponorky s novým pohonem', 49, [boost('ss4'), xp('sea', 10)]],
    ['Zbraně příští války', 70, [boost('rakety2', 0.4), slot(0.2)]],
  ],
  w_deep: [
    ['Mechanizované sbory nového typu', 49, [boost('mech2'), stock('auta', 300)]],
    ['Dělostřelecké průlomové divize', 49, [boost('art_rak'), stock('dela', 300)]],
    ['Tažení přes celou frontu', 70, [xp('land', 30)]],
  ],
  w_fort: [
    ['Opevněné oblasti na staré hranici', 49, [stock('pdela', 100), boost('inf_pzbr')]],
    ['Sibiřské divize', 49, [man(0.003), boost('inf_zima')]],
    ['Obrana každého města', 70, [ws(0.04)], { mod: { stab: 0.02 } }],
  ],
  w_east: [
    ['Tankové závody na Uralu', 49, [mil(), stock('mtanky', 40)]],
    ['Továrny za Volhou', 49, [mil()]],
    ['Arzenál za horami', 70, [mil(2)]],
  ],
  w_fleet: [
    ['Domácí loďstvo v pohotovosti', 49, [xp('sea', 20)]],
    ['Bitevní lodě nové třídy', 49, [boost('bb4'), bld('dok')]],
    ['Vláda nad oceány', 70, [xp('sea', 25), boost('nav_radar')]],
  ],
  w_air: [
    ['Řetěz radiolokátorů', 49, [boost('el_radar2'), bld('radar')]],
    ['Bombardovací velitelství', 49, [boost('str3'), xp('air', 15)]],
    ['Nebe nad ostrovy', 70, [xp('air', 25), bld('afb')]],
  ],
  w_commonwealth: [
    ['Výcvik letců v dominiích', 49, [xp('air', 15)]],
    ['Zbrojní zakázky v dominiích', 49, [mil()]],
    ['Rodina národů', 70, [ws(0.03)], { mod: { stab: 0.02 } }],
  ],
  w_line: [
    ['Pevnosti až k moři', 49, [stock('pdela', 80), boost('inf_pzbr')]],
    ['Posádky pevností', 49, [man(0.002), xp('land', 15)]],
    ['Hranice z betonu a oceli', 70, [ws(0.04), bld('aa')]],
  ],
  w_armor: [
    ['Obrněné divize republiky', 49, [boost('mtank2'), stock('mtanky', 40)]],
    ['Vysílačky do všech tanků', 49, [boost('tank_rad'), xp('land', 10)]],
    ['Pancéřová armáda', 70, [xp('land', 25), boost('htank')]],
  ],
  'w_empire:FRA': [
    ['Koloniální pluky', 49, [man(0.003)]],
    ['Zbrojovky v severní Africe', 49, [mil()]],
    ['Impérium ve zbrani', 70, [ws(0.03), man(0.003)]],
  ],
  w_navy: [
    ['Křižníky rychlé jako vítr', 49, [boost('ca3')]],
    ['Útočné čluny a bojoví potápěči', 49, [boost('nav_torp'), xp('sea', 15)]],
    ['Moře, které patří Itálii', 70, [xp('sea', 25), bld('dok')]],
  ],
  w_africa: [
    ['Pouštní motorizované kolony', 49, [stock('auta', 200), boost('mech', 0.2)]],
    ['Sklady vody a paliva', 49, [stock('podpora', 150), infra()]],
    ['Pouštní armáda', 70, [xp('land', 25)], { mod: { mob: 0.02 } }],
  ],
  w_home: [
    ['Pobřežní divize', 49, [man(0.002), stock('dela', 150)]],
    ['Alpské pevnosti', 49, [boost('inf_hory'), stock('pdela', 60)]],
    ['Nedobytný poloostrov', 70, [ws(0.04)], { mod: { stab: 0.02 } }],
  ],
  w_democracy: [
    ['Lodě stavěné po tisících', 49, [civ(), bld('dok')]],
    ['Bombardéry z automobilek', 49, [mil(), boost('str2', 0.2)]],
    ['Továrna celého světa', 70, [mil(2)], { mod: { prod: 0.02 } }],
  ],
  w_fortress: [
    ['Pobřežní dělostřelectvo obou oceánů', 49, [stock('dela', 200), bld('aa')]],
    ['Hlídkové letouny nad oceánem', 49, [boost('air_prz'), bld('afb')]],
    ['Nedobytná Amerika', 70, [ws(0.03), xp('sea', 20)]],
  ],
  w_pacific: [
    ['Námořní pěchota na ostrovech', 49, [boost('nav_vysad'), xp('land', 15)]],
    ['Úderné svazy letadlových lodí', 49, [boost('cv3'), xp('sea', 15)]],
    ['Vítězství v Tichomoří', 70, [xp('sea', 25), xp('air', 15)]],
  ],
  w_oil: [
    ['Palivo z mandžuského uhlí', 49, [boost('synt2')]],
    ['Tankery pro válečné loďstvo', 49, [civ(), xp('sea', 10)]],
    ['Palivové zásoby na roky', 70, [boost('ind_destil'), civ()], { mod: { extract: 0.03 } }],
  ],
  w_sphere: [
    ['Asijské pomocné sbory', 49, [man(0.003)]],
    ['Rýže a kaučuk z jihu', 49, [boost('ind_kauc'), civ()]],
    ['Říše od stepí po moře', 70, [ws(0.04)], { mod: { imp: 0.02 } }],
  ],
  w_trade: [
    ['Obchodní flotila pod vlastní vlajkou', 49, [civ(), xp('sea', 10)]],
    ['Domy pro dělníky v přístavech', 49, [stab(0.03)]],
    ['Mírové bohatství ostrovů', 70, [civ(2)], { mod: { cons: -0.01 } }],
  ],
  w_west: [
    ['Spojenečtí instruktoři', 49, [xp('land', 20)]],
    ['Zbraně po horské silnici', 49, [stock('pusky', 3000), stock('dela', 150)]],
    ['Divize nového vzoru', 70, [xp('land', 25), boost('inf_zak')]],
  ],
  w_interior: [
    ['Arzenály v horách', 49, [mil()]],
    ['Univerzity v exilu', 49, [boost('vyz_univ'), slot(0.15)]],
    ['Vnitrozemí, které vydrží', 70, [civ(), mil()]],
  ],
  w_united: [
    ['Partyzáni v týlu', 49, [man(0.003), xp('land', 10)]],
    ['Fronta všech Číňanů', 49, [stab(0.03), pp(15)]],
    ['Neporazitelný národ', 70, [man(0.004)], { mod: { man: 0.02 } }],
  ],
  // evropské nevelmoci
  w_armed: [
    ['Prapory pohraničníků', 49, [man(0.002), xp('land', 10)]],
    ['Sklady v horách a lesích', 49, [stock('pusky', 1500), stock('dela', 100)]],
    ['Zátarasy na silnicích', 49, [stock('pdela', 60), boost('sup_zen', 0.2)]],
    ['Ozbrojený ostrov míru', 70, [ws(0.04)], { mod: { stab: 0.02 } }],
  ],
  w_guarantee: [
    ['Vojenské mise ochránců', 49, [xp('land', 15)]],
    ['Zbraně od ochránců', 49, [stock('pusky', 1500), stock('pdela', 40)]],
    ['Letiště pro spojence', 49, [bld('afb')]],
    ['Pevné místo v táboře velmocí', 70, [ws(0.03)], { mod: { stab: 0.02 } }],
  ],
  w_bloc: [
    ['Společná zbrojní výroba', 49, [mil()]],
    ['Obchodní unie sousedů', 49, [civ(), relN(1, 15)]],
    ['Sjednocené velení', 49, [xp('land', 15), relN(2, 15)]],
    ['Blok, který drží spolu', 70, [ws(0.04)], { mod: { stab: 0.02 } }],
  ],
  // Asie
  w_reform: [
    ['Moderní úřednictvo', 49, [pp(25)]],
    ['Železnice do provincií', 49, [infra()]],
    ['Nemocnice a školy', 49, [stab(0.02), boost('vyz_univ', 0.2)]],
    ['Stát nové doby', 70, [civ()], { mod: { research: 0.02 } }],
  ],
  w_tradition: [
    ['Rada moudrých', 49, [stab(0.03)]],
    ['Školy při klášterech', 35, [stab(0.02), pp(10)]],
    ['Řemeslné cechy', 49, [civ()]],
    ['Věčná země', 70, [stab(0.03)], { mod: { stab: 0.02 } }],
  ],
  w_patron: [
    ['Poradci od ochránce', 49, [xp('land', 15)]],
    ['Úvěry od ochránce', 49, [civ()]],
    ['Výcvik letců v cizině', 49, [xp('air', 15)]],
    ['Věrný chráněnec', 70, [ws(0.03), mil()]],
  ],
  w_regular: [
    ['Kadetní sbor', 49, [xp('land', 15)]],
    ['Dělostřelecký pluk', 49, [stock('dela', 150), boost('dela2', 0.2)]],
    ['Ženijní prapor', 49, [boost('sup_zen'), boost('sup_most', 0.2)]],
    ['Armáda podle řádů', 70, [xp('land', 25)], { mod: { mob: 0.02 } }],
  ],
  w_irregular: [
    ['Zbraně ukryté ve vesnicích', 49, [stock('pusky', 1500)]],
    ['Jízdní zvědové', 49, [xp('land', 15)]],
    ['Zvědové v horách', 35, [boost('inf_hory', 0.2), pp(10)]],
    ['Válka tisíce šarvátek', 70, [man(0.003)], { mod: { man: 0.02 } }],
  ],
  // Amerika
  w_export: [
    ['Vývozní přístav', 49, [civ()]],
    ['Smlouvy o dodávkách', 49, [pp(20), relN(1, 10)]],
    ['Vývozní daň pro rozpočet', 49, [civ()]],
    ['Bohatství z vývozu', 70, [civ()], { mod: { imp: 0.02 } }],
  ],
  w_industry: [
    ['Cementárny', 49, [civ()]],
    ['Textilní továrny', 49, [civ()]],
    ['Zbrojní dílny republiky', 49, [mil()]],
    ['Průmyslová republika', 70, [civ()], { mod: { prod: 0.02 } }],
  ],
  w_nation: [
    ['Národní těžební společnost', 49, [boost('tez2'), civ()]],
    ['Národní banka rozvoje', 49, [civ()]],
    ['Půda pro bezzemky', 49, [stab(0.03)]],
    ['Hospodářství bez cizích pánů', 70, [civ()], { mod: { extract: 0.02 } }],
  ],
  w_civil: [
    ['Vojenská akademie republiky', 49, [xp('land', 15)]],
    ['Armáda mimo stranické spory', 49, [stab(0.03)]],
    ['Moderní výzbroj pluků', 49, [stock('pusky', 1500), boost('inf_zak', 0.2)]],
    ['Armáda, která slouží zákonu', 70, [xp('land', 20)], { mod: { stab: 0.02 } }],
  ],
  w_guard: [
    ['Gardové prapory', 49, [man(0.002), xp('land', 10)]],
    ['Vojenská policie', 49, [stab(0.03)]],
    ['Kasárna v každém městě', 49, [stock('pusky', 1000), ws(0.02)]],
    ['Pevná ruka gardy', 70, [stab(0.02), ws(0.03)]],
  ],
  w_people: [
    ['Milice z vesnic', 49, [man(0.003)]],
    ['Vesnické sklady zbraní', 49, [stock('pusky', 1500)]],
    ['Nedělní výcvik', 35, [xp('land', 10), stab(0.01)]],
    ['Ozbrojený lid', 70, [man(0.003)], { mod: { man: 0.02 } }],
  ],
  // Blízký východ
  w_concession: [
    ['Podíl na výnosech koncesí', 49, [civ()]],
    ['Cizí technici školí domácí', 49, [boost('vyz2', 0.2), boost('tez2', 0.2)]],
    ['Přístav pro tankery', 49, [civ()]],
    ['Zlaté koncese', 70, [civ()], { mod: { extract: 0.02 } }],
  ],
  w_ownmine: [
    ['Domácí důlní inženýři', 49, [boost('tez2')]],
    ['Státní těžební podnik', 49, [civ()]],
    ['Výnosy z těžby pro armádu', 49, [mil()]],
    ['Bohatství v domácích rukou', 70, [civ()], { mod: { extract: 0.03 } }],
  ],
  w_water: [
    ['Přehrady na řekách', 49, [civ(), infra()]],
    ['Kanály do pouště', 49, [stab(0.02), civ()]],
    ['Bavlna a obilí na vývoz', 49, [civ()]],
    ['Zahrada v poušti', 70, [stab(0.03)], { mod: { cons: -0.02 } }],
  ],
  w_ruler: [
    ['Osobní garda vládce', 49, [xp('land', 15), stab(0.02)]],
    ['Dvorní rada', 49, [pp(25)]],
    ['Vládcovy dílny', 49, [mil()]],
    ['Neomezená moc', 70, [pp(30), stab(0.02)], { mod: { stab: 0.02 } }],
  ],
  w_assembly: [
    ['Nový volební řád', 49, [stab(0.02), pp(15)]],
    ['Soudní reforma', 49, [stab(0.03)]],
    ['Rozpočet schválený sněmem', 49, [civ()]],
    ['Koruna pod ústavou', 70, [stab(0.03)], { mod: { stab: 0.02 } }],
  ],
  w_national: [
    ['Armáda bez cizích důstojníků', 49, [xp('land', 15)]],
    ['Odchod cizích posádek', 49, [stab(0.03), ws(0.02)]],
    ['Národní banka', 49, [civ()]],
    ['Svrchovaný stát', 70, [stab(0.03)], { mod: { stab: 0.02 } }],
  ],
  // dominia
  w_empire: [
    ['Dobrovolníci pro impérium', 49, [man(0.002), xp('land', 10)]],
    ['Konvoje do mateřské země', 49, [xp('sea', 15)]],
    ['Zbrojní zakázky z Londýna', 49, [mil()]],
    ['Věrné dominium', 70, [ws(0.03)], { mod: { stab: 0.02 } }],
  ],
  w_ownway: [
    ['Vlastní diplomatická služba', 49, [pp(20)]],
    ['Vlastní zbrojovky', 49, [mil()]],
    ['Vlastní válečné loďstvo', 49, [xp('sea', 15), bld('dok')]],
    ['Národ na vlastních nohou', 70, [civ()], { mod: { stab: 0.02 } }],
  ],
  w_school: [
    ['Letecké školy daleko od války', 49, [xp('air', 15)]],
    ['Cvičné letouny z domácích továren', 49, [mil()]],
    ['Instruktoři pro celé impérium', 49, [xp('air', 15), boost('air_nhl', 0.2)]],
    ['Škola nebe', 70, [xp('air', 25)], { mod: { research: 0.01 } }],
  ],
  w_arsenal: [
    ['Zbrojovky z mírových továren', 49, [mil()]],
    ['Lodě z domácích loděnic', 49, [bld('dok'), xp('sea', 10)]],
    ['Tanky pro spojence', 49, [stock('ltanky', 40), mil()]],
    ['Kovárna impéria', 70, [mil()], { mod: { prod: 0.02 } }],
  ],
  w_expedition: [
    ['Výcvikové tábory pro výpravy', 49, [xp('land', 15)]],
    ['Lodě pro přesun vojsk', 49, [xp('sea', 10), stock('podpora', 100)]],
    ['Veteráni ze všech front', 49, [xp('land', 20)]],
    ['Sbor slávy', 70, [xp('land', 25), ws(0.03)]],
  ],
};
