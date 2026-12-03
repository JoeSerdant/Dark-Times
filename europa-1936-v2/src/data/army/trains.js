// P19: vlaky na železnici (jako v HOI4 od Arms Against Tyranny, čísla vlastní): vyrobená výzbroj (`zdela`, `pvlaky`) se nasadí jako samostatný
// vlak na vlastní železnici. Železniční dělo podporuje bitvy v dosahu, obrněný vlak hlídá železnici okupovaného státu (posílí posádku).
export const TRAINS = {
  rg: { n: 'Železniční dělo', eq: 'zdela', info: 'Stojí-li na železnici do 150 km od bitvy, přidá vlastním divizím +5 % útoku (nejvýš +15 % za tři děla).' },
  at: { n: 'Obrněný vlak', eq: 'pvlaky', info: 'Ve státě, kde stojí, posílí posádku okupovaného území jako 1,5 divize navíc.' },
};
export const TRAIN_IDS = Object.keys(TRAINS);
