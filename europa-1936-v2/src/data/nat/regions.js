// P5: regiony menších zemí – regionální události, regionální rozhodnutí a vlastní národní rozhodnutí každé nevelmoci.
// Vlastní texty a čísla. Velmoci (tier 1) sem nepatří – mají vlastní obsah v events.js a decisions.js.
import { COUNTRIES } from '../countries.js';
import { MINOR_SPIRITS, MINOR_START } from './spirits_minor.js';

export const REGION_NAMES = { americas: 'Amerika', asia: 'Asie a Pacifik', mideast: 'Blízký východ a Afrika', europe: 'Evropa' };
const AMERICAS = ['CAN', 'MEX', 'GUA', 'HON', 'ELS', 'NIC', 'COS', 'PAN', 'CUB', 'HAI', 'DOM', 'COL', 'VEN', 'ECU', 'PRU', 'BOL', 'CHL', 'ARG', 'URG', 'PAR', 'BRA'];
const ASIA = ['MAN', 'CHI', 'PRC', 'SIK', 'TIB', 'MON', 'TAN', 'SIA', 'AFG', 'RAJ', 'NEP', 'PHI', 'AST', 'NZL', 'BHU', 'GXC', 'YUN', 'SHX', 'XSM', 'MEN', 'MAL'];
const MIDEAST = ['TUR', 'EGY', 'IRQ', 'PER', 'SAU', 'OMA', 'YEM', 'ETH', 'LBR', 'SAF'];

/** Region země (`americas` / `asia` / `mideast` / `europe`). */
export function regionOf(tag) {
  if (AMERICAS.includes(tag)) return 'americas';
  if (ASIA.includes(tag)) return 'asia';
  if (MIDEAST.includes(tag)) return 'mideast';
  return 'europe';
}
/** Nevelmoci (tier 2 a 3). */
export const MINORS = Object.keys(COUNTRIES).filter((t) => (COUNTRIES[t].tier ?? 3) > 1);
const membersOf = (r) => MINORS.filter((t) => regionOf(t) === r);

const stab = (v) => ({ t: 'stab', v });
const ws = (v) => ({ t: 'ws', v });
const pp = (v) => ({ t: 'pp', v });
const man = (v) => ({ t: 'man', v });
const flag = (id) => ({ t: 'flag', id });
const boost = (id, v = 0.3) => ({ t: 'boost', id, v });
const xp = (b, n) => ({ t: 'xp', b, n });
const stock = (eq, n) => ({ t: 'stock', eq, n });
const civ = (n = 1) => ({ t: 'factory', k: 'civ', n });
const mil = (n = 1) => ({ t: 'factory', k: 'mil', n });
const infra = (n = 1) => ({ t: 'infra', n });
const spirit = (id, days) => ({ t: 'spirit', id, days });
const bld = (k, n) => ({ t: 'bld', k, n });

