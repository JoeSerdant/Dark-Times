// P20: nové události s volbami (spouští je nové národní cíle účinkem `event`) a další volby existujících událostí.
// Vlastní názvy, texty a čísla. Nové události samy od sebe nenastanou (`from: 999999`), jen po splnění cíle.
// Další volby mají váhu AI 0: AI vybírá nejvyšší váhu a při shodě první volbu, takže její rozhodnutí (a historie) se nemění.
const E = (id, n, text, cond, opts) => ({ id, n, text, cond, opts: opts.map(([o, fx, ai]) => ({ n: o, fx, ai })), mtth: 1, cool: 0 });
const civ = (n = 1) => ({ t: 'factory', k: 'civ', n });
const stab = (v) => ({ t: 'stab', v });
const ws = (v) => ({ t: 'ws', v });
const pp = (v) => ({ t: 'pp', v });
const man = (v) => ({ t: 'man', v });
const infra = (n = 1) => ({ t: 'infra', n });
const stock = (eq, n) => ({ t: 'stock', eq, n });
const boost = (id, v) => ({ t: 'boost', id, v });
const slot = (v) => ({ t: 'boostslot', v });
const xp = (b, n) => ({ t: 'xp', b, n });
const bld = (k, n = 1) => ({ t: 'bld', k, n });
const party = (i, v) => ({ t: 'party', i, v });
const NAMES = { GER: 'Německo', SOV: 'SSSR', FRA: 'Francie', ENG: 'Británie', USA: 'Spojené státy', ROM: 'Rumunsko', YUG: 'Jugoslávie' };
const rel = (tag, v) => ({ t: 'rel', tag, nm: NAMES[tag] || tag, v });
const only = (tag) => ({ tags: [tag], from: 999999 });

export const EURO_EVENTS = [
  E('cze_e_ev_border', 'Incident v pohraničí', 'Při potyčce v pohraničním městečku zahynul četník. Noviny doma i v cizině volají po činech.', only('CZE'), [
    ['Vyšetřit a uklidnit situaci.', [stab(0.02), pp(-10)], 2],
    ['Vyhlásit v okresech stanné právo.', [ws(0.03), stab(-0.02)], 1],
    ['Požádat o mezinárodní pozorovatele.', [rel('ENG', 10), rel('FRA', 10), pp(-15)], 0],
  ]),
  E('cze_e_ev_buyers', 'Zahraniční kupci', 'Do Plzně a Brna přijíždějí delegace z půl Evropy. Kterým zakázkám dát přednost?', only('CZE'), [
    ['Spojencům z Malé dohody.', [rel('ROM', 10), rel('YUG', 10), pp(20)], 2],
    ['Tomu, kdo zaplatí v devizách.', [pp(45)], 1],
    ['Velmocem výměnou za záruky.', [rel('FRA', 10), rel('ENG', 10), rel('SOV', 10)], 0],
    ['Nikomu – vše pro vlastní armádu.', [stock('ltanky', 20), stock('pusky', 1000)], 0],
  ]),
  E('cze_e_ev_crisis', 'Ohrožená republika', 'Sousední velmoc hromadí vojska u hranic a žádá ústupky. Vláda musí jednat.', only('CZE'), [
    ['Vyhlásit všeobecnou mobilizaci.', [man(0.005), ws(0.06), stab(-0.03)], 2],
    ['Spolehnout se na spojence.', [rel('FRA', 10), rel('ENG', 10), stab(0.02)], 1],
    ['Hledat pomoc v Moskvě.', [rel('SOV', 25), stab(-0.02)], 0],
  ]),
  E('pol_e_ev_berlin', 'Nabídka z Berlína', 'Německý ministr navrhuje společný postup na východě a za to chce dálnici přes polské Pomoří.', only('POL'), [
    ['Odmítnout.', [ws(0.03), rel('GER', -10)], 2],
    ['Vyjednávat a získat čas.', [rel('GER', 10), pp(20), stab(-0.01)], 1],
    ['Informovat Londýn a Paříž.', [rel('ENG', 20), rel('FRA', 10), rel('GER', -15)], 0],
  ]),
  E('hun_e_ev_cabinet', 'Výběr předsedy vlády', 'Regent jmenuje nového předsedu vlády. Kandidáti se liší hlavně v tom, jak blízko chtějí mít Berlín.', only('HUN'), [
    ['Umírněný hrabě.', [stab(0.03), rel('ENG', 10)], 2],
    ['Pravicový generál.', [ws(0.04), party('fascism', 5), rel('GER', 10)], 1],
    ['Úřednický kabinet.', [pp(30)], 0],
  ]),
  E('rom_e_ev_guard', 'Gardisté v ulicích', 'Zelené košile pochodují městy a hrozí převratem. Král váhá.', only('ROM'), [
    ['Rozpustit gardu a zatknout vůdce.', [stab(0.03), ws(-0.02)], 2],
    ['Přizvat gardu do vlády.', [party('fascism', 8), stab(-0.04), ws(0.04)], 1],
    ['Vyčkat, až se unaví.', [pp(20), stab(-0.02)], 0],
  ]),
  E('swe_e_ev_ore', 'Ruda pro válčící strany', 'Obě strany chtějí švédskou rudu. Každá tona pomůže jedné z nich vyrobit víc zbraní.', only('SWE'), [
    ['Dodávat podle smluv.', [rel('GER', 10), pp(30)], 2],
    ['Omezit vývoz do Německa.', [rel('ENG', 15), rel('GER', -10)], 1],
    ['Prodávat všem za vyšší cenu.', [pp(45), stab(-0.02)], 0],
  ]),
];

