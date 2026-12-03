// P20: další vlastní národní cíle evropských zemí – nové větve s volbami (vzájemně se vylučující cíle `excl`), u Československa
// navázané na dosavadní strom. Vlastní obsah, názvy a čísla; skutečné osoby jen jménem (poradci jsou v datech poradců).
// Řádek: [id, název, dny, předpoklady, účinky, doplňky { info, mod, excl, any }] – stejně jako `grow` ve focuses_big.js.
// Cíle se připojují na konec stromu: AI je bere až po dosavadních cílech, historická AI se tím nemění.
const civ = (n = 1) => ({ t: 'factory', k: 'civ', n });
const mil = (n = 1) => ({ t: 'factory', k: 'mil', n });
const stab = (v) => ({ t: 'stab', v });
const ws = (v) => ({ t: 'ws', v });
const pp = (v) => ({ t: 'pp', v });
const man = (v) => ({ t: 'man', v });
const infra = (n = 1) => ({ t: 'infra', n });
const stock = (eq, n) => ({ t: 'stock', eq, n });
const boost = (id, v = 0.3) => ({ t: 'boost', id, v });
const xp = (b, n = 20) => ({ t: 'xp', b, n });
const spirit = (id, days) => (days ? { t: 'spirit', id, days } : { t: 'spirit', id });
const bld = (k, n = 1) => ({ t: 'bld', k, n });
const adv = (s, id) => ({ t: 'adv', slot: s, id });
const party = (i, v) => ({ t: 'party', i, v });
const slot = (v = 0.25) => ({ t: 'boostslot', v });
const ev = (id, days = 3) => ({ t: 'event', id, days });   // událost s volbami za několik dní po splnění cíle
const NAMES = {
  GER: 'Německo', SOV: 'SSSR', FRA: 'Francie', ENG: 'Británie', ITA: 'Itálie', USA: 'Spojené státy', POL: 'Polsko', CZE: 'Československo',
  HUN: 'Maďarsko', ROM: 'Rumunsko', YUG: 'Jugoslávie', BUL: 'Bulharsko', GRE: 'Řecko', AUS: 'Rakousko', SWE: 'Švédsko', NOR: 'Norsko',
  FIN: 'Finsko', DEN: 'Dánsko', ICE: 'Island', HOL: 'Nizozemsko', BEL: 'Belgie', TUR: 'Turecko', LIT: 'Litva',
};
const rel = (tag, v) => ({ t: 'rel', tag, nm: NAMES[tag] || tag, v });