// ---- regionální události: [id, název, text, podmínka, volby [[text, účinky, váha AI]], doplněk]
const EV = {
  europe: [
    ['eu_refugees', 'Uprchlíci za hranicí', 'Přes hranice přicházejí lidé prchající před režimy sousedů. Mezi nimi lékaři, inženýři i vojáci.', { from: 200 }, [['Přijmout je.', [man(0.002), boost('vyz1', 0.2), stab(-0.02)], 2], ['Zavřít hranice.', [stab(0.02), pp(15)], 1]]],
    ['eu_arms_fair', 'Zbrojní veletrh', 'Zbrojovky velmocí nabízejí na výstavě moderní výzbroj za výhodné úvěry.', { war: false, from: 120 }, [['Nakoupit pušky a děla.', [stock('pusky', 600), stock('dela', 40), pp(-25)], 2], ['Koupit jen licence.', [boost('pusky2', 0.2), boost('dela2', 0.2)], 1]]],
    ['eu_neutral', 'Otázka neutrality', 'Velvyslanci velmocí naléhají: na čí stranu se země postaví, až přijde válka?', { from: 400, war: false }, [['Ozbrojená neutralita.', [ws(0.03), spirit('d_obrana_hranic', 365)], 2], ['Hledat ochránce.', [stab(0.03), pp(30)], 1]]],
    ['eu_flood', 'Povodně', 'Rozvodněné řeky strhly mosty a zaplavily pole.', {}, [['Vyslat armádu na pomoc.', [stab(0.04), pp(-15)], 2], ['Nechat to na obcích.', [stab(-0.03)], 0]], { mtth: 500, cool: 700 }],
    ['eu_students', 'Studentské protesty', 'Univerzity stávkují; studenti žádají svobodu tisku a reformy.', { stabBelow: 0.6 }, [['Vyhovět.', [stab(0.03), pp(-20)], 1], ['Zavřít univerzity.', [stab(0.02), pp(-10)], 1]], { mtth: 400, cool: 600 }],
    ['eu_occupied', 'Odboj v okupované zemi', 'Za hranicí vzniká odboj. Žádá o zbraně a vysílačky.', { war: true, from: 1100 }, [['Poslat pomoc.', [pp(-30), xp('land', 15), ws(0.03)], 1], ['Nezasahovat.', [pp(15)], 2]]],
  ],
  americas: [
    ['am_coffee', 'Krach cen plodin', 'Ceny kávy, cukru a obilí na světových trzích padají. Plantážníci volají po pomoci.', { war: false }, [['Vykupovat úrodu.', [pp(-30), stab(0.04)], 2], ['Nechat trh být.', [stab(-0.04), pp(15)], 1]], { mtth: 450, cool: 800 }],
    ['am_good_neighbor', 'Politika dobrého souseda', 'Washington slibuje, že už nebude zasahovat do vnitřních věcí sousedů, a nabízí obchod.', { from: 60 }, [['Přijmout obchodní smlouvu.', [civ(), { t: 'rel', tag: 'USA', nm: 'Spojené státy', v: 30 }], 2], ['Zachovat odstup.', [ws(0.02), pp(20)], 1]]],
    ['am_caudillo', 'Spiknutí v kasárnách', 'Mladí důstojníci se scházejí po nocích. Říká se, že chystají převrat.', { stabBelow: 0.55 }, [['Zatknout spiklence.', [stab(0.03), pp(-10)], 2], ['Povýšit je.', [xp('land', 15), stab(-0.03)], 1]], { mtth: 350, cool: 700 }],
    ['am_oil', 'Spor o ropná pole', 'Zahraniční ropné společnosti odmítají platit vyšší daně.', { from: 300 }, [['Znárodnit těžbu.', [spirit('d_prospektori', 365), { t: 'rel', tag: 'USA', nm: 'Spojené státy', v: -20 }, ws(0.03)], 1], ['Vyjednat podíl.', [pp(40)], 2]]],
    ['am_hemisphere', 'Obrana polokoule', 'Válka v Evropě a Asii se blíží. Americké státy jednají o společné ochraně pobřeží.', { from: 1200 }, [['Pronajmout základny.', [bld('afb', 1), bld('dok', 1), stab(0.02)], 2], ['Hájit jen vlastní pobřeží.', [xp('sea', 20)], 1]]],
    ['am_rubber', 'Kaučukový boom', 'Válka žene ceny kaučuku a kovů vzhůru; doly a plantáže zaměstnávají tisíce lidí.', { from: 1300 }, [['Investovat zisky do továren.', [civ()], 2], ['Rozdělit zisky lidem.', [stab(0.05)], 1]]],
  ],
  asia: [
    ['as_monsoon', 'Silný monzun', 'Lijáky zatopily rýžová pole a přerušily silnice.', {}, [['Rozdělit zásoby rýže.', [stab(0.03), pp(-20)], 2], ['Šetřit zásoby pro armádu.', [stab(-0.03), ws(0.02)], 1]], { mtth: 450, cool: 700 }],
    ['as_warlord', 'Vzpurný místodržící', 'Guvernér vzdálené provincie odmítá posílat daně a verbuje vlastní vojsko.', { stabBelow: 0.65 }, [['Koupit jeho věrnost.', [pp(-30), stab(0.03)], 2], ['Poslat trestnou výpravu.', [xp('land', 15), stab(-0.02)], 1]], { mtth: 400, cool: 700 }],
    ['as_missionaries', 'Zahraniční misie', 'Misionáři zakládají školy a nemocnice; někteří ale mluví i o politice.', { war: false }, [['Podporovat školy.', [boost('vyz1', 0.2), stab(0.02)], 2], ['Omezit jejich činnost.', [ws(0.03)], 1]]],
    ['as_rail', 'Nabídka železnice', 'Cizí společnost nabízí postavit trať přes hory výměnou za těžební práva.', { war: false, from: 150 }, [['Přijmout.', [infra(2), stab(-0.02)], 2], ['Stavět sami, pomaleji.', [infra(1), pp(-20)], 1]]],
    ['as_pacific', 'Napětí v Pacifiku', 'Loďstva velmocí se střetávají na obchodních cestách. Přístavy se plní válečnými loděmi.', { from: 1000 }, [['Opevnit přístavy.', [bld('dok', 1), spirit('d_obrana_hranic', 365)], 2], ['Vyhlásit neutralitu.', [stab(0.03), pp(20)], 1]]],
    ['as_independence', 'Hnutí za samostatnost', 'Shromáždění žádají plnou samostatnost a vlastní armádu.', { from: 700 }, [['Vyjít vstříc.', [man(0.003), ws(0.03)], 2], ['Odložit to po válce.', [stab(-0.03), pp(30)], 1]]],
  ],
  mideast: [
    ['me_oil', 'Ropný nález', 'Geologové narazili na velké ložisko. Zahraniční firmy se předhánějí v nabídkách.', { from: 100 }, [['Udělit koncesi.', [pp(50), civ()], 2], ['Ponechat si ji.', [spirit('d_prospektori', 720), ws(0.02)], 1]]],
    ['me_drought', 'Sucho', 'Studny vysychají a stáda hynou. Kmeny táhnou k městům.', {}, [['Kopat nové studny.', [pp(-25), stab(0.04)], 2], ['Přesídlit kmeny.', [man(0.002), stab(-0.03)], 1]], { mtth: 500, cool: 800 }],
    ['me_pilgrims', 'Poutní sezóna', 'Tisíce poutníků proudí přes zemi; obchod kvete, ale úřady jsou přetížené.', { war: false }, [['Vybírat poplatky.', [pp(30)], 2], ['Zajistit ochranu cest.', [stab(0.03), xp('land', 10)], 1]], { mtth: 600, cool: 700 }],
    ['me_nationalism', 'Národní probuzení', 'Noviny a kavárny žijí myšlenkou nezávislosti na cizích mocnostech.', { from: 300 }, [['Postavit se do čela hnutí.', [ws(0.05), stab(0.02)], 2], ['Krotit nálady.', [stab(0.03), pp(-10)], 1]]],
    ['me_canal', 'Strategická cesta', 'Velmoci žádají právo přesunovat vojska přes území země.', { from: 1150 }, [['Povolit za odměnu.', [pp(40), stab(-0.03)], 1], ['Odmítnout.', [ws(0.04), spirit('d_obrana_hranic', 365)], 2]]],
    ['me_desert_war', 'Válka v poušti', 'Boje v severní Africe odhalily, jak důležité jsou vozidla a voda.', { from: 1500 }, [['Motorizovat posádky.', [boost('auta2'), stock('auta', 60)], 2], ['Spolehnout se na velbloudy.', [xp('land', 15)], 1]]],
  ],
};

