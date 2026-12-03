// P20: další rozhodnutí – obecná i pro jednotlivé země (vlastní názvy, texty a čísla).
// Všechna jsou jen pro hráče (bez `ai`): historická AI je nebere, a průběh historie se tím nemění.
const civ = (n = 1) => ({ t: 'factory', k: 'civ', n });
const mil = (n = 1) => ({ t: 'factory', k: 'mil', n });
const stab = (v) => ({ t: 'stab', v });
const ws = (v) => ({ t: 'ws', v });
const pp = (v) => ({ t: 'pp', v });
const man = (v) => ({ t: 'man', v });
const infra = (n = 1) => ({ t: 'infra', n });
const stock = (eq, n) => ({ t: 'stock', eq, n });
const boost = (id, v = 0.3) => ({ t: 'boost', id, v });
const slot = (v) => ({ t: 'boostslot', v });
const xp = (b, n) => ({ t: 'xp', b, n });
const spirit = (id, days) => ({ t: 'spirit', id, days });
const bld = (k, n = 1) => ({ t: 'bld', k, n });
const party = (i, v) => ({ t: 'party', i, v });
const NAMES = { GER: 'Německo', SOV: 'SSSR', FRA: 'Francie', ENG: 'Británie', USA: 'Spojené státy', POL: 'Polsko', CZE: 'Československo', HUN: 'Maďarsko', ROM: 'Rumunsko', YUG: 'Jugoslávie', FIN: 'Finsko', EST: 'Estonsko', LAT: 'Lotyšsko', LIT: 'Litva' };
const rel = (tag, v) => ({ t: 'rel', tag, nm: NAMES[tag] || tag, v });
const ONCE = 99999;

