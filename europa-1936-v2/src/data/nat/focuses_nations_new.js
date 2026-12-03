// P22: národní stromy nových zemí (Bhútán, Gdaňsk, čínští generálové, Meng-ťiang, Malajsko).
// Stejný tvar jako NATION_SPEC (`focuses_nations.js`): základ { eco, army, … } + jedinečné cíle `x`.
// Volby (`pick`) mají pod každou možností vlastní cestu aspoň čtyř cílů. Vlastní obsah, názvy a čísla.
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
const spirit = (id) => ({ t: 'spirit', id });
const bld = (k, n = 1) => ({ t: 'bld', k, n });
const party = (i, v) => ({ t: 'party', i, v });
const NAMES = {
  GER: 'Německo', POL: 'Polsko', ENG: 'Británie', FRA: 'Francie', SOV: 'SSSR', JAP: 'Japonsko', CHI: 'Čína', PRC: 'Čínští komunisté',
  RAJ: 'Indie', TIB: 'Tibet', NEP: 'Nepál', MON: 'Mongolsko', MAN: 'Mandžukuo', SIK: 'Sin-ťiang', HOL: 'Nizozemsko', SIA: 'Siam', USA: 'Spojené státy',
  AST: 'Austrálie', LIT: 'Litva', SWE: 'Švédsko', GXC: 'Kuang-si', YUN: 'Jün-nan', SHX: 'Šan-si', XSM: 'Si-pej San Ma', MEN: 'Meng-ťiang',
};
const rel = (tag, v) => ({ t: 'rel', tag, nm: NAMES[tag] || tag, v });

/** Volba: kořen `[suf, název, req, fx, info]` a možnosti `[suf, název, fx, info, cesta[[název, dny, fx, doplňky]]]` – každá možnost s řetězem pod sebou. */
function pick(tag, [rs, rn, rreq, rfx, rinfo], opts) {
  const p = tag.toLowerCase(), all = opts.map((o) => `${p}_${o[0]}`);
  const rows = [[rs, rn, 35, rreq, rfx, { info: rinfo }]];
  for (const [s, n, fx, info, chain] of opts) {
    rows.push([s, n, 35, [rs], fx, { info, excl: all.filter((x) => x !== `${p}_${s}`) }]);
    chain.forEach(([cn, days, cfx, extra = {}], i) => rows.push([`${s}${i + 1}`, cn, days, [i ? `${s}${i}` : s], cfx, extra]));
  }
  return rows;
}