// ---- společné události všech nevelmocí
const EV_MINOR = [
  ['mn_mission', 'Vojenská mise', 'Velmoc nabízí poslat důstojníky, aby vycvičili naši armádu.', { war: false, from: 90 }, [['Přijmout misi.', [xp('land', 30)], 2], ['Odmítnout – cizí vliv.', [ws(0.02), pp(15)], 1]]],
  ['mn_loan', 'Zahraniční půjčka', 'Banky v cizině nabízejí úvěr na výstavbu – s vysokým úrokem.', { war: false, from: 200 }, [['Půjčit si.', [civ(), stab(-0.02)], 2], ['Odmítnout.', [pp(10)], 1]]],
  ['mn_border', 'Pohraniční incident', 'Na hranici se strhla přestřelka s hlídkou sousední země. Noviny žádají odvetu.', {}, [['Uklidnit situaci.', [stab(0.02), pp(-10)], 2], ['Posílit hranici.', [ws(0.04), xp('land', 10)], 1]], { mtth: 500, cool: 700 }],
  ['mn_scientist', 'Vědec v exilu', 'Významný vědec hledá útočiště a nabízí své znalosti.', { from: 250 }, [['Přijmout ho.', [{ t: 'boostslot', v: 0.3 }], 2], ['Odmítnout.', [pp(10)], 0]]],
  ['mn_olympics', 'Sportovní úspěch', 'Reprezentanti přivezli z mezinárodních her medaile. Země slaví.', { from: 150, until: 400 }, [['Oslavit.', [stab(0.04), ws(0.02)], 1]]],
  ['mn_aid', 'Žádost o dodávky', 'Válčící velmoc žádá zbraně a suroviny. Platí zlatem.', { war: false, from: 1250 }, [['Prodat.', [pp(40), stab(-0.01)], 2], ['Odmítnout.', [ws(0.02)], 1]]],
];

