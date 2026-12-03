// P19: nároky na území a demilitarizovaná pásma (jako v HOI4). Vlastní výběr podle historie; státy se hledají podle jména.
// Nárok zkrátí ospravedlnění války proti vlastníkovi státu a zlevní stát na mírové konferenci; neplatí jako jádro (lidská síla, odpor).

export const CLAIMS_START = {
  HUN: ['Západní Slovensko', 'Východní Slovensko', 'Podkarpatská Rus', 'Sedmihradsko-sever', 'Vojvodina'],
  ITA: ['Azurové pobřeží', 'Savojsko', 'Korsika', 'Tunis', 'Malta', 'Dalmácie'],
  BUL: ['Jižní Dobrudža', 'Makedonie', 'Thrákie'],
  GER: ['Gdyně', 'Poznaň', 'Slezsko'],
  POL: ['Ostravsko'],
  LIT: ['Vilnius'],
  FIN: ['Karélie'],
  SOV: ['Viipuri'],
  GRE: ['Gjirokastra'],
  ALB: ['Kosovo'],
  SIA: ['Kambodža', 'Laos', 'Jižní Laos'],
  CHI: ['Mukden', 'Charbin', 'Cicikar', 'Žehol', 'Chej-che', 'Mu-tan-ťiang', 'Chulunbuir'],
  IRQ: ['Kuvajt'],
};

/** Demilitarizovaná pásma na začátku hry (Porýní). Pásmo zruší remilitarizace (cíl, rozhodnutí) nebo uplynutí lhůty. */
export const DMZ_START = {
  GER: { states: ['Dolní Porýní', 'Kolínsko', 'Mosela', 'Sársko', 'Falc'], hist: 66 },   // hist = den skutečné remilitarizace (7. 3. 1936; jen pro scénáře)
};

/** Stavby, které vlastník v demilitarizovaném pásmu stavět nesmí. */
export const DMZ_BAN = ['mil', 'afb', 'radar', 'aa', 'fort', 'cfort'];
