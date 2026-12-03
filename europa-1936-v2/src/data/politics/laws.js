// Zákony (M21): tři obory po třech až čtyřech krocích. Čísla jsou vlastní.
//  pp    cena v politické moci               req  { ws, stab } minimální podpora války a stabilita
//  mod   účinky: stab, ws (cíle), cons (spotřební zboží), build, prod, extract, imp (cena dovozu), man (lidská síla), research
// P8: pravidla změny zákonů (`req`):
//  ws / stab  minimum   wsBy { ideologie: ws }  jiný práh podle ideologie vlády   warWs  práh podpory války za války (nižší)
//  war  true = jen za války    ideo [ideologie]  jen při takové vládě (ideoWar true = za války platí pro všechny)
//  wt   P10: světové napětí potřebné v míru pro demokracie a neutrální vlády (fašismus a komunismus i válka ho nepotřebují)
//  ai   false = AI zákon sama nevolí (zoufalá opatření)
export const LAW_CATS = {
  eco: { n: 'Ekonomika', order: ['civ', 'low', 'early', 'war', 'total'] },
  con: { n: 'Odvod', order: ['disarm', 'vol', 'lim', 'ext', 'serv', 'all', 'barrel'] },
  trd: { n: 'Obchod', order: ['free', 'export', 'lim', 'closed'] },
  prs: { n: 'Tisk a propaganda', order: ['free', 'state', 'cens', 'prop'] },
  lab: { n: 'Práce', order: ['unions', 'std', 'over', 'forced'] },
};
export const LAW_CAT_IDS = Object.keys(LAW_CATS);
const FC = ['fascism', 'communism'];

