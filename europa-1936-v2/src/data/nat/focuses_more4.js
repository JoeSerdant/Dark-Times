// P4: velké rozšíření stromů všech zemí kromě velmocí (vlastní obsah) – osm větví: národní obrana, venkov, doprava a obchod,
// malá armáda, průmyslová modernizace, kultura, vnitřní politika a regionální větev podle světadílu. Prefix id `<tag>_p4_`.
// Cíle hlavně urychlují výzkum, dávají zkušenosti a zásoby; továrnu dává jen „Vlastní zbrojovka“ a „Ocelárna“ (pravidlo cílů).
import { COUNTRIES } from '../countries.js';

const stab = (v) => ({ t: 'stab', v });
const ws = (v) => ({ t: 'ws', v });
const pp = (v) => ({ t: 'pp', v });
const man = (v) => ({ t: 'man', v });
const infra = (n = 1) => ({ t: 'infra', n });
const boost = (id, v = 0.3) => ({ t: 'boost', id, v });
const slot = (v = 0.2) => ({ t: 'boostslot', v });
const xp = (b, n = 20) => ({ t: 'xp', b, n });
const stock = (eq, n) => ({ t: 'stock', eq, n });
const civ = (n = 1) => ({ t: 'factory', k: 'civ', n });
const mil = (n = 1) => ({ t: 'factory', k: 'mil', n });

function pair(a, b) {
  return [[...a.slice(0, 5), { ...(a[5] || {}), excl: [b[0]] }], [...b.slice(0, 5), { ...(b[5] || {}), excl: [a[0]] }]];
}

const AMERICAS = new Set(['CAN', 'MEX', 'GUA', 'HON', 'ELS', 'NIC', 'COS', 'PAN', 'CUB', 'HAI', 'DOM', 'COL', 'VEN', 'ECU', 'PRU', 'BOL', 'CHL', 'ARG', 'URG', 'PAR', 'BRA']);
const ASIA = new Set(['MAN', 'CHI', 'PRC', 'SIK', 'TIB', 'MON', 'TAN', 'SIA', 'AFG', 'RAJ', 'NEP', 'PHI', 'AST', 'NZL']);
const MIDEAST_AFRICA = new Set(['TUR', 'EGY', 'IRQ', 'PER', 'SAU', 'OMA', 'YEM', 'ETH', 'LBR', 'SAF']);

/** Regionální větev (pět cílů) podle světadílu země. */
function regional(tag, q) {
  if (AMERICAS.has(tag)) return [
    [q('reg1'), 'Panamerická konference', 35, [], [pp(25), stab(0.02)], { info: 'Státy obou Amerik jednají o společné bezpečnosti.' }],
    [q('reg2'), 'Exportní plodiny', 35, [q('reg1')], [boost('tez1')], { mod: { extract: 0.03 } }],
    [q('reg3'), 'Silnice přes kontinent', 49, [q('reg2')], [infra(), infra()]],
    [q('reg4'), 'Hájení pobřeží', 35, [q('reg1')], [boost('dd2'), xp('sea', 15)]],
    [q('reg5'), 'Americké investice', 49, [q('reg3')], [civ(), stab(-0.02)]],
  ];
  if (ASIA.has(tag)) return [
    [q('reg1'), 'Asijská spolupráce', 35, [], [pp(25)], { info: 'Sousedé hledají společnou cestu mezi mocnostmi.' }],
    [q('reg2'), 'Rýžová pole a zavlažování', 35, [q('reg1')], [stab(0.03), man(0.002)]],
    [q('reg3'), 'Horské průsmyky', 35, [q('reg1')], [boost('inf_hory'), infra()]],
    [q('reg4'), 'Džungle a bažiny', 35, [q('reg3')], [boost('sup_zen'), xp('land', 15)]],
    [q('reg5'), 'Námořní cesty Asie', 49, [q('reg2')], [boost('tr2', 0.2), boost('dd2')]],
  ];
  if (MIDEAST_AFRICA.has(tag)) return [
    [q('reg1'), 'Ropné koncese', 35, [], [boost('ind_rafin'), pp(20)], { info: 'Zahraniční společnosti hledají ropu – za jakou cenu?' }],
    [q('reg2'), 'Pouštní posádky', 35, [q('reg1')], [boost('sup_dop'), xp('land', 15)]],
    [q('reg3'), 'Kmenové rady', 35, [q('reg1')], [stab(0.04), man(0.002)]],
    [q('reg4'), 'Karavanní stezky', 35, [q('reg3')], [infra(), boost('auta2', 0.2)]],
    [q('reg5'), 'Vlastní rafinerie', 49, [q('reg2')], [boost('synt1', 0.2), boost('ind_destil', 0.2)], { mod: { extract: 0.03 } }],
  ];
  return [
    [q('reg1'), 'Evropská bezpečnost', 35, [], [pp(25), stab(0.02)], { info: 'Malé státy hledají záruky mezi velmocemi.' }],
    [q('reg2'), 'Regionální pakt', 35, [q('reg1')], [stab(0.03), xp('land', 10)]],
    [q('reg3'), 'Dunajská a baltská plavba', 35, [q('reg1')], [infra(), boost('tr2', 0.2)]],
    [q('reg4'), 'Společná obrana hranic', 49, [q('reg2')], [boost('pdela2'), boost('sup_zen')]],
    [q('reg5'), 'Evropský obchod', 49, [q('reg3')], [civ(), pp(20)]],
  ];
}