const mkEvent = ([id, n, text, cond, opts, extra = {}], tags) => ({
  id, n, text, cond: { ...cond, tags }, mtth: extra.mtth ?? 180, cool: extra.cool ?? 0,
  opts: opts.map(([o, fx, ai]) => ({ n: o, fx, ai })),
});
export const REGION_EVENTS = [
  ...Object.entries(EV).flatMap(([r, list]) => list.map((e) => mkEvent(e, membersOf(r)))),
  ...EV_MINOR.map((e) => mkEvent(e, MINORS)),
];

// ---- regionální rozhodnutí: [id, název, popis, cena, obnova, podmínky, účinky]
const DEC = {
  europe: [
    ['eu_dec_bunkers', 'Pohraniční bunkry', 'Linie betonových objektů na hlavních cestách do země.', 45, 99999, { year: 1937 }, [spirit('d_obrana_hranic', 540)]],
    ['eu_dec_rail', 'Železniční dohoda', 'Společný jízdní řád a průjezd zboží se sousedy.', 30, 365, { war: false }, [infra(), pp(10)]],
    ['eu_dec_gold', 'Zlato do ciziny', 'Uložit státní poklad v bezpečí za oceánem.', 25, 99999, { year: 1938 }, [stab(0.04), ws(-0.02)]],
  ],
  americas: [
    ['am_dec_exports', 'Vývozní dohoda', 'Prodávat plodiny a kovy válčícím zemím.', 30, 365, { year: 1939 }, [civ(), { t: 'rel', tag: 'USA', nm: 'Spojené státy', v: 15 }]],
    ['am_dec_roads', 'Panamerická silnice', 'Úsek dálkové silnice přes vlastní území.', 35, 99999, {}, [infra(2)]],
    ['am_dec_navy', 'Pobřežní hlídky', 'Dělové čluny a letadla nad pobřežím.', 30, 365, {}, [xp('sea', 25), xp('air', 15)]],
  ],
  asia: [
    ['as_dec_roads', 'Horské silnice', 'Cesty přes průsmyky pro vozy a děla.', 35, 99999, {}, [infra(), boost('inf_hory', 0.3)]],
    ['as_dec_militia', 'Vesnické milice', 'Ozbrojit vesnice proti nájezdníkům.', 25, 365, {}, [man(0.003), stock('pusky', 300)]],
    ['as_dec_ports', 'Rozšíření přístavů', 'Hluboké kotviště a nové sklady.', 40, 99999, { war: false }, [bld('dok', 1), infra()]],
  ],
  mideast: [
    ['me_dec_oil', 'Ropné koncese', 'Pronajmout naleziště za podíl ze zisku.', 30, 99999, {}, [spirit('d_prospektori', 540), pp(20)]],
    ['me_dec_camel', 'Pouštní jízda', 'Rychlé oddíly na velbloudech a koních hlídají pouštní hranice.', 25, 365, {}, [xp('land', 25), boost('sup_dop', 0.2)]],
    ['me_dec_wells', 'Artézské studny', 'Voda pro osady a posádky v poušti.', 30, 365, { war: false }, [stab(0.04), man(0.001)]],
  ],
};
const DEC_MINOR = [
  ['mn_dec_guarantee', 'Žádost o záruky', 'Požádat velmoci o záruku nezávislosti.', 30, 365, { war: false, year: 1938 }, [stab(0.03), ws(0.03)]],
  ['mn_dec_licence', 'Nákup licencí', 'Vyrábět cizí zbraně doma podle licence.', 35, 300, {}, [boost('pusky2', 0.3), boost('art_opt', 0.2)]],
  ['mn_dec_reserve', 'Výcvik záloh', 'Krátká cvičení pro ročníky v záloze.', 25, 180, {}, [xp('land', 20), man(0.001)]],
];
const mkDec = ([id, n, info, cost, cd, when, fx], tag, cat) => ({ id, cat, n, info, cost, cd, when: { ...when, tag }, fx, ai: true });