export const EURO_GROW = {
  // ---------------------------------------------------------------- Československo
  CZE: [
    // národy republiky (politika)
    ['cze_e_nations', 'Republika mnoha národů', 35, ['cze_unity'], [stab(0.03), pp(30), ev('cze_e_ev_border', 5)], { info: 'Češi, Slováci, Němci, Maďaři i Rusíni – soužití je zkouškou mladé republiky.' }],
    ['cze_e_activists', 'Dohoda s německými aktivisty', 35, ['cze_e_nations'], [stab(0.04), rel('GER', 10), party('gov', 4)], { excl: ['cze_e_border'], info: 'Německé strany věrné republice dostanou ministerstva a státní zakázky pro pohraničí.' }],
    ['cze_e_border', 'Pevná správa pohraničí', 35, ['cze_e_nations'], [ws(0.04), stab(-0.02)], { excl: ['cze_e_activists'], info: 'Četnictvo a finanční stráž převezmou dohled nad pohraničím.' }],
    ['cze_e_statute', 'Národnostní statut', 49, ['cze_e_activists'], [stab(0.04)], { mod: { stab: 0.02 }, info: 'Úřady, školy i soudy v pohraničí jednají v jazyce většiny obyvatel.' }],
    ['cze_e_sos', 'Stráž obrany státu', 35, ['cze_e_border'], [spirit('e_sos'), man(0.001)], { info: 'Dobrovolní strážci posílí četníky a finanční stráž na hranicích.' }],
    ['cze_e_slovak', 'Slovenská otázka', 35, ['cze_e_nations'], [pp(25)]],
    ['cze_e_autonomy', 'Slovenská autonomie', 49, ['cze_e_slovak'], [stab(0.05), spirit('e_slovensky_snem')], { excl: ['cze_e_unitary'], info: 'Bratislava dostane vlastní sněm a vládu; Slováci se cítí doma, centralisté reptají.' }],
    ['cze_e_unitary', 'Jednotný stát', 49, ['cze_e_slovak'], [pp(40), man(0.002), stab(-0.03)], { excl: ['cze_e_autonomy'], info: 'Jeden úřad, jedna armáda, jedna škola – a slovenská nespokojenost.' }],
    ['cze_e_ruthenia', 'Rozvoj Podkarpatské Rusi', 35, ['cze_e_slovak'], [infra(), stab(0.02)], { info: 'Silnice, školy a nemocnice v nejchudším koutě republiky.' }],
    ['cze_e_hungarians', 'Maďarské školy a spolky', 35, [], [rel('HUN', 15), stab(0.02)], { any: ['cze_e_autonomy', 'cze_e_unitary'] }],
    // zbrojní kovárna (průmysl)
    ['cze_e_forge', 'Zbrojní kovárna Evropy', 35, ['cze_brno'], [mil(), ev('cze_e_ev_buyers', 4)], { info: 'Plzeň, Brno a Praha dodávají zbraně armádám půl světa.' }],
    ['cze_e_ckd', 'Tanky z Libně', 49, ['cze_e_forge'], [boost('ltank2', 0.4), stock('ltanky', 40)], { info: 'Pražská strojírna staví lehké tanky pro domov i pro cizinu.' }],
    ['cze_e_tatra', 'Nákladní vozy z Kopřivnice', 35, ['cze_e_forge'], [boost('auta2', 0.4), stock('auta', 300)]],
    ['cze_e_aero', 'Letecké továrny', 49, ['cze_e_forge'], [boost('sti2', 0.3), bld('afb')], { info: 'Letňany, Vysočany a Čakovice – stíhačky i bombardéry vlastní konstrukce.' }],
    ['cze_e_sell', 'Zbraně na vývoz', 35, ['cze_e_ckd'], [pp(40), civ(), rel('ROM', 10), rel('YUG', 10)], { excl: ['cze_e_keep'], info: 'Zakázky z ciziny plní státní pokladnu a kupují přátele.' }],
    ['cze_e_keep', 'Zbraně pro vlastní armádu', 35, ['cze_e_ckd'], [stock('pusky', 2500), stock('dela', 120), ws(0.03)], { excl: ['cze_e_sell'], info: 'Co se vyrobí, zůstane doma.' }],
    ['cze_e_licence', 'Licence pro spojence', 35, ['cze_e_sell'], [rel('FRA', 10), rel('SOV', 15), pp(30)], { info: 'Výkresy tanků a letadel za devizy a za přátelství.' }],
    ['cze_e_depots', 'Skladiště výzbroje', 35, ['cze_e_keep'], [stock('podpora', 120), stock('pdela', 100)]],
    ['cze_e_slovakia', 'Zbrojovky na Slovensku', 70, ['cze_e_tatra'], [mil(), civ()], { info: 'Nové závody v Dubnici a Považské Bystrici, daleko od německé hranice.' }],
    ['cze_e_bata', 'Baťův Zlín', 49, ['cze_skoda'], [civ(), adv('ind', 'cze_jan_antonin_bata')], { info: 'Obuvnický koncern staví továrny, školy i letiště – a jeho šéf radí vládě.' }],
    ['cze_e_steel', 'Vítkovické železárny', 35, ['cze_e_bata'], [boost('tez1', 0.4)], { mod: { extract: 0.04 } }],
    ['cze_e_chem', 'Semtínská chemie', 49, ['cze_e_steel'], [stock('dela', 80)], { mod: { prod: 0.02 }, info: 'Výbušniny a střelivo z pardubické chemičky.' }],
    // armáda republiky
    ['cze_e_plan', 'Plán obrany státu', 35, ['cze_fort'], [adv('army', 'cze_ludvik_krejci'), xp('land', 20)], { info: 'Náčelník hlavního štábu chystá obranu proti útoku ze tří stran.' }],
    ['cze_e_legions', 'Odkaz legií', 35, ['cze_e_plan'], [spirit('e_legie')], { info: 'Legionáři z Ruska, Francie a Itálie vedou pluky a drží důstojnický sbor pohromadě.' }],
    ['cze_e_mountains', 'Obrana v horách', 49, ['cze_e_plan'], [spirit('e_horska_pevnost')], { excl: ['cze_e_mobile'], info: 'Pohraniční hory a lesy jako přirozená pevnost; armáda se drží svahů.' }],
    ['cze_e_mobile', 'Rychlé divize', 49, ['cze_e_plan'], [spirit('e_pohybliva_obrana'), boost('vozy2', 0.3)], { excl: ['cze_e_mountains'], info: 'Jezdectvo nahradí motorizované divize s tanky, které uhasí každý průlom.' }],
    ['cze_e_gate', 'Obrana Moravské brány', 35, ['cze_e_mountains'], [infra(), ws(0.03)], { info: 'Nížina mezi horami je nejslabším místem obrany; opevní se do hloubky.' }],
    ['cze_e_tanks', 'Tankové prapory', 35, ['cze_e_mobile'], [stock('ltanky', 50), xp('land', 15)]],
    ['cze_e_aa', 'Protiletadlová obrana měst', 35, ['cze_e_legions'], [bld('aa', 2), stock('pldela', 60)]],
    ['cze_e_ready', 'Branná pohotovost', 35, [], [man(0.003), ws(0.05), ev('cze_e_ev_crisis', 7)], { any: ['cze_e_gate', 'cze_e_tanks'], info: 'Záložníci znají své útvary a sraziště; mobilizace potrvá dny, ne týdny.' }],
    ['cze_e_abroad', 'Armáda v zahraničí', 49, ['cze_e_ready'], [man(0.002), rel('ENG', 15), rel('FRA', 15)], { info: 'Pro nejhorší případ: kdo unikne, bude bojovat dál po boku spojenců.' }],
    // zahraniční politika
    ['cze_e_diplomacy', 'Benešova diplomacie', 35, [], [pp(30), rel('FRA', 10)], { any: ['cze_little', 'cze_west'], info: 'Prezident spoléhá na smlouvy, spojence a Společnost národů.' }],
    ['cze_e_soviet', 'Spojenectví se SSSR', 49, ['cze_e_diplomacy'], [rel('SOV', 40)], { excl: ['cze_e_poland', 'cze_e_danube'], info: 'Smlouva o pomoci z roku 1935 se promění ve skutečné spojenectví.' }],
    ['cze_e_poland', 'Usmíření s Polskem', 49, ['cze_e_diplomacy'], [rel('POL', 40), stab(0.02)], { excl: ['cze_e_soviet', 'cze_e_danube'], info: 'Spor o Těšínsko se odloží; dvě slovanské republiky budou stát spolu.' }],
    ['cze_e_danube', 'Podunajská spolupráce', 49, ['cze_e_diplomacy'], [rel('AUS', 25), rel('HUN', 20), rel('YUG', 10), rel('ROM', 10)], { excl: ['cze_e_soviet', 'cze_e_poland'], info: 'Hospodářský svaz dunajských států jako hráz proti velmocem.' }],
    ['cze_e_bombers', 'Bombardéry v licenci', 35, ['cze_e_soviet'], [boost('tac2', 0.4), rel('SOV', 10)], { info: 'Sovětské rychlé bombardéry se budou vyrábět i v Letňanech.' }],
    ['cze_e_silesia', 'Společná obrana Slezska', 35, ['cze_e_poland'], [rel('POL', 15), xp('land', 15)]],
    ['cze_e_customs', 'Dunajská celní unie', 35, ['cze_e_danube'], [civ(), rel('AUS', 10)]],
    ['cze_e_london', 'Přátelé v Londýně', 35, ['cze_e_diplomacy'], [rel('ENG', 25)]],
    ['cze_e_guarantee', 'Záruky velmocí', 49, ['cze_e_london'], [ws(0.04), stab(0.03), rel('FRA', 15)], { info: 'Paříž a Londýn slíbí pomoc – zda slib dodrží, ukáže čas.' }],
    // věda a společnost
    ['cze_e_science', 'Česká věda', 35, ['cze_sci'], [adv('sci', 'cze_jaroslav_heyrovsky')], { mod: { research: 0.03 } }],
    ['cze_e_polaro', 'Polarografická laboratoř', 49, ['cze_e_science'], [slot(0.3), boost('lab1', 0.3)], { info: 'Pražská chemie patří ke světové špičce.' }],
    ['cze_e_radio', 'Vojenské vysílačky', 35, ['cze_e_science'], [boost('el_radio', 0.4), boost('spoj', 0.3)]],
    ['cze_e_sokol', 'Všesokolský slet', 35, ['cze_e_science'], [ws(0.04), stab(0.03), man(0.001)], { info: 'Statisíce cvičenců na Strahově ukážou odhodlání národa.' }],
    ['cze_e_tech', 'Brněnská technika', 35, ['cze_e_polaro'], [boost('vyz_univ', 0.4)], { mod: { research: 0.02 } }],
  ],
  // ---------------------------------------------------------------- Polsko
  POL: [
    ['pol_e_legacy', 'Dědictví maršálka', 35, [], [stab(0.03), pp(25), ev('pol_e_ev_berlin', 30)], { info: 'Po smrti Piłsudského se o moc dělí prezident, vrchní velitel a ministr zahraničí.' }],
    ['pol_e_ozon', 'Tábor národního sjednocení', 49, ['pol_e_legacy'], [party('gov', 5), ws(0.04), stab(0.02)], { excl: ['pol_e_morges'], info: 'Vládní hnutí sjednotí stoupence režimu kolem armády.' }],
    ['pol_e_morges', 'Dohoda s opozicí', 49, ['pol_e_legacy'], [stab(0.05), ws(-0.02), rel('FRA', 15)], { excl: ['pol_e_ozon'], info: 'Opoziční strany vstoupí do vlády národní obrany.' }],
    ['pol_e_beck', 'Politika rovnováhy', 35, ['pol_e_legacy'], [pp(40), rel('GER', 10), rel('SOV', 10)], { info: 'Ministr Beck drží stejný odstup od Berlína i od Moskvy.' }],
    ['pol_e_gdynia', 'Přístav Gdyně', 35, [], [civ(), bld('dok')], { info: 'Nové město a přístav – brána Polska k moři.' }],
    ['pol_e_fleet', 'Moderní torpédoborce', 49, ['pol_e_gdynia'], [boost('dd2', 0.4), xp('sea', 10)]],
    ['pol_e_escape', 'Plán úniku loďstva', 35, ['pol_e_fleet'], [rel('ENG', 20), xp('sea', 20)], { info: 'Za války odplují torpédoborce do britských přístavů a budou bojovat dál.' }],
    ['pol_e_pzl', 'Státní letecké závody', 49, [], [boost('sti2', 0.3), boost('tac2', 0.3)], { info: 'Stíhačky s lomeným křídlem a moderní bombardéry vlastní konstrukce.' }],
    ['pol_e_army', 'Vrchní velitel armády', 35, [], [xp('land', 20), man(0.002)]],
    ['pol_e_7tp', 'Dieselové tanky', 49, ['pol_e_army'], [boost('ltank2', 0.4), stock('ltanky', 40)]],
    ['pol_e_hel', 'Pevnost Hel', 35, ['pol_e_army'], [ws(0.03), stock('dela', 80)], { info: 'Úzký poloostrov u Gdaňska se promění v pevnost s děly a bunkry.' }],
  ],
  // ---------------------------------------------------------------- Maďarsko
  HUN: [
    ['hun_e_regent', 'Království bez krále', 35, [], [stab(0.03), pp(25), ev('hun_e_ev_cabinet', 20)], { info: 'Admirál Horthy vládne jako regent království bez krále.' }],
    ['hun_e_ban', 'Zákaz šípových křížů', 35, ['hun_e_regent'], [stab(0.04), party('gov', 4)], { excl: ['hun_e_arrow'], info: 'Krajně pravicové hnutí se rozpustí a jeho vůdci půjdou před soud.' }],
    ['hun_e_arrow', 'Šípové kříže ve vládě', 35, ['hun_e_regent'], [ws(0.05), party('fascism', 8), stab(-0.03)], { excl: ['hun_e_ban'] }],
    ['hun_e_bethlen', 'Rada hraběte Bethlena', 35, ['hun_e_regent'], [pp(40), rel('ENG', 10)], { info: 'Zkušený státník varuje před příliš těsným spojením s Berlínem.' }],
    ['hun_e_danube', 'Dunajská plavba', 35, [], [infra(), civ()]],
    ['hun_e_csepel', 'Závody na Csepelu', 49, ['hun_e_danube'], [mil(), boost('auta2', 0.3)], { info: 'Továrny na ostrově v Budapešti vyrábějí kola, motory i letadla.' }],
    ['hun_e_oil', 'Ropa ze Zaly', 35, ['hun_e_danube'], [boost('tez1', 0.3)], { mod: { extract: 0.04 }, info: 'Nová ropná pole na jihozápadě země.' }],
    ['hun_e_air', 'Letectvo honvédu', 35, [], [boost('sti2', 0.3), bld('afb')]],
    ['hun_e_turan', 'Vlastní střední tank', 70, ['hun_e_air'], [boost('mtank', 0.4)]],
    ['hun_e_para', 'Výsadkový prapor', 35, ['hun_e_air'], [boost('vysadek', 0.4), xp('land', 10)]],
  ],
  // ---------------------------------------------------------------- Rumunsko
  ROM: [
    ['rom_e_court', 'Králova kamarila', 35, [], [pp(30), ev('rom_e_ev_guard', 20)], { info: 'Karel II. vládne přes dvůr, oddané ministry a bohaté přátele.' }],
    ['rom_e_royal', 'Vláda královým dekretem', 49, ['rom_e_court'], [stab(0.05), party('gov', 5), ws(0.02)], { excl: ['rom_e_guard', 'rom_e_parl'] }],
    ['rom_e_guard', 'Železná garda u moci', 49, ['rom_e_court'], [ws(0.06), party('fascism', 10), stab(-0.04)], { excl: ['rom_e_royal', 'rom_e_parl'] }],
    ['rom_e_parl', 'Návrat parlamentu', 49, ['rom_e_court'], [stab(0.04), party('democracy', 8), rel('FRA', 15)], { excl: ['rom_e_royal', 'rom_e_guard'] }],
    ['rom_e_brasov', 'Letecká továrna v Brašově', 49, [], [boost('sti2', 0.4), bld('afb')]],
    ['rom_e_fighter', 'Vlastní stíhačka', 49, ['rom_e_brasov'], [boost('sti3', 0.3)]],
    ['rom_e_malaxa', 'Malaxovy závody', 49, [], [mil(), boost('dela2', 0.3)], { info: 'Bukurešťský průmyslník staví lokomotivy, trubky i děla.' }],
    ['rom_e_bess', 'Obrana Besarábie', 35, [], [ws(0.04), xp('land', 15)], { info: 'Dněstr je jedinou hranicí se Sovětským svazem.' }],
    ['rom_e_dniester', 'Linie na Dněstru', 49, ['rom_e_bess'], [stock('pdela', 100), stock('dela', 80)]],
    ['rom_e_danube', 'Dunajská delta', 35, ['rom_e_bess'], [bld('nb'), xp('sea', 10)]],
  ],
  // ---------------------------------------------------------------- Jugoslávie
  YUG: [
    ['yug_e_cabinet', 'Stojadinovićova vláda', 35, [], [pp(30), stab(0.02)]],
    ['yug_e_accord', 'Dohoda s Chorvaty', 49, ['yug_e_cabinet'], [stab(0.06)], { excl: ['yug_e_central'], info: 'Chorvatsko dostane vlastní bánovinu se sněmem a bánem.' }],
    ['yug_e_central', 'Bělehradský centralismus', 49, ['yug_e_cabinet'], [pp(40), man(0.002), stab(-0.03)], { excl: ['yug_e_accord'] }],
    ['yug_e_axis_trade', 'Obchod s Říší', 35, ['yug_e_cabinet'], [civ(), rel('GER', 15)], { excl: ['yug_e_west_trade'] }],
    ['yug_e_west_trade', 'Obchod se Západem', 35, ['yug_e_cabinet'], [rel('FRA', 15), rel('ENG', 15)], { excl: ['yug_e_axis_trade'] }],
    ['yug_e_zemun', 'Letecké továrny v Zemunu', 49, [], [boost('sti2', 0.4), bld('afb')]],
    ['yug_e_fighter', 'Domácí stíhačka', 35, ['yug_e_zemun'], [boost('sti3', 0.2), xp('air', 15)]],
    ['yug_e_kotor', 'Základna v Boce kotorské', 35, [], [bld('nb'), boost('dd2', 0.3)]],
    ['yug_e_bosnia', 'Obrana v bosenských horách', 35, [], [xp('land', 15), stock('pusky', 1500)]],
  ],
  // ---------------------------------------------------------------- Bulharsko
  BUL: [
    ['bul_e_tsar', 'Carova osobní vláda', 35, [], [stab(0.04), pp(25)]],
    ['bul_e_friend', 'Přátelství s Bělehradem', 35, ['bul_e_tsar'], [rel('YUG', 30), stab(0.03)], { excl: ['bul_e_revanche'] }],
    ['bul_e_revanche', 'Revanš za Neuilly', 35, ['bul_e_tsar'], [ws(0.06), man(0.002)], { excl: ['bul_e_friend'], info: 'Mírová smlouva vzala zemi kraje i armádu; společnost touží po odvetě.' }],
    ['bul_e_neutral', 'Opatrná neutralita', 35, ['bul_e_tsar'], [stab(0.04), pp(30)]],
    ['bul_e_roses', 'Růžové údolí', 35, [], [civ()], { mod: { cons: -0.02 }, info: 'Vývoz růžového oleje přináší devizy.' }],
    ['bul_e_varna', 'Přístav ve Varně', 35, ['bul_e_roses'], [bld('nb'), infra()]],
    ['bul_e_depots', 'Skryté zbrojní sklady', 35, [], [stock('pusky', 1500), stock('dela', 60)]],
    ['bul_e_tobacco_arms', 'Zbraně za tabák', 49, ['bul_e_depots'], [stock('ltanky', 30), rel('GER', 15)]],
    ['bul_e_balkan', 'Balkánské hory', 35, ['bul_e_depots'], [xp('land', 15), boost('inf_hory', 0.3)]],
  ],
  // ---------------------------------------------------------------- Řecko
  GRE: [
    ['gre_e_crisis', 'Krize parlamentu', 35, [], [pp(25)]],
    ['gre_e_metaxas', 'Režim Čtvrtého srpna', 49, ['gre_e_crisis'], [stab(0.05), ws(0.03), party('gov', 5)], { excl: ['gre_e_venizel'] }],
    ['gre_e_venizel', 'Smír s venizelisty', 49, ['gre_e_crisis'], [stab(0.03), party('democracy', 8), rel('ENG', 15)], { excl: ['gre_e_metaxas'] }],
    ['gre_e_youth', 'Národní mládež', 35, ['gre_e_metaxas'], [man(0.002), ws(0.03)]],
    ['gre_e_averof', 'Modernizace starého křižníku', 35, [], [boost('ca2', 0.3), xp('sea', 15)]],
    ['gre_e_fighters', 'Stíhačky z ciziny', 35, [], [boost('sti2', 0.3), rel('ENG', 10)]],
    ['gre_e_pindus', 'Obrana Pindu', 35, [], [xp('land', 15), stock('pusky', 1500)], { info: 'Horské průsmyky Epiru zastaví i silnější armádu.' }],
    ['gre_e_crete', 'Posádka na Krétě', 35, ['gre_e_pindus'], [man(0.001), ws(0.02)]],
    ['gre_e_owners', 'Rejdaři ve službách státu', 35, [], [civ(), pp(20)]],
  ],
  // ---------------------------------------------------------------- Finsko
  FIN: [
    ['fin_e_council', 'Rada obrany státu', 35, [], [xp('land', 15), pp(25)], { info: 'Maršál Mannerheim předsedá radě, která chystá zemi na nejhorší.' }],
    ['fin_e_smg', 'Domácí samopaly', 35, ['fin_e_council'], [boost('inf_sam', 0.4), stock('pusky', 1500)]],
    ['fin_e_lotta', 'Ženské pomocné sbory', 35, ['fin_e_council'], [man(0.002), stab(0.02)], { info: 'Dobrovolnice převezmou zásobování, spojení i protiletadlové hlídky.' }],
    ['fin_e_wounds', 'Rudí a bílí', 35, [], [stab(0.03)], { info: 'Dvacet let po občanské válce je země stále rozdělená.' }],
    ['fin_e_reconcile', 'Smíření s levicí', 49, ['fin_e_wounds'], [stab(0.05), party('democracy', 5)], { excl: ['fin_e_lapua'] }],
    ['fin_e_lapua', 'Hnutí z Lapuy', 49, ['fin_e_wounds'], [ws(0.05), party('fascism', 6), stab(-0.03)], { excl: ['fin_e_reconcile'] }],
    ['fin_e_sweden', 'Obranný svaz se Švédskem', 49, [], [rel('SWE', 40)]],
    ['fin_e_aland', 'Opevnění Alandských ostrovů', 35, ['fin_e_sweden'], [xp('sea', 10), stock('dela', 60)]],
    ['fin_e_lakes', 'Válka na jezerech', 35, ['fin_e_council'], [boost('inf_zima', 0.4), xp('land', 10)]],
  ],
  // ---------------------------------------------------------------- Švédsko
  SWE: [
    ['swe_e_aircraft', 'Nová letecká firma', 49, [], [boost('sti2', 0.3), bld('afb')], { info: 'Vládní zakázka dá vzniknout vlastnímu výrobci vojenských letadel.' }],
    ['swe_e_fighter', 'Stíhačka vlastní konstrukce', 49, ['swe_e_aircraft'], [boost('sti3', 0.3)]],
    ['swe_e_transit', 'Otázka tranzitu', 35, [], [pp(20), ev('swe_e_ev_ore', 10)]],
    ['swe_e_allow', 'Povolený tranzit', 35, ['swe_e_transit'], [civ(), rel('GER', 20), stab(-0.02)], { excl: ['swe_e_deny'] }],
    ['swe_e_deny', 'Zavřené hranice', 35, ['swe_e_transit'], [ws(0.04), rel('ENG', 15)], { excl: ['swe_e_allow'] }],
    ['swe_e_gotland', 'Obrana Gotlandu', 35, [], [xp('sea', 15), boost('dd2', 0.3)]],
    ['swe_e_trucks', 'Nákladní vozy z Göteborgu', 35, [], [boost('auta2', 0.4), stock('auta', 200)]],
    ['swe_e_guard', 'Domácí stráž', 35, ['swe_e_gotland'], [man(0.002), stock('pusky', 1000)]],
    ['swe_e_finland', 'Dobrovolníci pro Finsko', 35, ['swe_e_transit'], [rel('FIN', 30), xp('land', 10)]],
  ],
  // ---------------------------------------------------------------- Norsko
  NOR: [
    ['nor_e_king', 'Král Haakon', 35, [], [stab(0.04)], { info: 'Král, kterého si země zvolila, je jejím pevným bodem.' }],
    ['nor_e_labour', 'Dohoda rolníků a dělníků', 35, ['nor_e_king'], [stab(0.03), party('democracy', 5), civ()], { excl: ['nor_e_ns'] }],
    ['nor_e_ns', 'Národní sjednocení', 35, ['nor_e_king'], [ws(0.05), party('fascism', 6), stab(-0.04)], { excl: ['nor_e_labour'] }],
    ['nor_e_gold', 'Zlato do Londýna', 35, ['nor_e_king'], [rel('ENG', 25), pp(20)], { info: 'Pokladní zlato se v tichosti připraví k odvozu.' }],
    ['nor_e_narvik', 'Přístav v Narviku', 35, [], [infra(), civ()]],
    ['nor_e_kongsberg', 'Zbrojovka v Kongsbergu', 49, [], [mil(), boost('pusky2', 0.3)]],
    ['nor_e_patrol', 'Strážní lodě na severu', 35, ['nor_e_narvik'], [boost('dd2', 0.3), xp('sea', 15)]],
  ],
  // ---------------------------------------------------------------- Dánsko
  DEN: [
    ['den_e_mg', 'Kulomety Madsen', 49, [], [boost('inf_kul', 0.4), stock('pusky', 1500)]],
    ['den_e_neigh', 'Mezi sousedy', 35, [], [pp(20)]],
    ['den_e_pact', 'Pakt o neútočení', 35, ['den_e_neigh'], [rel('GER', 25), stab(0.03)], { excl: ['den_e_nordic'] }],
    ['den_e_nordic', 'Severská obrana', 35, ['den_e_neigh'], [rel('SWE', 20), rel('NOR', 20), ws(0.03)], { excl: ['den_e_pact'] }],
    ['den_e_north', 'Grónsko a Island', 35, [], [rel('ICE', 20), xp('sea', 10)]],
    ['den_e_diesel', 'Lodní diesely z Kodaně', 35, [], [boost('tank_diesel', 0.3), civ()]],
    ['den_e_sound', 'Pobřežní pevnosti u Øresundu', 35, ['den_e_north'], [ws(0.02), stock('dela', 60)]],
  ],
  // ---------------------------------------------------------------- Nizozemsko
  HOL: [
    ['hol_e_budget', 'Spor o rozpočet', 35, [], [pp(20)]],
    ['hol_e_gold', 'Zlatý standard', 35, ['hol_e_budget'], [stab(0.03), pp(30)], { excl: ['hol_e_works'] }],
    ['hol_e_works', 'Veřejné práce', 35, ['hol_e_budget'], [civ(), stab(0.02)], { excl: ['hol_e_gold'] }],
    ['hol_e_uniforms', 'Zákaz stranických uniforem', 35, [], [stab(0.04), party('gov', 4)]],
    ['hol_e_grebbe', 'Linie u Grebbe', 49, [], [ws(0.03), stock('dela', 60), xp('land', 10)]],
    ['hol_e_knil', 'Posílení koloniální armády', 49, [], [man(0.002), xp('land', 15)]],
    ['hol_e_cruisers', 'Těžké lodě pro Indie', 70, ['hol_e_knil'], [boost('ca2', 0.4), bld('dok')]],
    ['hol_e_fighters', 'Stíhačky z Amsterdamu', 35, [], [boost('sti2', 0.3)]],
  ],
  // ---------------------------------------------------------------- Belgie
  BEL: [
    ['bel_e_king', 'Králova politika', 35, [], [stab(0.03), pp(20)]],
    ['bel_e_rex', 'Rexisté ve vládě', 49, ['bel_e_king'], [party('fascism', 8), ws(0.04), stab(-0.03)], { excl: ['bel_e_unity'] }],
    ['bel_e_unity', 'Vláda národní jednoty', 49, ['bel_e_king'], [stab(0.05), party('democracy', 5)], { excl: ['bel_e_rex'] }],
    ['bel_e_flemish', 'Vlámská otázka', 35, ['bel_e_king'], [stab(0.03), rel('HOL', 15)]],
    ['bel_e_canal', 'Pevnost nad kanálem', 70, [], [ws(0.03), stock('dela', 80), xp('land', 10)], { info: 'Moderní pevnost nad Albertovým kanálem střeží mosty u Maastrichtu.' }],
    ['bel_e_dyle', 'Linie na Dyle', 49, ['bel_e_canal'], [xp('land', 15), stock('pdela', 80)]],
    ['bel_e_seraing', 'Ocelárny v Seraingu', 35, [], [boost('tez1', 0.3)], { mod: { extract: 0.04 } }],
    ['bel_e_gold', 'Zlato z Konga', 35, [], [pp(30), civ()]],
  ],
  // ---------------------------------------------------------------- Švýcarsko
  SWI: [
    ['swi_e_general', 'Volba generála', 35, [], [xp('land', 20), ws(0.03)], { info: 'Parlament zvolí generála, který povede armádu v době ohrožení.' }],
    ['swi_e_oath', 'Přísaha na louce Rütli', 35, ['swi_e_general'], [ws(0.05), stab(0.03)], { info: 'Generál svolá důstojníky na místo, kde se zrodila konfederace.' }],
    ['swi_e_expo', 'Zemská výstava', 35, [], [stab(0.04), pp(20)], { info: 'Výstava v Curychu ukáže zemi čtyř jazyků jako jeden národ.' }],
    ['swi_e_spirit', 'Duchovní obrana země', 35, ['swi_e_expo'], [ws(0.04), stab(0.02)]],
    ['swi_e_trade', 'Obchod s válčícími', 35, [], [pp(20)]],
    ['swi_e_transit', 'Tranzit přes Alpy', 35, ['swi_e_trade'], [civ(), rel('GER', 15)], { excl: ['swi_e_strict'] }],
    ['swi_e_strict', 'Přísná neutralita obchodu', 35, ['swi_e_trade'], [stab(0.03), rel('ENG', 10)], { excl: ['swi_e_transit'] }],
    ['swi_e_fighters', 'Licenční stíhačky', 35, [], [boost('sti2', 0.3), bld('afb')]],
  ],
  // ---------------------------------------------------------------- Rakousko
  AUS: [
    ['aus_e_front', 'Vlastenecká fronta', 35, [], [stab(0.03), party('gov', 4)]],
    ['aus_e_habsburg', 'Návrat Habsburků', 49, ['aus_e_front'], [stab(0.04), rel('FRA', 10), rel('HUN', 10), ws(0.03)], { excl: ['aus_e_berlin', 'aus_e_social'] }],
    ['aus_e_berlin', 'Dohoda s Berlínem', 49, ['aus_e_front'], [rel('GER', 30), stab(-0.02)], { excl: ['aus_e_habsburg', 'aus_e_social'], info: 'Amnestie pro nacisty výměnou za slib, že Berlín uzná nezávislost země.' }],
    ['aus_e_social', 'Smír se sociální demokracií', 49, ['aus_e_front'], [stab(0.04), man(0.002), party('democracy', 6)], { excl: ['aus_e_habsburg', 'aus_e_berlin'], info: 'Vláda podá ruku dělníkům, na které střílela v roce 1934.' }],
    ['aus_e_steyr', 'Zbrojovka ve Steyru', 49, [], [mil(), boost('pusky2', 0.3)]],
    ['aus_e_heimwehr', 'Domobrana do armády', 35, [], [man(0.002), xp('land', 10)], { info: 'Polovojenské oddíly vstoupí do spolkového vojska.' }],
    ['aus_e_north', 'Obrana severní hranice', 35, ['aus_e_heimwehr'], [ws(0.04), stock('pusky', 1000)]],
    ['aus_e_tourism', 'Turisté v Alpách', 35, [], [pp(20), civ()]],
  ],
  // ---------------------------------------------------------------- Portugalsko
  POR: [
    ['por_e_legion', 'Portugalská legie', 35, [], [man(0.002), ws(0.03)]],
    ['por_e_spain', 'Válka za hranicí', 35, [], [pp(20)]],
    ['por_e_help', 'Pomoc nacionalistům', 35, ['por_e_spain'], [ws(0.03), party('fascism', 4)], { excl: ['por_e_nonint'] }],
    ['por_e_nonint', 'Výbor pro nevměšování', 35, ['por_e_spain'], [rel('ENG', 15), stab(0.03)], { excl: ['por_e_help'] }],
    ['por_e_lisbon', 'Lisabon, brána Evropy', 35, [], [civ(), pp(20)], { info: 'Za války se z přístavu stane poslední cesta do Ameriky.' }],
    ['por_e_navy', 'Námořní program', 49, [], [boost('dd2', 0.3), bld('dok')]],
    ['por_e_angola', 'Železnice v Angole', 35, ['por_e_lisbon'], [infra()], { mod: { extract: 0.03 } }],
  ],
  // ---------------------------------------------------------------- Turecko
  TUR: [
    ['tur_e_montreux', 'Konference v Montreux', 35, [], [pp(30), ws(0.03)], { info: 'Turecko získá zpět plnou kontrolu nad úžinami a smí je opevnit.' }],
    ['tur_e_dardanelles', 'Opevnění Dardanel', 49, ['tur_e_montreux'], [stock('dela', 120), xp('land', 15)]],
    ['tur_e_hatay', 'Otázka Alexandretty', 49, [], [rel('FRA', 10), ws(0.04)], { info: 'Jednání s Francií o kraji s tureckým obyvatelstvem.' }],
    ['tur_e_succession', 'Nástupnictví', 35, [], [stab(0.02)]],
    ['tur_e_chief', 'Národní vůdce', 35, ['tur_e_succession'], [stab(0.04), party('gov', 5)], { excl: ['tur_e_second'] }],
    ['tur_e_second', 'Druhá strana', 35, ['tur_e_succession'], [stab(0.02), party('democracy', 6)], { excl: ['tur_e_chief'], mod: { research: 0.02 } }],
    ['tur_e_villages', 'Vesnické ústavy', 35, [], [stab(0.02)], { mod: { research: 0.02 }, info: 'Učitelé z vesnic pro vesnice.' }],
    ['tur_e_kayseri', 'Letecká továrna v Kayseri', 49, [], [boost('sti2', 0.3), bld('afb')]],
    ['tur_e_bosporus', 'Baterie u Bosporu', 35, ['tur_e_dardanelles'], [xp('sea', 10), ws(0.02)]],
  ],
  // ---------------------------------------------------------------- Pobaltí a malé země
  EST: [
    ['est_e_subs', 'Ponorky z Anglie', 49, [], [boost('ss2', 0.4), xp('sea', 10)]],
    ['est_e_chief', 'Vrchní velitel Laidoner', 35, [], [xp('land', 15), man(0.001)]],
    ['est_e_assembly', 'Ústavní shromáždění', 35, [], [stab(0.04), party('democracy', 3)], { excl: ['est_e_vaps'] }],
    ['est_e_vaps', 'Milost pro vapsy', 35, [], [ws(0.04), party('fascism', 5), stab(-0.03)], { excl: ['est_e_assembly'] }],
    ['est_e_battery', 'Pobřežní baterie u Tallinnu', 35, ['est_e_chief'], [stock('dela', 40), ws(0.02)]],
    ['est_e_finland', 'Bratři přes záliv', 35, [], [rel('FIN', 30)]],
  ],
  LAT: [
    ['lat_e_vef', 'Státní elektrotechnická továrna', 49, [], [civ(), boost('el_radio', 0.3)], { info: 'Rižské závody vyrábějí rádia, telefony i malá letadla.' }],
    ['lat_e_leader', 'Vůdce národa', 35, [], [stab(0.04), party('gov', 4)], { excl: ['lat_e_saeima'] }],
    ['lat_e_saeima', 'Obnova sněmu', 35, [], [stab(0.02), party('democracy', 6)], { excl: ['lat_e_leader'] }],
    ['lat_e_liepaja', 'Přístav v Liepāji', 35, [], [bld('nb'), xp('sea', 10)]],
    ['lat_e_guards', 'Sbor ochránců', 35, [], [man(0.002), ws(0.02)]],
    ['lat_e_dairy', 'Mléčná družstva', 35, ['lat_e_vef'], [stab(0.02), pp(20)]],
  ],
  LIT: [
    ['lit_e_vilnius', 'Vilnius v srdci', 35, [], [ws(0.05), rel('POL', -15)], { excl: ['lit_e_warsaw'] }],
    ['lit_e_warsaw', 'Usmíření s Varšavou', 35, [], [rel('POL', 30), stab(0.02)], { excl: ['lit_e_vilnius'] }],
    ['lit_e_klaipeda', 'Obrana Klaipėdy', 35, [], [ws(0.03), stock('pusky', 800)]],
    ['lit_e_basket', 'Mistři Evropy', 35, [], [stab(0.04), ws(0.02)], { info: 'Basketbalisté vyhrají mistrovství Evropy a celá země slaví.' }],
    ['lit_e_smetona', 'Smetonův režim', 35, [], [stab(0.03), pp(30)]],
    ['lit_e_planes', 'Letadla z Kaunasu', 35, ['lit_e_smetona'], [boost('sti2', 0.2), bld('afb')]],
  ],
  ALB: [
    ['alb_e_loans', 'Italské půjčky', 35, [], [civ(), rel('ITA', 25)], { excl: ['alb_e_free'] }],
    ['alb_e_free', 'Bez cizích peněz', 35, [], [stab(0.03), pp(20)], { excl: ['alb_e_loans'] }],
    ['alb_e_gendarmes', 'Četnictvo s britskými instruktory', 35, [], [stab(0.03), man(0.001)]],
    ['alb_e_hills', 'Odpor v horách', 35, ['alb_e_gendarmes'], [xp('land', 15), stock('pusky', 600)]],
    ['alb_e_durres', 'Přístav Drač', 35, [], [infra(), civ()]],
    ['alb_e_schools', 'Národní školy', 35, [], [stab(0.02)], { mod: { research: 0.02 } }],
  ],
  IRE: [
    ['ire_e_constitution', 'Nová irská ústava', 49, [], [stab(0.05), pp(20)]],
    ['ire_e_ports', 'Návrat smluvních přístavů', 35, ['ire_e_constitution'], [bld('nb'), rel('ENG', 10)]],
    ['ire_e_peace', 'Konec obchodní války', 35, [], [rel('ENG', 25), civ()], { excl: ['ire_e_self'] }],
    ['ire_e_self', 'Irská soběstačnost', 35, [], [stab(0.02)], { excl: ['ire_e_peace'], mod: { extract: 0.03 } }],
    ['ire_e_ira', 'Zákroky proti IRA', 35, [], [stab(0.04), ws(-0.02)]],
    ['ire_e_emergency', 'Mimořádné období', 35, ['ire_e_ira'], [man(0.002), ws(0.03)], { info: 'Za války v Evropě rozšíří vláda armádu a zavede cenzuru.' }],
  ],
  LUX: [
    ['lux_e_vote', 'Referendum o náhubkovém zákonu', 35, [], [stab(0.04), party('democracy', 4)], { info: 'Voliči odmítnou zákon proti radikálním stranám.' }],
    ['lux_e_radio', 'Rozhlas pro celou Evropu', 35, [], [pp(25)], { mod: { research: 0.01 } }],
    ['lux_e_duchess', 'Velkovévodkyně Šarlota', 35, [], [stab(0.03), rel('ENG', 10)]],
    ['lux_e_steel', 'Ocel pro sousedy', 35, [], [civ(), rel('BEL', 15)]],
    ['lux_e_company', 'Dobrovolnická rota', 35, ['lux_e_duchess'], [man(0.001), xp('land', 5)]],
  ],
  ICE: [
    ['ice_e_union', 'Konec personální unie', 49, [], [stab(0.04), rel('DEN', -10), pp(30)], { info: 'Sněm vypoví unii s Dánskem a Island se stane republikou.' }],
    ['ice_e_herring', 'Sleďová horečka', 35, [], [civ()]],
    ['ice_e_springs', 'Horké prameny pro Reykjavík', 35, ['ice_e_herring'], [stab(0.03), civ()]],
    ['ice_e_garrison', 'Spojenecká posádka', 35, [], [rel('ENG', 20), rel('USA', 15), bld('afb')]],
    ['ice_e_harbour', 'Přístav ve fjordu', 35, ['ice_e_garrison'], [bld('nb')]],
  ],
};