export const NEW_SPEC = {
  // ---------------------------------------------------------------- Bhútán
  BHU: { eco: ['Klášterní hospodářství', 'Malé horské království mezi Tibetem a Indií.'], army: 'Královská stráž', rail: 'Stezky přes průsmyky', sci: 'Klášterní školy', unity: 'Dračí království', x: [
    ['dzong', 'Pevnosti dzongy', 35, ['army'], [boost('inf_zak', 0.4), ws(0.03)], { info: 'Staré klášterní pevnosti střeží každé údolí.' }],
    ['rice', 'Rýže a ječmen z údolí', 35, ['eco'], [civ(), stab(0.02)]],
    ['tibet', 'Obchod přes Himálaj', 35, ['trade'], [rel('TIB', 20), pp(20)]],
    ...pick('BHU', ['open', 'Otevřít království?', ['unity'], [pp(20)], 'Zůstat uzavřeným královstvím, nebo pustit do hor nový svět?'], [
      ['closed', 'Uzavřené království', [stab(0.04)], 'Žádní cizinci, žádné cizí dluhy.', [
        ['Rady klášterů', 35, [stab(0.02), pp(15)]],
        ['Soběstačná údolí', 49, [civ()]],
        ['Horské domobrany', 49, [man(0.002), boost('inf_hory', 0.3)]],
        ['Skryté království', 70, [stab(0.03), ws(0.03)], { mod: { stab: 0.02 } }],
      ]],
      ['careful', 'Opatrné otevření', [civ(), stab(-0.01)], 'Pustit do země učitele a inženýry, ale po svém.', [
        ['První nemocnice', 35, [stab(0.02)]],
        ['Cesta do Indie', 49, [infra()]],
        ['Malá vodní elektrárna', 49, [civ()]],
        ['Nový Bhútán', 70, [civ(), boost('vyz1')], { mod: { build: 0.02 } }],
      ]],
      ['india', 'Pod ochranou Indie', [rel('RAJ', 20), rel('ENG', 15)], 'Smlouva s Indií a korunou.', [
        ['Britský agent v Thimphu', 35, [rel('ENG', 10), pp(15)]],
        ['Roční podpora z Indie', 49, [civ()]],
        ['Výcvik u gurkhů', 49, [xp('land', 15), stock('pusky', 600)]],
        ['Pevná smlouva', 70, [rel('RAJ', 20), ws(0.03)]],
      ]],
    ]),
    ...pick('BHU', ['hills', 'Obrana hor', ['army'], [xp('land', 10)], 'Jak bránit zemi, kterou nelze obejít?'], [
      ['passes', 'Zatarasit průsmyky', [boost('inf_zak', 0.3)], 'Každý průsmyk se dá zavřít.', [
        ['Strážní věže', 35, [ws(0.02)]],
        ['Zásobárny v horách', 49, [stock('pusky', 600), stock('podpora', 20)]],
        ['Dělostřelectvo na mezích', 49, [stock('dela', 20)]],
        ['Nedobytné hory', 70, [spirit('k_horska_valka')]],
      ]],
      ['archers', 'Horalé a lučištníci', [man(0.002)], 'Každý muž zná své hory.', [
        ['Vesnické družiny', 35, [man(0.002)]],
        ['Lovecké stezky', 35, [boost('inf_hory', 0.3)]],
        ['Přepady z mlhy', 49, [xp('land', 15)]],
        ['Válka bez konce', 70, [spirit('k_odboj')]],
      ]],
    ]),
  ] },
  // ---------------------------------------------------------------- Gdaňsk
  DNZ: { eco: ['Svobodný přístav', 'Svobodné město pod dohledem Společnosti národů.'], army: 'Městská policie', rail: 'Přístavní dráhy', arm: 'Městské dílny', trade: 'Celní dohoda s Polskem', unity: 'Senát svobodného města', x: [
    ['yard', 'Loděnice u Visly', 49, ['eco'], [bld('dok', 1), civ()], { info: 'Velké loděnice v ústí Visly.' }],
    ['grain', 'Obilí z povodí Visly', 35, ['trade'], [civ(), rel('POL', 10)]],
    ['league', 'Vysoký komisař', 35, ['unity'], [rel('ENG', 15), rel('FRA', 15), stab(0.02)]],
    ...pick('DNZ', ['fate', 'Komu patří město?', ['unity'], [pp(25)], 'Město mezi Říší a Polskem musí jednou vybrat.'], [
      ['reich', 'Domů do Říše', [rel('GER', 30), party('fascism', 10)], 'Strana ve městě chce zpět k Německu.', [
        ['Stranické milice', 35, [man(0.002), party('fascism', 5)]],
        ['Zbraně přes Východní Prusko', 49, [stock('pusky', 1000), rel('GER', 10)]],
        ['Zavřít polský přístav', 49, [rel('POL', -20), ws(0.03)]],
        ['Spojení s Říší', 70, [rel('GER', 30), ws(0.04)]],
      ]],
      ['free', 'Svobodné město', [stab(0.03)], 'Zůstat svobodným městem pod ochranou Společnosti národů.', [
        ['Ústava města', 35, [stab(0.03)]],
        ['Mezinárodní přístav', 49, [civ()]],
        ['Záruky velmocí', 49, [rel('ENG', 15), rel('FRA', 15)]],
        ['Neutrální Gdaňsk', 70, [stab(0.03), pp(30)], { mod: { stab: 0.02 } }],
      ]],
      ['poland', 'Dohoda s Polskem', [rel('POL', 30)], 'Přístav žije z polského obilí a uhlí.', [
        ['Společná celnice', 35, [civ(), rel('POL', 10)]],
        ['Polské uhlí do přístavu', 49, [civ()]],
        ['Smíšená městská rada', 49, [stab(0.02)]],
        ['Brána Polska k moři', 70, [rel('POL', 20), civ()]],
      ]],
    ]),
    ...pick('DNZ', ['port', 'Budoucnost přístavu', ['eco'], [civ()], 'Obchod, nebo válečné lodě?'], [
      ['merchant', 'Obchodní přístav', [civ()], 'Sklady, jeřáby a obilí pro celé Pobaltí.', [
        ['Nové sklady', 35, [civ()]],
        ['Obchod se Švédskem', 49, [rel('SWE', 15), pp(15)]],
        ['Hanzovní tradice', 49, [civ()]],
        ['Perla Baltu', 70, [civ(), stab(0.02)], { mod: { imp: -0.05 } }],
      ]],
      ['naval', 'Válečné loděnice', [bld('dok', 1)], 'Stavět lodě pro toho, kdo zaplatí.', [
        ['Ponorkové doky', 49, [boost('ss2', 0.3)]],
        ['Lodní kotelny', 49, [mil()]],
        ['Torpédové dílny', 49, [boost('dd2', 0.3)]],
        ['Baltská loděnice', 70, [bld('dok', 1), xp('sea', 15)]],
      ]],
    ]),
  ] },
  // ---------------------------------------------------------------- Kuang-si
  GXC: { eco: ['Nová Kuang-si', 'Vzorná provincie na jihu Číny.'], army: 'Kuangsijská armáda', arm: 'Arzenál v Nan-ningu', unity: 'Tři soběstačnosti', staff: 'Štáb generálů z Kuej-linu', x: [
    ['militia', 'Domobrana v každé vsi', 35, ['army'], [man(0.004)], { info: 'Každý muž prošel výcvikem v domobraně.' }],
    ['tin', 'Cín a antimon', 35, ['eco'], [boost('tez2', 0.3)], { mod: { extract: 0.03 } }],
    ['schools', 'Školy pro rolníky', 35, ['sci'], [stab(0.03), boost('vyz1')]],
    ...pick('GXC', ['nanjing', 'Vztah k Nankingu', ['unity'], [pp(20)], 'Spojit se s ústřední vládou, nebo si držet vlastní cestu?'], [
      ['united', 'Jednota proti Japonsku', [rel('CHI', 30)], 'Před cizí hrozbou staré spory ustupují.', [
        ['Divize pro frontu', 35, [xp('land', 15), man(0.002)]],
        ['Společné velení', 49, [rel('CHI', 15)]],
        ['Obrana jihu', 49, [ws(0.03), stock('pusky', 1200)]],
        ['Pilíř odboje', 70, [ws(0.04), spirit('k_odboj')]],
      ]],
      ['southwest', 'Jihozápadní svaz', [rel('YUN', 30)], 'Jih proti nadvládě Nankingu.', [
        ['Dohoda s Jün-nanem', 35, [rel('YUN', 15)]],
        ['Společný trh jihu', 49, [civ()]],
        ['Jižní koalice', 49, [ws(0.03), pp(20)]],
        ['Jižní Čína', 70, [stab(0.03), mil()]],
      ]],
      ['own', 'Vlastní cesta', [stab(0.03)], 'Kuang-si si poradí sama.', [
        ['Provinční banka', 35, [civ()]],
        ['Vlastní celnice', 49, [pp(25)]],
        ['Silnice do Indočíny', 49, [infra(), rel('FRA', 10)]],
        ['Vzorný stát', 70, [civ(), stab(0.02)], { mod: { build: 0.02 } }],
      ]],
    ]),
    ...pick('GXC', ['soldier', 'Jaký voják', ['arm'], [xp('land', 10)], 'Malá vycvičená armáda, nebo celý lid ve zbrani?'], [
      ['elite', 'Malá elitní armáda', [xp('land', 20)], 'Méně divizí, ale nejlepších v Číně.', [
        ['Vojenská akademie', 35, [xp('land', 15)]],
        ['Cizí instruktoři', 49, [boost('org2', 0.3)]],
        ['Těžké zbraně', 49, [stock('dela', 40)]],
        ['Pověstné divize', 70, [spirit('f_elitni_jednotky')]],
      ]],
      ['people', 'Lid ve zbrani', [man(0.003)], 'Každá vesnice má svou rotu.', [
        ['Vesnické roty', 35, [man(0.003)]],
        ['Výcvik po žních', 49, [xp('land', 10)]],
        ['Zbraně z dílen', 49, [stock('pusky', 1500)]],
        ['Masová armáda jihu', 70, [spirit('f_masova_armada')]],
      ]],
    ]),
  ] },
  // ---------------------------------------------------------------- Jün-nan
  YUN: { eco: ['Cínové doly v Ke-ťiou', 'Hornatá provincie na hranici s Indočínou a Barmou.'], army: 'Jünnanská armáda', rail: 'Železnice do Hanoje', unity: 'Vláda maršála Lunga', x: [
    ['burma', 'Silnice do Barmy', 49, ['rail'], [infra(), rel('ENG', 15)], { info: 'Horská silnice spojí provincii s Barmou.' }],
    ['tin', 'Cínové hutě', 49, ['eco'], [civ(), boost('tez2', 0.3)], { mod: { extract: 0.04 } }],
    ['jungle', 'Válka v džungli', 35, ['army'], [boost('inf_komando', 0.4)]],
    ...pick('YUN', ['loyal', 'Jün-nan a ústřední vláda', ['unity'], [pp(20)], 'Poslouchat Nanking, nebo vládnout po svém?'], [
      ['china', 'Věrnost Číně', [rel('CHI', 30)], 'Divize z hor pro velkou válku.', [
        ['Pochod na sever', 35, [xp('land', 15)]],
        ['Týl odboje', 49, [civ()]],
        ['Zásobování z jihu', 49, [infra()]],
        ['Pevnost jihozápadu', 70, [ws(0.04), stab(0.02)]],
      ]],
      ['auto', 'Jünnanská samospráva', [stab(0.03)], 'Provincie si drží vlastní armádu i měnu.', [
        ['Vlastní měna', 35, [pp(20)]],
        ['Daň z opia a cínu', 49, [civ()]],
        ['Horské posádky', 49, [man(0.002), boost('inf_hory', 0.3)]],
        ['Království v horách', 70, [stab(0.03)], { mod: { stab: 0.02 } }],
      ]],
      ['france', 'Brána do Indočíny', [rel('FRA', 25)], 'Obchod a zbraně po francouzské železnici.', [
        ['Francouzští inženýři', 35, [infra()]],
        ['Zboží z Haiphongu', 49, [civ()]],
        ['Zbraně po dráze', 49, [stock('pusky', 1200), stock('dela', 20)]],
        ['Pevné spojení s mořem', 70, [rel('FRA', 15), civ()]],
      ]],
    ]),
    ...pick('YUN', ['opium', 'Makové pole', ['eco'], [pp(15)], 'Mák vynáší, ale ničí lidi.'], [
      ['ban', 'Zákaz opia', [stab(0.03), pp(-10)], 'Vymýtit mák a zasít obilí.', [
        ['Obilí místo máku', 35, [stab(0.02)]],
        ['Zdravější rekruti', 49, [man(0.002)]],
        ['Čaj z Pu-er', 49, [civ()]],
        ['Čistá provincie', 70, [stab(0.03)], { mod: { man: 0.02 } }],
      ]],
      ['monopoly', 'Státní monopol', [pp(30)], 'Peníze z máku na zbraně.', [
        ['Monopolní úřad', 35, [pp(20)]],
        ['Zbraně za opium', 49, [stock('pusky', 1200)]],
        ['Továrna v Kchun-mingu', 49, [mil()]],
        ['Bohatý jih', 70, [civ()], { mod: { cons: -0.02 } }],
      ]],
    ]),
  ] },
  // ---------------------------------------------------------------- Šan-si
  SHX: { eco: ['Desetiletý plán Šan-si', 'Vzorný guvernér a uhlí pod horami.'], army: 'Armáda Šan-si', arm: 'Arzenál v Tchaj-jüanu', rail: 'Úzkorozchodná dráha', unity: 'Svaz obětavých', x: [
    ['coal', 'Uhelné doly', 49, ['eco'], [civ(), boost('tez1', 0.3)], { mod: { extract: 0.04 } }],
    ['steel', 'Ocelárna v Tchaj-jüanu', 70, ['arm'], [mil(), boost('ind_mech', 0.3)]],
    ['wall', 'Obrana průsmyků', 35, ['army'], [boost('inf_zak', 0.4), ws(0.03)]],
    ...pick('SHX', ['side', 'Mezi třemi silami', ['unity'], [pp(25)], 'Nanking, komunisté, nebo Japonsko – s kým jít?'], [
      ['nanjing', 'Spojení s Nankingem', [rel('CHI', 30)], 'Starý generál se smíří s ústřední vládou.', [
        ['Druhá oblast války', 35, [xp('land', 15)]],
        ['Obrana Tchaj-jüanu', 49, [ws(0.03), stock('dela', 30)]],
        ['Uhlí pro odboj', 49, [civ()]],
        ['Severní val', 70, [spirit('k_obrana_do_hloubky')]],
      ]],
      ['front', 'Jednotná fronta', [rel('PRC', 25), party('communism', 5)], 'Spolupráce s komunisty proti vetřelci.', [
        ['Nová armáda dobrovolníků', 35, [man(0.003)]],
        ['Partyzáni v horách', 49, [boost('inf_hory', 0.3)]],
        ['Lidové výbory', 49, [stab(0.02), party('communism', 5)]],
        ['Válka za liniemi', 70, [spirit('k_odboj')]],
      ]],
      ['japan', 'Jednání s Japonskem', [rel('JAP', 25)], 'Zachránit provincii za cenu ústupků.', [
        ['Tajní vyslanci', 35, [pp(20)]],
        ['Obchod přes Pej-pching', 49, [civ()]],
        ['Ochrana dolů', 49, [stab(0.02)]],
        ['Samostatný sever', 70, [rel('JAP', 15), stab(0.02)]],
      ]],
    ]),
    ...pick('SHX', ['money', 'Peníze provincie', ['eco'], [pp(15)], 'Banka guvernéra, nebo státní podniky?'], [
      ['bank', 'Provinční banka', [civ()], 'Vlastní měna a úvěry pro podniky.', [
        ['Bankovky Šan-si', 35, [pp(20)]],
        ['Úvěry pro dílny', 49, [civ()]],
        ['Obchodní domy v Tchaj-jüanu', 49, [civ()]],
        ['Bohatá provincie', 70, [civ()], { mod: { build: 0.02 } }],
      ]],
      ['state', 'Podniky guvernéra', [mil()], 'Guvernér řídí doly, dráhy i továrny.', [
        ['Úřad guvernéra pro hospodářství', 35, [pp(15)]],
        ['Státní cementárna', 49, [civ()]],
        ['Zbrojovka pro sever', 49, [mil()]],
        ['Provinční plán', 70, [mil()], { mod: { prod: 0.02 } }],
      ]],
    ]),
  ] },
  // ---------------------------------------------------------------- Si-pej San Ma
  XSM: { eco: ['Vlna a sůl z Čching-chaje', 'Rodové panství generálů Ma na severozápadě.'], army: 'Muslimská jízda', rail: 'Silnice přes Kan-su', unity: 'Rodová věrnost', staff: 'Rada generálů Ma', x: [
    ['horse', 'Jízdní divize', 35, ['army'], [xp('land', 20), man(0.003)]],
    ['steppe', 'Válka na náhorní plošině', 35, ['horse'], [boost('auta2'), boost('inf_hory', 0.3)]],
    ['wool', 'Vlna pro celou Čínu', 35, ['eco'], [civ()]],
    ...pick('XSM', ['clan', 'Rod a stát', ['unity'], [pp(20)], 'Sloužit Číně, nebo vládnout severozápadu?'], [
      ['china', 'Věrnost Číně', [rel('CHI', 30)], 'Jízda Ma proti vetřelcům.', [
        ['Jízdní sbor pro frontu', 35, [xp('land', 15)]],
        ['Obrana Žluté řeky', 49, [ws(0.03)]],
        ['Koně pro armádu', 49, [stock('podpora', 30)]],
        ['Stráž severozápadu', 70, [ws(0.04), stab(0.02)]],
      ]],
      ['clans', 'Svaz rodů Ma', [stab(0.04)], 'Bratranci a strýcové drží každou provincii.', [
        ['Sňatky rodů', 35, [stab(0.02)]],
        ['Společná pokladna', 49, [civ()]],
        ['Rodové pluky', 49, [man(0.003)]],
        ['Panství Ma', 70, [stab(0.03)], { mod: { stab: 0.02 } }],
      ]],
      ['west', 'Tlak na Sin-ťiang', [rel('SIK', -15), ws(0.03)], 'Na západě leží slabší soused.', [
        ['Výzvědy v poušti', 35, [xp('land', 10)]],
        ['Pouštní jízda', 49, [boost('auta2', 0.3)]],
        ['Zásoby na pochod', 49, [stock('pusky', 1200)]],
        ['Válka v poušti', 70, [spirit('k_valka_v_pousti')]],
      ]],
    ]),
    ...pick('XSM', ['land', 'Půda a voda', ['eco'], [pp(15)], 'Zavodnit stepi, nebo chovat koně?'], [
      ['water', 'Zavlažování', [civ()], 'Kanály u Ning-sie a nová pole.', [
        ['Kanály u Žluté řeky', 49, [civ()]],
        ['Nové vesnice', 35, [man(0.002)]],
        ['Mlýny a sklady', 49, [civ()]],
        ['Zelená step', 70, [stab(0.03)], { mod: { build: 0.02 } }],
      ]],
      ['horses', 'Koňské chovy', [xp('land', 10)], 'Nejlepší koně v Číně.', [
        ['Hřebčíny', 35, [stock('podpora', 20)]],
        ['Jezdecké školy', 49, [xp('land', 15)]],
        ['Rychlé oddíly', 49, [boost('auta2', 0.3)]],
        ['Jezdci severozápadu', 70, [spirit('k_rychle_divize')]],
      ]],
    ]),
  ] },
  // ---------------------------------------------------------------- Meng-ťiang
  MEN: { eco: ['Uhlí z Ta-tchungu', 'Mongolské knížectví pod japonským dohledem.'], army: 'Mongolská národní armáda', unity: 'Mongolská samospráva', trade: 'Obchod přes Kalgan', x: [
    ['horse', 'Stepní jízda', 35, ['army'], [xp('land', 15), man(0.003)]],
    ['ore', 'Železná ruda z Lung-jenu', 49, ['eco'], [boost('tez1', 0.3), civ()], { mod: { extract: 0.03 } }],
    ['banners', 'Rady korouhví', 35, ['unity'], [stab(0.03), pp(15)]],
    ...pick('MEN', ['road', 'Cesta knížete', ['unity'], [pp(20)], 'Sloužit Japonsku, snít o velkém Mongolsku, nebo hledat jinou cestu?'], [
      ['japan', 'Věrnost Japonsku', [rel('JAP', 30)], 'Ochrana císařské armády.', [
        ['Japonští poradci', 35, [xp('land', 15)]],
        ['Zbraně z Mandžuska', 49, [stock('pusky', 1200), rel('MAN', 10)]],
        ['Doly pro císařství', 49, [civ()]],
        ['Spojenec Japonska', 70, [rel('JAP', 20), ws(0.04)]],
      ]],
      ['mongol', 'Velké Mongolsko', [rel('MON', 20), stab(0.02)], 'Všichni Mongolové v jednom státě.', [
        ['Mongolské školy', 35, [stab(0.02)]],
        ['Výzva Mongolům', 49, [man(0.002)]],
        ['Vlajka Čingisova rodu', 49, [stab(0.02), pp(20)]],
        ['Sen o stepi', 70, [ws(0.03)], { mod: { stab: 0.02 } }],
      ]],
      ['china', 'Tajné styky s Čínou', [rel('CHI', 20)], 'Pojistka pro dobu, kdy Japonsko padne.', [
        ['Vyslanec do Čchung-čchingu', 35, [rel('CHI', 10)]],
        ['Skryté zásoby', 49, [stock('pusky', 800)]],
        ['Věrní důstojníci', 49, [xp('land', 10)]],
        ['Druhá cesta', 70, [stab(0.03), pp(30)]],
      ]],
    ]),
    ...pick('MEN', ['force', 'Jaká armáda', ['army'], [xp('land', 10)], 'Jezdci stepí, nebo vojsko podle japonského vzoru?'], [
      ['cavalry', 'Jezdci stepí', [man(0.002)], 'Rychlí a vytrvalí.', [
        ['Jarní srazy jezdců', 35, [xp('land', 10)]],
        ['Výzvědná jízda', 49, [boost('auta2', 0.3)]],
        ['Zimní tažení', 49, [boost('inf_zima', 0.3)]],
        ['Vítr ze stepi', 70, [spirit('k_rychle_divize')]],
      ]],
      ['drill', 'Japonský výcvik', [xp('land', 15)], 'Instruktoři z Kwantungské armády.', [
        ['Kadetní škola', 35, [xp('land', 15)]],
        ['Dělostřelecký oddíl', 49, [stock('dela', 30)]],
        ['Drill pěchoty', 49, [boost('org2', 0.3)]],
        ['Ukázněná armáda', 70, [spirit('f_disciplina')]],
      ]],
    ]),
  ] },
  // ---------------------------------------------------------------- Malajsko
  MAL: { eco: ['Kaučuk a cín', 'Polovina světového kaučuku roste na poloostrově.'], army: 'Malajský pluk', rail: 'Železnice poloostrova', arm: 'Dílny v Singapuru', unity: 'Sultáni a koruna', x: [
    ['rubber', 'Kaučukové plantáže', 49, ['eco'], [civ(), boost('tez2', 0.3)], { mod: { extract: 0.05 } }],
    ['volunteer', 'Dobrovolnické sbory', 35, ['army'], [man(0.003), stock('pusky', 800)]],
    ['base', 'Námořní základna Singapur', 70, ['arm'], [bld('dok', 1), bld('nb', 1), xp('sea', 10)], { info: 'Největší dok na východě.' }],
    ...pick('MAL', ['defence', 'Jak bránit poloostrov', ['unity'], [ws(0.02)], 'Z moře, z džungle, nebo se spojenci?'], [
      ['fortress', 'Pevnost Singapur', [stock('pdela', 30)], 'Velká děla míří na moře.', [
        ['Pobřežní baterie', 49, [stock('dela', 30)]],
        ['Protiletadlová obrana', 49, [bld('aa', 1)]],
        ['Letiště na ostrově', 49, [bld('afb', 1)]],
        ['Gibraltar východu', 70, [spirit('k_pevnostni_armada')]],
      ]],
      ['jungle', 'Obrana poloostrova', [boost('inf_komando', 0.3)], 'Bránit se v džungli, ne jen za děly.', [
        ['Výcvik v džungli', 35, [xp('land', 15)]],
        ['Silnice na sever', 49, [infra()]],
        ['Pozice u Jitry', 49, [boost('inf_zak', 0.3), ws(0.02)]],
        ['Válka v pralese', 70, [spirit('k_ostrovni_valka')]],
      ]],
      ['allies', 'Spojenci v Pacifiku', [rel('AST', 20), rel('HOL', 20)], 'Společná obrana s Austrálií a Nizozemci.', [
        ['Australská brigáda', 35, [rel('AST', 10), xp('land', 10)]],
        ['Spojenecká letadla', 49, [bld('afb', 1)]],
        ['Společné hlídky', 49, [xp('sea', 10)]],
        ['Jižní obranná linie', 70, [ws(0.04), rel('USA', 10)]],
      ]],
    ]),
    ...pick('MAL', ['rule', 'Správa sultanátů', ['eco'], [pp(15)], 'Federace sultanátů, nebo přímá správa koruny?'], [
      ['fed', 'Federace sultanátů', [stab(0.03)], 'Sultáni vládnou s britskými rádci.', [
        ['Rada vládců', 35, [stab(0.02)]],
        ['Malajské školy', 49, [boost('vyz1')]],
        ['Státní služba', 49, [pp(20)]],
        ['Malajský svaz', 70, [stab(0.03)], { mod: { stab: 0.02 } }],
      ]],
      ['crown', 'Přímá správa', [civ()], 'Jedna vláda pro celý poloostrov.', [
        ['Jednotné zákony', 35, [pp(20)]],
        ['Přístavní dráha', 49, [infra()]],
        ['Cínové hutě', 49, [civ()]],
        ['Korunní kolonie', 70, [civ()], { mod: { build: 0.02 } }],
      ]],
    ]),
  ] },
};
