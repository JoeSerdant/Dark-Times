// Jádrová území (P18). Vlastní obsah. Země bere za jádrová území státy, které vlastnila na začátku hry (1936), a navíc tyto:
//  tags    všechny původní státy uvedených zemí   states  jednotlivé státy podle jména ve světě
// Z vlastního nejádrového území má země jen zlomek lidské síly (`DIP.NONCORE_MAN`); stát lze za politickou moc začlenit (`integrateState`).
// Sem patří jen území, jejichž obyvatelé po připojení skutečně sloužili v armádě nového státu.
export const EXTRA_CORES = {
  GER: { tags: ['AUS'], states: ['Sudety-západ', 'Sudety-sever', 'Sudety-východ', 'Klaipėda'] },
  SOV: {
    tags: ['EST', 'LAT', 'LIT'],
    states: ['Besarábie-sever', 'Besarábie-střed', 'Budžak', 'Bialystok', 'Polesí', 'Grodno', 'Novogrudek', 'Vilnius', 'Volyň', 'Tarnopol', 'Lvov', 'Stanislavov'],
  },
};

// Embarga (P18). Vlastní obsah; dny hry od 1. 1. 1936 (den 0).
/** Embarga platná na začátku hry: sankce Společnosti národů vůči Itálii za válku v Habeši (zrušeny 15. 7. 1936, den 196). */
export const START_EMBARGOES = [
  { a: 'ENG', b: 'ITA', until: 196 },
  { a: 'FRA', b: 'ITA', until: 196 },
];
/**
 * Historická embarga, která uvalí AI (jen země, které drží historický kurz; hráčova země nikdy): `a` na `b` ode dne `from`,
 * je-li splněno `owns` ([země, stát] – země vlastní daný stát). Ropné embargo na Japonsko po obsazení jižní Indočíny (26.–28. 7. 1941).
 */
export const HIST_EMBARGOES = [
  { a: 'USA', b: 'JAP', from: 2033, until: 2200, owns: ['JAP', 'Kočinčína'] },
  { a: 'ENG', b: 'JAP', from: 2033, until: 2200, owns: ['JAP', 'Kočinčína'] },
  { a: 'HOL', b: 'JAP', from: 2035, until: 2200, owns: ['JAP', 'Kočinčína'] },
];