export const LAWS = {
  eco: {
    civ: { n: 'Civilní ekonomika', pp: 0, req: {}, mod: {}, info: 'Mírové hospodářství: nejvíc spotřebního zboží, žádné příplatky.' },
    low: { n: 'Zbrojní program', pp: 100, req: { ws: 0.1 }, mod: { cons: -0.03 }, info: 'Malé státní zakázky pro zbrojovky.' },
    early: { n: 'Raná mobilizace', pp: 150, req: { wt: 0.1, ws: 0.2, wsBy: { fascism: 0.1, communism: 0.1 } }, mod: { cons: -0.07, stab: -0.01 }, info: 'Část spotřebního zboží ustoupí zbrojení.' },
    war: { n: 'Válečná ekonomika', pp: 250, req: { wt: 0.25, ws: 0.4, wsBy: { democracy: 0.5, fascism: 0.3, communism: 0.3 }, warWs: 0.2 }, mod: { cons: -0.15, prod: 0.05, stab: -0.03, mob: 0.25 }, info: 'Průmysl pracuje pro armádu; lidé si stěžují. Demokracie potřebují víc podpory války, za války stačí méně.' },
    total: { n: 'Totální mobilizace', pp: 350, req: { ws: 0.6, wsBy: { fascism: 0.45, communism: 0.45 }, war: true }, mod: { cons: -0.25, prod: 0.1, stab: -0.08, mob: 0.5 }, info: 'Všechno pro frontu – jen za války.' },
  },
  con: {
    disarm: { n: 'Odzbrojený národ', pp: 0, req: {}, mod: { man: -0.6, stab: 0.02, ws: -0.04 }, info: 'Skoro žádná armáda; lidé jsou klidní, ale bezbranní.' },
    vol: { n: 'Dobrovolnická armáda', pp: 0, req: {}, mod: { man: -0.2 }, info: 'Málo rekrutů, ale žádný odpor veřejnosti.' },
    lim: { n: 'Omezený odvod', pp: 0, req: {}, mod: {}, info: 'Běžná míra odvodu.' },
    ext: { n: 'Rozšířený odvod', pp: 150, req: { wt: 0.1, ws: 0.3, wsBy: { fascism: 0.2, communism: 0.2 }, warWs: 0.15 }, mod: { man: 0.5, stab: -0.02 }, info: 'Víc branců za cenu nespokojenosti.' },
    serv: { n: 'Branná služba', pp: 250, req: { wt: 0.25, ws: 0.5, wsBy: { fascism: 0.4, communism: 0.4 }, warWs: 0.3 }, mod: { man: 1, stab: -0.05, ws: -0.03 }, info: 'Dvojnásobný příliv lidské síly.' },
    all: { n: 'Všichni schopní', pp: 300, req: { ws: 0.65, war: true }, mod: { man: 1.5, prod: -0.05, stab: -0.07 }, info: 'Do zbraně jdou všichni schopní muži; v továrnách chybí dělníci. Jen za války.', ai: false },
    barrel: { n: 'Poslední záloha', pp: 350, req: { ws: 0.8, war: true }, mod: { man: 2.5, prod: -0.12, research: -0.05, stab: -0.12 }, info: 'Starci a chlapci v uniformách. Jen v zoufalé válce.', ai: false },
  },
  trd: {
    free: { n: 'Volný obchod', pp: 0, req: { ideo: ['democracy', 'neutrality'] }, mod: { imp: -0.2, stab: 0.03 }, info: 'Levnější dovoz surovin a spokojenější obchodníci. Diktatury ho nezavádějí.' },
    export: { n: 'Vývozní zaměření', pp: 50, req: {}, mod: { imp: -0.1, build: 0.03, extract: -0.03 }, info: 'Prodávat suroviny ven a za výnosy stavět.' },
    lim: { n: 'Omezený obchod', pp: 0, req: {}, mod: {}, info: 'Běžné obchodní podmínky.' },
    closed: { n: 'Uzavřené hospodářství', pp: 100, req: { wt: 0.2, ws: 0.3, wsBy: { fascism: 0, communism: 0 } }, mod: { imp: 0.3, extract: 0.1, stab: -0.02 }, info: 'Dražší dovoz, ale těžba doma vzroste. Diktatury mohou kdykoli.' },
  },
  prs: {
    free: { n: 'Svobodný tisk', pp: 50, req: { ideo: ['democracy'] }, mod: { research: 0.02, stab: -0.01, ws: -0.02 }, info: 'Noviny kritizují vládu i válku; myšlenky se šíří volně. Jen demokracie.' },
    state: { n: 'Státní dohled', pp: 0, req: {}, mod: {}, info: 'Tisk je volný, ale úřady ho sledují.' },
    cens: { n: 'Cenzura', pp: 100, req: { ideo: ['fascism', 'communism', 'neutrality'], ideoWar: true }, mod: { stab: 0.03, research: -0.02 }, info: 'Škrtání v novinách uklidní zemi. Demokracie jen za války.' },
    prop: { n: 'Státní propaganda', pp: 150, req: { ideo: FC }, mod: { ws: 0.06, stab: 0.02, research: -0.03 }, info: 'Jediný hlas ve všech novinách a rozhlase. Jen fašismus a komunismus.' },
  },
  lab: {
    unions: { n: 'Silné odbory', pp: 50, req: { ideo: ['democracy'] }, mod: { stab: 0.03, prod: -0.02 }, info: 'Kolektivní smlouvy a stávkové právo. Jen demokracie.' },
    std: { n: 'Běžná pracovní doba', pp: 0, req: {}, mod: {}, info: 'Osm hodin denně, šest dní v týdnu.' },
    over: { n: 'Přesčasy', pp: 100, req: { ws: 0.3, warWs: 0.1 }, mod: { prod: 0.04, stab: -0.02 }, info: 'Delší směny ve zbrojovkách.' },
    forced: { n: 'Pracovní povinnost', pp: 150, req: { ideo: FC, ws: 0.4 }, mod: { build: 0.06, prod: 0.03, stab: -0.05 }, info: 'Stát přiděluje práci každému. Jen fašismus a komunismus.' },
  },
};
