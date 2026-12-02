// Počáteční okupace: žádný stát není okupovaný.
export const createOcc = () => ({ ver: 0, st: {}, law: {}, col: {}, core: {} });   // P18: core = začleněná jádra (stát → [země])   // S7: okupační zákony ('okupant-vlastník' → id) a kolaborantské vlády (vlastník → okupant)