/** Další volby existujících událostí: id → [[název, účinky]]. Příznaky (`flag`) první volby se přidají automaticky. */
export const EXTRA_OPTS = {
  // obecné
  harvest: [['Prodat přebytky do ciziny.', [pp(40)]]],
  war_fever: [['Zchladit hlavy – válka bude dlouhá.', [stab(0.04)]]],
  volunteers: [['Peníze z daru dát na letadla.', [xp('air', 15), ws(0.02)]]],
  war_heroes: [['Udělat z hrdinů instruktory.', [xp('land', 20)]]],
  strike: [['Povolat smírčího soudce.', [stab(0.02), pp(-10)]]],
  breakthrough: [['Utajit objev pro armádu.', [xp('land', 15), slot(0.1)]]],
  boom: [['Zvýšit mzdy.', [stab(0.05)]]],
  shortage: [['Hledat náhradní suroviny.', [boost('synt1', 0.2), pp(-10)]]],
  draft_unrest: [['Osvobodit od odvodu kvalifikované dělníky.', [stab(0.03), ws(-0.02)]]],
  war_weary: [['Vystřídat unavené vojáky na frontě.', [ws(0.03), stab(0.02), pp(-30)]]],
  accident: [['Odškodnit rodiny obětí.', [stab(0.03), pp(-30)]]],
  refugees: [['Přijmout jen odborníky.', [slot(0.1), pp(-10)]]],
  arms_fair: [['Nakoupit vzorky pro vlastní zbrojovky.', [stock('pusky', 300), pp(-15)]]],
  cold_winter: [['Poslat vojáky na pomoc obcím.', [stab(0.02), ws(0.02), pp(-10)]]],
  war_bond: [['Nucená půjčka od bank.', [pp(30), stab(-0.01)]]],
  // velmoci a historické
  ger_rhine: [['Vyslat jen policejní oddíly.', [ws(0.03), pp(40)]]],
  spr_tension: [['Odvolat nespolehlivé generály.', [stab(-0.06), ws(0.03), pp(20)]]],
  fra_cabinet: [['Vládnout dekrety.', [stab(0.04), ws(-0.02)]]],
  sov_plan_fx: [['Postavit nové železnice.', [infra(2)]]],
  cze_fort_fx: [['Stavět jen tam, kde hrozí nejvíc.', [stock('dela', 40), ws(0.02), pp(-10)]]],
  pol_reform: [['Reformovat jen jezdectvo.', [xp('land', 15), pp(-10)]]],
  ger_olympics: [['Pozvat cizí novináře.', [stab(0.02), pp(25)]]],
  ger_fourplan: [['Vsadit na syntetické palivo.', [boost('synt1', 0.4), pp(-20)]]],
  ger_union: [['Nabídnout hospodářskou unii.', [pp(30), stab(0.01)]]],
  ger_border_claims: [['Předat spor mezinárodní komisi.', [stab(0.03), ws(-0.02)]]],
  eng_rearm_debate: [['Zbrojit jen letectvo.', [xp('air', 25), pp(-20)]]],
  eng_empire_trade: [['Uzavřít dohody jen s dominii.', [pp(20), stab(0.02)]]],
  eng_crown: [['Trvat na rychlém řešení.', [stab(0.01), pp(10)]]],
  ita_prestige: [['Využít prestiže v diplomacii.', [pp(40)]]],
  fra_popular_front: [['Odložit reformy po volbách.', [pp(30), stab(-0.02)]]],
  fra_maginot: [['Prodloužit linii na sever.', [stock('dela', 80), ws(0.02), pp(-40)]]],
  ita_empire_proclaimed: [['Oslavit skromně, peníze dát armádě.', [ws(0.04), xp('land', 15)]]],
  ita_axis: [['Vyčkat na nabídky z Londýna.', [pp(20), stab(0.01)]]],
  sov_collective: [['Postavit u dolů nová města.', [infra(), stab(-0.01)]]],
  sov_officers: [['Poslat důstojníky do akademií.', [xp('land', 20), pp(-20)]]],
  pol_central_district: [['Stavět civilní závody.', [civ(), pp(-40)]]],
  cze_skoda: [['Prodávat jen licence.', [slot(0.2), pp(20)]]],
  spr_civil_war: [['Požádat o zahraniční zprostředkování.', [stab(-0.08), pp(20), ws(-0.02)]]],
  swe_ore: [['Prodávat jen neutrálním.', [pp(25), stab(0.02)]]],
  tur_modernize: [['Poslat důstojníky na studia do ciziny.', [xp('land', 20), pp(-20)]]],
  // regionální
  eu_refugees: [['Přijmout jen vědce a lékaře.', [boost('vyz1', 0.1), pp(-10)]]],
  eu_arms_fair: [['Nakoupit protiletadlová děla.', [stock('pldela', 30), pp(-20)]]],
  eu_neutral: [['Jednat s oběma tábory.', [pp(25), stab(0.01)]]],
  eu_flood: [['Postavit nové hráze.', [infra(), pp(-25)]]],
  eu_students: [['Povolat studenty do armády.', [man(0.001), stab(-0.02)]]],
  eu_occupied: [['Vysílat rozhlas pro odboj.', [ws(0.02), pp(-10)]]],
  am_coffee: [['Zničit přebytky a zvednout ceny.', [pp(20), stab(-0.01)]]],
  am_good_neighbor: [['Hledat obchod i v Evropě.', [pp(15), stab(0.02)]]],
  am_caudillo: [['Poslat je jako přidělence do ciziny.', [stab(0.01), pp(-15)]]],
  am_oil: [['Pozvat jinou zahraniční firmu.', [pp(25), rel('USA', -5)]]],
  am_hemisphere: [['Nabídnout jen přístavy.', [bld('nb'), rel('USA', 10)]]],
  am_rubber: [['Uložit zisky do státní pokladny.', [pp(40)]]],
  as_monsoon: [['Požádat o zahraniční pomoc.', [stab(0.02), pp(-10)]]],
  as_warlord: [['Jmenovat ho generálem.', [xp('land', 10), stab(0.01), pp(-10)]]],
  as_missionaries: [['Postavit vlastní státní školy.', [stab(0.02), pp(-20)]]],
  as_rail: [['Odmítnout cizí kapitál.', [ws(0.02), pp(10)]]],
  as_pacific: [['Hledat ochránce mezi velmocemi.', [stab(0.02), pp(-10)]]],
  as_independence: [['Slíbit provinciím samosprávu.', [stab(0.03), pp(-15)]]],
  me_oil: [['Rozdělit koncesi mezi více firem.', [pp(30), stab(0.01)]]],
  me_drought: [['Stavět zavlažovací kanály.', [stab(0.02), infra()]]],
  me_pilgrims: [['Postavit nemocnice pro poutníky.', [stab(0.02), pp(10)]]],
  me_nationalism: [['Založit národní mládež.', [man(0.001), ws(0.02)]]],
  me_canal: [['Pustit jen obchodní lodě.', [pp(20), stab(-0.01)]]],
  me_desert_war: [['Vycvičit pouštní hlídky.', [xp('land', 10), stock('auta', 30)]]],
  mn_mission: [['Přijmout misi jen pro letectvo.', [xp('air', 25)]]],
  mn_loan: [['Půjčit si na zbraně.', [stock('pusky', 800), stab(-0.02)]]],
  mn_border: [['Požádat o mezinárodní komisi.', [stab(0.01), pp(10)]]],
  mn_scientist: [['Přijmout ho do vojenské laboratoře.', [slot(0.15), xp('land', 5)]]],
  mn_olympics: [['Postavit nové stadiony a hřiště.', [stab(0.02), man(0.001)]]],
  mn_aid: [['Prodávat jen neutrálním.', [pp(20)]]],
};