// ---- národní rozhodnutí: TAG → [název, popis, druh], druh určuje účinky (viz KIND)
const KIND = {
  fort: [spirit('d_obrana_hranic', 720), stock('dela', 50)],
  ind: [civ(), infra()],
  arms: [mil(), stock('pusky', 300)],
  army: [xp('land', 40), man(0.003)],
  navy: [bld('dok', 2), xp('sea', 30)],
  air: [bld('afb', 2), xp('air', 30)],
  res: [spirit('d_prospektori', 720)],
  sci: [spirit('d_vedecky_program', 365), { t: 'boostslot', v: 0.3 }],
  unity: [stab(0.06), ws(0.04)],
  build: [spirit('d_stavebni_brigady', 365), infra()],
};
const NAT = {
  SPR: ['Obnova zničených měst', 'Stavební program po letech bojů.', 'build'], NSP: ['Obnova zničených měst', 'Obnova mostů, silnic a továren.', 'build'],
  POL: ['Centrální průmyslový okruh', 'Nové závody v bezpečné oblasti uprostřed země.', 'ind'], CZE: ['Zbrojovky ve vnitrozemí', 'Výroba přesunutá dál od hranic.', 'arms'],
  ROM: ['Ropná pole', 'Moderní vrty a rafinerie.', 'res'], YUG: ['Horské pevnosti', 'Úkryty a sklady v horách.', 'fort'], TUR: ['Úžinové pevnosti', 'Baterie nad průlivy.', 'fort'],
  VIC: ['Národní revoluce', 'Nový řád a disciplína.', 'unity'], CAN: ['Výcvikové letecké školy', 'Piloti z celého společenství.', 'air'], MEX: ['Znárodnění ropy', 'Ropa patří národu.', 'res'],
  ARG: ['Státní hutě', 'Vlastní ocel pro zbrojovky.', 'arms'], BRA: ['Ocelárna ve vnitrozemí', 'Velký závod s cizí pomocí.', 'ind'], SAF: ['Zlaté doly', 'Zlato platí výzbroj.', 'res'],
  CHI: ['Přesun průmyslu do vnitrozemí', 'Továrny daleko od pobřeží.', 'ind'], RAJ: ['Rekrutace v provinciích', 'Dobrovolníci z celého subkontinentu.', 'army'], AST: ['Domácí letecký průmysl', 'Montovny letadel.', 'air'],
  IRE: ['Domácí obrana', 'Dobrovolníci střeží pobřeží.', 'unity'], HOL: ['Vodní linie', 'Zaplavitelné pásy krajiny.', 'fort'], BEL: ['Pevnosti na řekách', 'Moderní forty u kanálů.', 'fort'],
  LUX: ['Neutralita velkovévodství', 'Spoléhat na smlouvy.', 'unity'], SWI: ['Alpská pevnost', 'Ústup do hor a obrana průsmyků.', 'fort'], AUS: ['Vlastenecká fronta', 'Sjednocení země proti tlaku zvenčí.', 'unity'],
  POR: ['Atlantické přístavy', 'Loďstvo a přístavy pro obchod.', 'navy'], DEN: ['Pobřežní obrana', 'Baterie a minová pole.', 'navy'], NOR: ['Obchodní loďstvo', 'Rejdaři rozšiřují flotilu.', 'navy'],
  SWE: ['Ozbrojená neutralita', 'Vlastní letadla a děla.', 'arms'], FIN: ['Obranná linie', 'Bunkry na šíji.', 'fort'], EST: ['Obrana pobřeží', 'Baterie na ostrovech.', 'fort'],
  LAT: ['Ochranné sbory', 'Dobrovolníci v každém kraji.', 'army'], LIT: ['Střelecký svaz', 'Výcvik dobrovolníků.', 'army'], HUN: ['Program z Győru', 'Velký zbrojní program.', 'arms'],
  BUL: ['Obnova armády', 'Odvody a nová výzbroj.', 'army'], GRE: ['Pevnostní linie', 'Bunkry na severní hranici.', 'fort'], ALB: ['Horské oddíly', 'Výcvik pro horskou válku.', 'army'],
  ICE: ['Rybářská flotila', 'Lodě a přístavy.', 'navy'], EGY: ['Bavlna pro svět', 'Výnosy z bavlny do továren.', 'ind'], IRQ: ['Ropovod ke břehu', 'Ropa k přístavům.', 'res'],
  PER: ['Transíránská dráha', 'Železnice od moře k moři.', 'build'], SAU: ['Ropné objevy', 'Nová ložiska v poušti.', 'res'], SLO: ['Národní garda', 'Mladí muži do uniforem.', 'army'],
  CRO: ['Domobrana', 'Domácí ozbrojené síly.', 'army'], OMA: ['Pobřežní pevnosti', 'Přístavy pod ochranou.', 'navy'], GUA: ['Silnice do hor', 'Spojení vesnic s městy.', 'build'],
  HON: ['Banánové přístavy', 'Přístavy a železnice.', 'build'], ELS: ['Kávová republika', 'Výnosy z kávy do státní pokladny.', 'ind'], NIC: ['Národní garda', 'Výcvik armády.', 'army'],
  COS: ['Školství místo armády', 'Učitelé, ne vojáci.', 'sci'], PAN: ['Zóna průplavu', 'Přístavy u průplavu.', 'navy'], CUB: ['Cukrovary', 'Modernizace cukrovarů.', 'ind'],
  HAI: ['Obnova země', 'Silnice a mosty.', 'build'], DOM: ['Pořádek a stavby', 'Velké stavby v hlavním městě.', 'build'], COL: ['Letecká linka', 'Letiště v horách.', 'air'],
  VEN: ['Ropný boom', 'Ropa z jezera.', 'res'], ECU: ['Pobřežní obrana', 'Hlídky na pobřeží.', 'navy'], PRU: ['Doly v Andách', 'Měď a stříbro.', 'res'],
  BOL: ['Obnova armády', 'Poučení z války v buši.', 'army'], CHL: ['Ledkové doly', 'Výnosy z ledku.', 'res'], URG: ['Švýcarsko Ameriky', 'Stabilita a obchod.', 'unity'],
  PAR: ['Vítězná armáda', 'Veteráni války v buši.', 'army'], ETH: ['Obrana vysočiny', 'Pevnosti v horách.', 'fort'], LBR: ['Kaučukové plantáže', 'Kaučuk pro svět.', 'res'],
  MAN: ['Průmyslový plán', 'Těžký průmysl s cizí pomocí.', 'ind'], PRC: ['Partyzánské základny', 'Odboj v horách.', 'army'], SIK: ['Obchod přes poušť', 'Karavany a silnice.', 'build'],
  TIB: ['Klášterní stráže', 'Obrana průsmyků.', 'fort'], MON: ['Jezdecké divize', 'Rychlé oddíly ve stepi.', 'army'], TAN: ['Stepní stráž', 'Hlídky v horách.', 'army'],
  SIA: ['Modernizace království', 'Úřady, školy a silnice.', 'build'], AFG: ['Horské kmeny', 'Kmenové milice.', 'army'], NEP: ['Horské pluky', 'Výcvik horských vojáků.', 'army'],
  YEM: ['Horské pevnosti', 'Obrana výšin.', 'fort'], PHI: ['Národní armáda', 'Desetiletý plán obrany.', 'army'], NZL: ['Námořní divize', 'Lodě pro jižní moře.', 'navy'],
  // P22
  BHU: ['Dzongy v údolích', 'Opravit staré pevnosti.', 'fort'], DNZ: ['Přístav a loděnice', 'Nové jeřáby a doky.', 'navy'], GXC: ['Domobrana provincie', 'Výcvik vesnických rot.', 'army'],
  YUN: ['Cínové hutě', 'Výnosy z cínu.', 'res'], SHX: ['Tchajjüanský arzenál', 'Zbraně z vlastních dílen.', 'ind'], XSM: ['Jízda rodu Ma', 'Koně a jezdci ze stepi.', 'army'],
  MEN: ['Doly Ta-tchungu', 'Uhlí pro továrny.', 'res'], MAL: ['Silnice na poloostrově', 'Cesty mezi plantážemi.', 'build'],
};