/** Rozšíření stromu nevelmoci `tag` (`DEF` = výchozí strom vydaných a nových zemí). Velmoci (tier 1) nic nedostanou. */
export function moreRows4(tag) {
  if ((COUNTRIES[tag]?.tier ?? 3) === 1) return [];
  const q = (s) => `${tag.toLowerCase()}_p4_${s}`;
  return [
    // ---- národní obrana
    [q('def1'), 'Pohraniční opevnění', 35, [], [boost('sup_zen'), boost('pdela2', 0.2)], { info: 'Bunkry a zátarasy na hlavních cestách do země.' }],
    [q('def2'), 'Domobrana', 35, [q('def1')], [man(0.003), ws(0.02)]],
    [q('def3'), 'Protitanková obrana', 35, [q('def1')], [boost('pdela2'), stock('pusky', 300)]],
    [q('def4'), 'Mobilizační sklady', 49, [q('def2')], [stock('pusky', 500), stock('podpora', 50)]],
    [q('def5'), 'Obrana hlavního města', 49, [q('def3')], [boost('art_opt'), xp('land', 20)]],
    // ---- venkov
    [q('agr1'), 'Pozemková reforma', 35, [], [stab(0.03), pp(10)], { info: 'Půda pro ty, kdo na ní pracují.' }],
    [q('agr2'), 'Meliorace a zavlažování', 35, [q('agr1')], [infra(), stab(0.02)]],
    ...pair(
      [q('agr3a'), 'Zemědělská družstva', 35, [q('agr2')], [stab(0.03)], { mod: { stab: 0.01 }, info: 'Rolníci sdílejí stroje a sklady.' }],
      [q('agr3b'), 'Velkostatky', 35, [q('agr2')], [boost('tez1', 0.2)], { mod: { extract: 0.02 }, info: 'Velké statky vyrábějí pro vývoz.' }],
    ),
    [q('agr4'), 'Traktory na venkov', 49, [], [boost('auta2'), man(0.002)], { any: [q('agr3a'), q('agr3b')] }],
    // ---- doprava a obchod
    [q('tra1'), 'Železniční síť', 35, [], [infra(), boost('sup_zel', 0.2)]],
    [q('tra2'), 'Modernizace přístavů', 35, [q('tra1')], [infra(), boost('tr2', 0.2)]],
    [q('tra3'), 'Civilní letiště', 35, [q('tra1')], [boost('air_trans'), xp('air', 10)]],
    [q('tra4'), 'Obchodní dohody', 35, [q('tra2')], [pp(30)]],
    [q('tra5'), 'Celostátní silnice', 49, [q('tra3')], [infra(), infra()]],
    // ---- malá armáda
    [q('arm1'), 'Důstojnická akademie', 35, [], [xp('land', 25)]],
    ...pair(
      [q('arm2a'), 'Nákup zbraní v cizině', 35, [q('arm1')], [stock('pusky', 800), stock('dela', 60)], { info: 'Rychle vyzbrojit armádu, i když za cizí peníze.' }],
      [q('arm2b'), 'Licenční výroba', 35, [q('arm1')], [boost('pusky2'), boost('dela2')], { info: 'Vyrábět doma podle cizích vzorů.' }],
    ),
    [q('arm3'), 'Vlastní zbrojovka', 49, [], [mil(), boost('inf_kul')], { any: [q('arm2a'), q('arm2b')] }],
    [q('arm4'), 'Motorizovaná brigáda', 49, [q('arm3')], [boost('mech', 0.2), stock('auta', 100)]],
    [q('arm5'), 'Letecký sbor', 35, [q('arm1')], [xp('air', 20), boost('sti2', 0.2)]],
    [q('arm6'), 'Generální štáb', 49, [q('arm4')], [boost('spoj'), xp('land', 20)]],
    // ---- průmyslová modernizace
    [q('ind1'), 'Elektrifikace', 35, [], [boost('org1'), infra()]],
    ...pair(
      [q('ind2a'), 'Zahraniční investice', 35, [q('ind1')], [boost('stav1'), pp(-10)], { mod: { build: 0.03 }, info: 'Cizí kapitál staví rychle, ale chce zisk.' }],
      [q('ind2b'), 'Státní podniky', 35, [q('ind1')], [boost('org1'), stab(0.02)], { mod: { prod: 0.02 }, info: 'Klíčová odvětví v rukou státu.' }],
    ),
    [q('ind3'), 'Ocelárna', 49, [], [civ(), boost('ind_slit', 0.2)], { any: [q('ind2a'), q('ind2b')] }],
    [q('ind4'), 'Chemický průmysl', 49, [q('ind3')], [boost('synt1', 0.2), boost('ind_kauc', 0.2)]],
    [q('ind5'), 'Rafinerie', 35, [q('ind3')], [boost('ind_rafin')]],
    [q('ind6'), 'Automobilka', 49, [q('ind4')], [boost('auta2'), stock('auta', 80)]],
    // ---- kultura a věda
    [q('cul1'), 'Národní akademie věd', 35, [], [boost('vyz_univ'), slot(0.15)]],
    [q('cul2'), 'Národní tisk', 35, [q('cul1')], [ws(0.03), pp(10)]],
    [q('cul3'), 'Sportovní hnutí', 35, [q('cul1')], [man(0.002), stab(0.02)]],
    [q('cul4'), 'Návrat emigrantů', 35, [q('cul2')], [man(0.003), boost('vyz1', 0.2)]],
    [q('cul5'), 'Technické ústavy', 49, [q('cul3')], [boost('lab1'), slot(0.2)]],
    // ---- vnitřní politika
    ...pair(
      [q('pol1a'), 'Nová ústava', 35, [], [stab(0.04)], { info: 'Pevná pravidla pro vládu i opozici.' }],
      [q('pol1b'), 'Silná vláda', 35, [], [pp(40), stab(-0.02)], { info: 'Méně debat, víc rozhodnutí.' }],
    ),
    [q('pol2'), 'Boj s korupcí', 35, [], [pp(30), stab(0.02)], { any: [q('pol1a'), q('pol1b')] }],
    [q('pol3'), 'Armáda mimo politiku', 35, [q('pol2')], [stab(0.03), xp('land', 10)]],
    [q('pol4'), 'Národní usmíření', 49, [q('pol3')], [stab(0.05)], { mod: { stab: 0.01 } }],
    // ---- regionální větev
    ...regional(tag, q),
  ];
}
