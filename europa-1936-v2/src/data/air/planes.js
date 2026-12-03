// Letouny a počáteční letectvo zemí (M30). Čísla jsou vlastní, zmenšená do měřítka hry.
//  atk    síla ve vzdušném boji (hlídky)        cas    podpora pozemních bojů (bonus k útoku divizí)
//  bomb   síla při bombardování                 range  dolet z letiště v km
//  rocket raketa (M82): na misi ji nikdo nezastaví, ale denně se spotřebuje podíl `AIR.ROCKET_USE`
//  nt    P19: násobek nočního postihu (strategické bombardéry létají v noci nejlépe; chybí = 1)
//  unlock id technologie, která typ odemyká (null = od začátku)   role: 'air' hlídky, 'cas' podpora, 'bomb' bombardování
//  carrier palubní letoun (M90): nesestavuje se do křídel na letištích, doplňuje paluby letadlových lodí (`deck` v SHIPS); `nav` = síla úderu na lodě
//  P19: sup = náklad zásob (zásobování ze vzduchu), rec = průzkum nad bojištěm, free = AI ho vyrábí jen ve volné hře (historii nemění)
//  mise P19: 'sup' zásobování ze vzduchu, 'rec' průzkum, 'npat' námořní hlídky, 'log' úder na zásobování, 'kam' sebeobětní útok na lodě; 'tr' výcvik umí každý typ
export const PLANES = {
  sti: { n: 'Stíhací letoun', ab: 'STÍ', atk: 6, cas: 0.4, bomb: 0, range: 600, unlock: null, roles: ['air', 'int'], info: 'Vybojuje nadvládu ve vzduchu a kryje vlastní letadla.' },
  bit: { n: 'Bitevní letoun', ab: 'BIT', atk: 2, cas: 5, bomb: 1, range: 450, unlock: null, roles: ['cas', 'nav', 'port', 'log', 'kam'], info: 'Podporuje pozemní boje: bonus k útoku divizí ve zvoleném státě.' },
  tac: { n: 'Taktický bombardér', ab: 'TAK', atk: 1, cas: 3, bomb: 4, range: 800, nt: 0.8, unlock: null, roles: ['cas', 'bomb', 'nav', 'port', 'log', 'kam'], info: 'Univerzální: podpora boje i bombardování.' },
  rak: { n: 'Raketa', ab: 'RAK', atk: 0, cas: 0, bomb: 14, range: 900, unlock: 'rakety', roles: ['bomb'], rocket: true, info: 'Úder na zázemí, který stíhači ani radar nezastaví. Každá raketa letí jen jednou: křídlo na misi se rychle spotřebuje.' },
  str: { n: 'Strategický bombardér', ab: 'STR', atk: 0.5, cas: 0, bomb: 10, range: 1500, nt: 0.5, unlock: 'strbomb', roles: ['bomb', 'port'], info: 'Dálkové bombardování zázemí: ničí zásoby a podlamuje podporu války.' },
  pal: { n: 'Palubní letoun', ab: 'PAL', atk: 4, cas: 3, bomb: 0, nav: 1.3, range: 400, unlock: null, roles: [], carrier: true, info: 'Startuje z letadlové lodi: první úder v námořní bitvě a podpora bojů na pobřeží. Do flotil se doplňuje v domovském přístavu.' },
  // P19: další typy (jako v HOI4 od By Blood Alone; čísla vlastní)
  tst: { n: 'Těžký stíhač', ab: 'TST', atk: 7, cas: 1, bomb: 0.5, range: 1100, unlock: 'air_nadr', free: 1, roles: ['air', 'int', 'log'], info: 'Dvoumotorový stíhač s dlouhým doletem: doprovází bombardéry hluboko nad nepřítele.' },
  nbo: { n: 'Námořní bombardér', ab: 'NBO', atk: 1, cas: 1, bomb: 1.5, nav: 7, range: 1000, unlock: 'air_nbo', free: 1, roles: ['nav', 'port', 'npat', 'kam'], info: 'Torpéda a pumy proti lodím: nejsilnější úder na nepřátelské flotily z pevninských letišť.' },
  trn: { n: 'Dopravní letoun', ab: 'DOP', atk: 0, cas: 0, bomb: 0, sup: 1, range: 1200, unlock: 'air_trans', free: 1, roles: ['sup'], info: 'Shazuje zásoby divizím ve zvoleném státě – i obklíčeným, kam nevede žádná cesta.' },
  prz: { n: 'Průzkumný letoun', ab: 'PRZ', atk: 0.5, cas: 0, bomb: 0, rec: 1, range: 900, unlock: 'air_prz', free: 1, roles: ['rec'], info: 'Snímkuje pozice nepřítele: vlastní divize v bitvách ve zvoleném státě mají lepší průzkum.' },
  nhl: { n: 'Námořní hlídkový letoun', ab: 'NHL', atk: 0.5, cas: 0, bomb: 0.5, nav: 1.5, range: 1800, unlock: 'air_nhl', free: 1, roles: ['npat', 'nav'], info: 'Dálkový hydroplán: najde nepřátelské lodě u pobřeží, takže je vlastní údery na lodě zasáhnou silněji.' },
};
export const PLANE_IDS = Object.keys(PLANES);

export const AIR_PROD = {
  sti: { cost: 12, res: { ocel: 1, hlinik: 1.5, ropa: 0.3 } },
  bit: { cost: 14, res: { ocel: 1.2, hlinik: 1.6, ropa: 0.4 } },
  tac: { cost: 22, res: { ocel: 2, hlinik: 2.5, ropa: 0.6 } },
  str: { cost: 55, res: { ocel: 5, hlinik: 6, ropa: 1.2, chrom: 0.5 } },
  rak: { cost: 9, res: { ocel: 1, hlinik: 0.6, ropa: 0.5 } },
  pal: { cost: 14, res: { ocel: 1, hlinik: 1.5, ropa: 0.3 } },
  tst: { cost: 20, res: { ocel: 1.6, hlinik: 2.4, ropa: 0.5 } },
  nbo: { cost: 24, res: { ocel: 2, hlinik: 2.6, ropa: 0.6 } },
  trn: { cost: 16, res: { ocel: 1.2, hlinik: 2, ropa: 0.4 } },
  prz: { cost: 10, res: { ocel: 0.8, hlinik: 1.2, ropa: 0.2 } },
  nhl: { cost: 26, res: { ocel: 2, hlinik: 3, ropa: 0.6 } },
};

/** Počáteční letouny zemí; chybí-li záznam, použije se výchozí podle velikosti země (tier). */
export const AIR_NATIONAL = {
  GER: { sti: 160, bit: 90, tac: 120 },
  ENG: { sti: 150, bit: 70, tac: 110, pal: 10 },
  FRA: { sti: 170, bit: 60, tac: 70, pal: 5 },
  ITA: { sti: 140, bit: 60, tac: 90 },
  SOV: { sti: 300, bit: 150, tac: 200 },
  SPR: { sti: 60, bit: 30, tac: 40 },
  POL: { sti: 60, bit: 30, tac: 40 },
  TUR: { sti: 30, bit: 20, tac: 20 },
};
export const AIR_TIER = { 1: { sti: 100, bit: 50, tac: 60 }, 2: { sti: 36, bit: 18, tac: 18 }, 3: { sti: 10, bit: 5, tac: 5 } };