export const EURO_DECISIONS = [
  // ---- obecná ----
  { id: 'e_verejne_prace', cat: 'eco', n: 'Program veřejných prací', info: 'Silnice, mosty a meliorace dají práci nezaměstnaným.', cost: 35, cd: 240, when: { war: false }, fx: [infra(), stab(0.03)] },
  { id: 'e_zahranicni_uver', cat: 'eco', n: 'Zahraniční úvěr', info: 'Peníze z ciziny na novou továrnu – a rok splátek, které zatíží obchod.', cost: 25, cd: 540, when: { war: false, stab: [0.3, 1] }, fx: [civ(), spirit('e_splatky_uveru', 365)] },
  { id: 'e_zbrojni_smeny', cat: 'eco', n: 'Zbrojní směny', info: 'Zbrojovky přejdou na nepřetržitý provoz ještě před válkou.', cost: 40, cd: 300, when: { war: false, ws: [0.3, 1] }, fx: [spirit('e_zbrojni_smeny', 120)] },
  { id: 'e_pomoc_venkovu', cat: 'eco', n: 'Pomoc venkovu', info: 'Levné úvěry rolníkům a výkup obilí za pevné ceny.', cost: 25, cd: 240, when: { war: false }, fx: [stab(0.03), party('gov', 3)] },
  { id: 'e_cerny_trh', cat: 'pol', n: 'Boj s černým trhem', info: 'Přísné tresty pro překupníky: lidé věří, že se s nimi jedná spravedlivě.', cost: 25, cd: 150, when: { war: true }, fx: [stab(0.04), ws(-0.01)] },
  { id: 'e_narodni_svatek', cat: 'pol', n: 'Oslavy národního svátku', info: 'Přehlídky, hudba a projevy na náměstích.', cost: 20, cd: 365, when: { war: false }, fx: [stab(0.03), ws(0.02)] },
  { id: 'e_projev', cat: 'pol', n: 'Projev k národu', info: 'Hlava státu promluví v rozhlase a vysvětlí, proč jsou oběti nutné.', cost: 15, cd: 120, when: { stab: [0, 0.5] }, fx: [stab(0.03)] },
  { id: 'e_dobrovolnici', cat: 'mil', n: 'Nábor dobrovolníků', info: 'Plakáty a náborové kanceláře přivedou do armády nadšence.', cost: 25, cd: 150, when: { ws: [0.4, 1] }, fx: [man(0.003), ws(-0.02)] },
  { id: 'e_dustojnicka_skola', cat: 'mil', n: 'Nová vojenská akademie', info: 'Další ročníky důstojníků vyjdou z lavic dřív, než vypukne válka.', cost: 40, cd: 365, when: {}, fx: [xp('land', 25), man(0.001)] },
  { id: 'e_civilni_obrana', cat: 'mil', n: 'Civilní protiletadlová obrana', info: 'Kryty, sirény a baterie kolem hlavního města.', cost: 30, cd: 240, when: {}, fx: [bld('aa'), ws(0.02)] },
  { id: 'e_letecka_sbirka', cat: 'mil', n: 'Sbírka na letadla', info: 'Obce a spolky kupují letadla pro vojenské letectvo.', cost: 20, cd: 365, when: { ws: [0.3, 1] }, fx: [xp('air', 20), ws(0.02)] },
  { id: 'e_zimni_vystroj', cat: 'tech', n: 'Zimní výstroj', info: 'Kožichy, lyže a mazivo, které nezamrzá.', cost: 25, cd: ONCE, when: {}, fx: [boost('inf_zima', 0.5)] },
  { id: 'e_horska_vystroj', cat: 'tech', n: 'Horská výstroj', info: 'Mezky, lana a rozložitelná děla pro boj ve skalách.', cost: 25, cd: ONCE, when: {}, fx: [boost('inf_hory', 0.5)] },
  { id: 'e_nocni_vycvik', cat: 'tech', n: 'Noční výcvik', info: 'Pochody a útoky za tmy se cvičí, dokud nejsou samozřejmostí.', cost: 25, cd: ONCE, when: {}, fx: [boost('inf_noc', 0.5)] },
  { id: 'e_stipendia', cat: 'tech', n: 'Vědecká stipendia', info: 'Stát pošle nadané studenty na nejlepší zahraniční univerzity.', cost: 40, cd: 365, when: { war: false }, fx: [spirit('e_stipendia', 180)] },
  // ---- Československo ----
  { id: 'e_cze_sbirka', cat: 'nat', n: 'Národní sbírka na obranu státu', info: 'Občané darují peníze, šperky i úspory na zbraně pro armádu.', cost: 20, cd: ONCE, when: { tag: ['CZE'] }, fx: [stock('pusky', 1200), stock('pdela', 40), ws(0.04)] },
  { id: 'e_cze_mobilizace', cat: 'nat', n: 'Částečná mobilizace', info: 'Povolat jeden ročník záloh a obsadit pohraniční objekty.', cost: 40, cd: 365, when: { tag: ['CZE'] }, fx: [man(0.004), ws(0.04), stab(-0.03)] },
  { id: 'e_cze_zakazky', cat: 'nat', n: 'Zahraniční zakázka', info: 'Zbrojovky vyrobí sérii pro cizí armádu; peníze jdou do výzkumu.', cost: 20, cd: 150, when: { tag: ['CZE'], focus: ['cze_e_sell'], war: false }, fx: [slot(0.2), stab(0.01)] },
  { id: 'e_cze_sklady', cat: 'nat', n: 'Otevřít mobilizační sklady', info: 'Výzbroj uložená pro válku se vydá útvarům.', cost: 15, cd: ONCE, when: { tag: ['CZE'], focus: ['cze_e_keep'], war: true }, fx: [stock('pusky', 2500), stock('ltanky', 30)] },
  { id: 'e_cze_vlada_obrany', cat: 'nat', n: 'Vláda národní obrany', info: 'Generál v čele vlády a všechny strany v jedné koalici.', cost: 40, cd: ONCE, when: { tag: ['CZE'], stab: [0, 0.6] }, fx: [stab(0.06), ws(0.04)] },
  // ---- Polsko ----
  { id: 'e_pol_fond', cat: 'nat', n: 'Fond národní obrany', info: 'Celonárodní sbírka na zbraně a letadla.', cost: 25, cd: ONCE, when: { tag: ['POL'] }, fx: [stock('pusky', 1500), xp('air', 10), ws(0.03)] },
  { id: 'e_pol_sifry', cat: 'nat', n: 'Šifry pro spojence', info: 'Polští kryptologové předají své poznatky Francii a Británii.', cost: 30, cd: ONCE, when: { tag: ['POL'], year: 1939 }, fx: [rel('ENG', 30), rel('FRA', 30)] },
  { id: 'e_pol_lodstvo', cat: 'nat', n: 'Loďstvo do Británie', info: 'Torpédoborce odplují do britských přístavů a budou bojovat odtamtud.', cost: 10, cd: ONCE, when: { tag: ['POL'], focus: ['pol_e_escape'], war: true }, fx: [rel('ENG', 20), xp('sea', 30)] },
  // ---- Maďarsko, Rumunsko, Jugoslávie, Bulharsko, Řecko ----
  { id: 'e_hun_bled', cat: 'nat', n: 'Dohoda o zbrojní rovnoprávnosti', info: 'Sousedé uznají právo Maďarska na vlastní armádu výměnou za slib, že nepoužije sílu.', cost: 40, cd: ONCE, when: { tag: ['HUN'], year: 1938 }, fx: [man(0.003), ws(0.03), rel('CZE', 10), rel('ROM', 10), rel('YUG', 10)] },
  { id: 'e_hun_levente', cat: 'nat', n: 'Branná výchova mládeže', info: 'Chlapci cvičí se zbraní už ve škole.', cost: 30, cd: 365, when: { tag: ['HUN'] }, fx: [man(0.002), xp('land', 10)] },
  { id: 'e_rom_ropa', cat: 'nat', n: 'Ropa za zbraně', info: 'Část těžby se vymění za děla a tanky.', cost: 25, cd: 180, when: { tag: ['ROM'] }, fx: [stock('dela', 60), stock('ltanky', 15), rel('GER', 5)] },
  { id: 'e_rom_linie', cat: 'nat', n: 'Pevnostní pás na východě', info: 'Bunkry a zákopy podél řeky na sovětské hranici.', cost: 30, cd: ONCE, when: { tag: ['ROM'] }, fx: [stock('pdela', 60), ws(0.03)] },
  { id: 'e_yug_hory', cat: 'nat', n: 'Zbraně do horských skladů', info: 'Pro případ porážky se v horách uloží zbraně pro dlouhý odpor.', cost: 25, cd: ONCE, when: { tag: ['YUG'] }, fx: [stock('pusky', 1500), xp('land', 10)] },
  { id: 'e_bul_armada', cat: 'nat', n: 'Skrytá armáda', info: 'Pracovní služba a četnictvo slouží jako tajná záloha armády.', cost: 35, cd: ONCE, when: { tag: ['BUL'] }, fx: [man(0.003), stock('pusky', 1000), ws(0.02)] },
  { id: 'e_gre_tabak', cat: 'nat', n: 'Tabák za zbraně', info: 'Úroda tabáku se vymění za pušky a děla.', cost: 20, cd: 180, when: { tag: ['GRE'] }, fx: [stock('pusky', 800), stock('dela', 30)] },
  // ---- sever ----
  { id: 'e_fin_ochrana', cat: 'nat', n: 'Ochranný sbor', info: 'Dobrovolnická domobrana cvičí každý víkend.', cost: 30, cd: ONCE, when: { tag: ['FIN'] }, fx: [man(0.003), ws(0.03)] },
  { id: 'e_fin_vyzva', cat: 'nat', n: 'Výzva dobrovolníkům ze světa', info: 'Za války se hlásí dobrovolníci ze severských zemí i z dálky.', cost: 25, cd: 365, when: { tag: ['FIN'], war: true }, fx: [man(0.002), ws(0.03)] },
  { id: 'e_swe_kvoty', cat: 'nat', n: 'Kvóty na vývoz rudy', info: 'Vývoz železné rudy podle kvót: zisk pro pokladnu i opatrnost vůči oběma stranám.', cost: 20, cd: 240, when: { tag: ['SWE'] }, fx: [stab(0.02), pp(15), rel('GER', 5), rel('ENG', 5)] },
  { id: 'e_swe_sbor', cat: 'nat', n: 'Dobrovolnický sbor pro sousedy', info: 'Švédští dobrovolníci pomohou sousedovi v nouzi.', cost: 25, cd: 365, when: { tag: ['SWE'] }, fx: [rel('FIN', 20), xp('land', 15)] },
  { id: 'e_nor_voda', cat: 'nat', n: 'Těžká voda pro spojence', info: 'Zásoby těžké vody z továrny u vodopádu se v tichosti odvezou do Francie.', cost: 20, cd: ONCE, when: { tag: ['NOR'], year: 1939 }, fx: [rel('FRA', 15), rel('ENG', 15), slot(0.2)] },
  { id: 'e_den_pomoc', cat: 'nat', n: 'Pomoc severským sousedům', info: 'Sbírky a dobrovolníci pro sousední země.', cost: 20, cd: 365, when: { tag: ['DEN'] }, fx: [rel('FIN', 15), stab(0.02)] },
  // ---- západ a střed ----
  { id: 'e_hol_zaplavy', cat: 'nat', n: 'Připravit záplavová pole', info: 'Hráze a stavidla promění nížinu v neprůchodnou vodní linii.', cost: 30, cd: ONCE, when: { tag: ['HOL'] }, fx: [ws(0.03), stock('dela', 40), xp('land', 10)] },
  { id: 'e_bel_neutralita', cat: 'nat', n: 'Návrat k neutralitě', info: 'Belgie vypoví spojeneckou smlouvu a spolehne se na vlastní síly.', cost: 30, cd: ONCE, when: { tag: ['BEL'] }, fx: [stab(0.04), rel('FRA', -10), rel('GER', 10)] },
  { id: 'e_swi_zlato', cat: 'nat', n: 'Zlato do Alp', info: 'Zlaté rezervy se přestěhují do horských trezorů.', cost: 20, cd: ONCE, when: { tag: ['SWI'] }, fx: [stab(0.03), ws(0.03)] },
  { id: 'e_aus_hlasovani', cat: 'nat', n: 'Lidové hlasování o nezávislosti', info: 'Kancléř vyzve národ, aby se vyslovil pro svobodné a samostatné Rakousko.', cost: 40, cd: ONCE, when: { tag: ['AUS'], year: 1938 }, fx: [stab(0.05), ws(0.05), rel('GER', -20)] },
  { id: 'e_lux_dobrovolnici', cat: 'nat', n: 'Výzva k branné povinnosti', info: 'Malá země rozšíří sbor dobrovolníků na celé ročníky.', cost: 25, cd: ONCE, when: { tag: ['LUX'] }, fx: [man(0.002), ws(0.02)] },
  { id: 'e_ire_obrana', cat: 'nat', n: 'Obranné síly', info: 'Záložníci a místní obrana střeží pobřeží a přístavy.', cost: 25, cd: ONCE, when: { tag: ['IRE'] }, fx: [man(0.002), ws(0.02)] },
  // ---- jih a východ ----
  { id: 'e_por_azory', cat: 'nat', n: 'Základny na Azorách', info: 'Ostrovní letiště a přístavy se pronajmou spojencům.', cost: 30, cd: ONCE, when: { tag: ['POR'], year: 1943 }, fx: [rel('ENG', 30), rel('USA', 20)] },
  { id: 'e_tur_karabuk', cat: 'nat', n: 'Ocelárna v Karabüku', info: 'První turecká ocelárna u uhelných dolů.', cost: 50, cd: ONCE, when: { tag: ['TUR'] }, fx: [civ(), boost('tez1', 0.3)] },
  ...['EST', 'LAT', 'LIT'].map((t) => ({ id: `e_${t.toLowerCase()}_dohoda`, cat: 'nat', n: 'Baltská dohoda', info: 'Tři pobaltské republiky slíbí společný postup v zahraniční politice.', cost: 30, cd: ONCE, when: { tag: [t] }, fx: [...['EST', 'LAT', 'LIT'].filter((x) => x !== t).map((x) => rel(x, 20)), stab(0.02)] })),
  { id: 'e_alb_hory', cat: 'nat', n: 'Kmenové milice', info: 'Horské kmeny dostanou pušky a slíbí věrnost králi.', cost: 20, cd: ONCE, when: { tag: ['ALB'] }, fx: [man(0.002), stock('pusky', 500)] },
  { id: 'e_ice_rybari', cat: 'nat', n: 'Rybáři pro spojence', info: 'Rybářské lodě zásobují britské přístavy.', cost: 15, cd: 365, when: { tag: ['ICE'] }, fx: [pp(20), rel('ENG', 10)] },
  // ---- velmoci ----
  { id: 'e_eng_stinove', cat: 'nat', n: 'Stínové továrny', info: 'Automobilky postaví zbrojní haly, které se za války rozjedou naplno.', cost: 50, cd: ONCE, when: { tag: ['ENG'] }, fx: [mil(), spirit('e_stinove_tovarny', 365)] },
  { id: 'e_fra_dekrety', cat: 'nat', n: 'Hospodářské dekrety', info: 'Vláda dostane zmocnění a prodlouží pracovní týden ve zbrojovkách.', cost: 50, cd: ONCE, when: { tag: ['FRA'], year: 1938 }, fx: [mil(), stab(-0.03)] },
  { id: 'e_ita_obili', cat: 'nat', n: 'Bitva o obilí', info: 'Každé pole se oseje, aby země nemusela dovážet.', cost: 30, cd: ONCE, when: { tag: ['ITA'] }, fx: [spirit('e_obili', 365), stab(0.02)] },
  { id: 'e_sov_udernici', cat: 'nat', n: 'Hnutí úderníků', info: 'Soutěže v překračování norem se rozšíří do všech závodů.', cost: 40, cd: 365, when: { tag: ['SOV'] }, fx: [spirit('e_udernici', 180)] },
  { id: 'e_usa_sbory', cat: 'nat', n: 'Pracovní sbory mládeže', info: 'Mladí nezaměstnaní sázejí lesy a staví cesty v národních parcích.', cost: 30, cd: 365, when: { tag: ['USA'], war: false }, fx: [stab(0.03), infra()] },
  { id: 'e_jap_koncerny', cat: 'nat', n: 'Spolupráce koncernů', info: 'Velké koncerny se zavážou stavět továrny podle plánu armády.', cost: 60, cd: ONCE, when: { tag: ['JAP'] }, fx: [civ(), mil(), stab(-0.02)] },
];