export const REGION_DECISIONS = [
  ...Object.entries(DEC).flatMap(([r, list]) => list.map((d) => mkDec(d, membersOf(r), 'nat'))),
  ...DEC_MINOR.map((d) => mkDec(d, MINORS, d[0] === 'mn_dec_guarantee' ? 'dip' : 'mil')),
  ...Object.entries(NAT).filter(([t]) => COUNTRIES[t]).map(([t, [n, info, kind]]) => ({ id: `${t.toLowerCase()}_nat_p5`, cat: 'nat', n, info, cost: 50, cd: 99999, when: { tag: [t] }, fx: KIND[kind], ai: true })),
];
// P6: nevelmoc se může jednou za hru zbavit špatného počátečního ducha (od roku 1937, za vysokou cenu)
for (const [t, id] of Object.entries(MINOR_START)) {
  const S = MINOR_SPIRITS[id];
  if (S.tone !== 'bad' || !COUNTRIES[t]) continue;
  REGION_DECISIONS.push({ id: `${t.toLowerCase()}_unspirit_p6`, cat: 'pol', n: `Překonat: ${S.n}`, info: 'Dlouhá a nákladná snaha zbavit zemi starého břemene.', cost: 90, cd: 99999, when: { tag: [t], year: 1937, stab: [0.4, 1] }, fx: [{ t: 'unspirit', id }, stab(0.02)], ai: true });
}
