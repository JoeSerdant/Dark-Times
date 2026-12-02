// P13: převod výzbroje – výrobní linka může místo nové výroby přestavovat starší kusy ze skladu (vlastní čísla).
//  CONVERSIONS  cílová výzbroj → zdrojová, ze které se přestavuje    CONV.COST  podíl výrobní ceny za přestavbu
export const CONVERSIONS = { mtanky: 'ltanky', htanky: 'mtanky', pdela: 'dela' };
export const CONV = { COST: 0.4, AI_MIN: 30 };
