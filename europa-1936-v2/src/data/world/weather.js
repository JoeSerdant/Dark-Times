// Počasí (P16): vlastní čísla. Pravděpodobnost srážkového dne podle podnebí a měsíce (leden–prosinec; jižní polokoule
// používá tabulku posunutou o půl roku), pravděpodobnost písečné bouře za suchého dne a účinky jednotlivých druhů počasí.
//  atk  postih útoku v boji (odečte se od násobku útoku)
//  spd  postih rychlosti pochodu
//  org  zpomalení obnovy organizace (podíl)
//  air  násobek účinnosti letectva nad regionem (hlídky, stíhání, podpora, bombardování)
//  attr navýšení opotřebení (násobí ztráty bez zásob; vánice a písečná bouře berou sílu i zásobovaným pochodujícím divizím)

export const WX_RAIN = {
  oceanic:       [0.55, 0.5, 0.46, 0.42, 0.4, 0.38, 0.38, 0.42, 0.45, 0.52, 0.56, 0.58],
  temperate:     [0.42, 0.4, 0.4, 0.42, 0.45, 0.46, 0.44, 0.4, 0.38, 0.42, 0.45, 0.45],
  continental:   [0.36, 0.33, 0.33, 0.37, 0.42, 0.45, 0.43, 0.38, 0.35, 0.39, 0.42, 0.39],
  subarctic:     [0.36, 0.32, 0.3, 0.3, 0.32, 0.38, 0.42, 0.45, 0.45, 0.43, 0.41, 0.38],
  arctic:        [0.3, 0.28, 0.26, 0.24, 0.22, 0.25, 0.3, 0.32, 0.33, 0.33, 0.31, 0.3],
  mediterranean: [0.42, 0.4, 0.36, 0.3, 0.22, 0.1, 0.05, 0.07, 0.15, 0.3, 0.4, 0.44],
  steppe:        [0.26, 0.23, 0.24, 0.28, 0.32, 0.32, 0.28, 0.24, 0.22, 0.26, 0.28, 0.27],
  semiarid:      [0.18, 0.16, 0.15, 0.12, 0.08, 0.04, 0.03, 0.04, 0.06, 0.1, 0.15, 0.18],
  desert:        [0.06, 0.05, 0.05, 0.04, 0.03, 0.02, 0.02, 0.02, 0.02, 0.03, 0.05, 0.06],
  alpine:        [0.38, 0.36, 0.4, 0.45, 0.48, 0.5, 0.48, 0.46, 0.42, 0.42, 0.42, 0.4],
  tropical:      [0.4, 0.38, 0.4, 0.45, 0.5, 0.5, 0.48, 0.48, 0.5, 0.52, 0.5, 0.45],
  monsoon:       [0.08, 0.08, 0.1, 0.15, 0.3, 0.65, 0.75, 0.75, 0.6, 0.3, 0.12, 0.08],
};

/** Písečné bouře za suchého dne (jaro je nejhorší). */
export const WX_SAND = {
  desert:   [0.03, 0.05, 0.08, 0.1, 0.09, 0.06, 0.04, 0.04, 0.04, 0.04, 0.03, 0.03],
  semiarid: [0.01, 0.02, 0.04, 0.05, 0.04, 0.03, 0.02, 0.02, 0.02, 0.02, 0.01, 0.01],
};

export const WX_TYPES = {
  clear:    { n: 'jasno',         atk: 0,    spd: 0,    org: 0,    air: 1,    attr: 0 },
  rain:     { n: 'déšť',          atk: 0.02, spd: 0.06, org: 0.02, air: 0.8,  attr: 0 },
  storm:    { n: 'bouře',         atk: 0.06, spd: 0.12, org: 0.05, air: 0.45, attr: 0.2 },
  snow:     { n: 'sněžení',       atk: 0.03, spd: 0.06, org: 0.03, air: 0.6,  attr: 0.2 },
  blizzard: { n: 'vánice',        atk: 0.1,  spd: 0.15, org: 0.1,  air: 0.1,  attr: 1 },
  sand:     { n: 'písečná bouře', atk: 0.1,  spd: 0.2,  org: 0.1,  air: 0.2,  attr: 1 },
};

export const WX = {
  ANOM: 6,          // denní odchylka teploty od průměru (± °C)
  DRIFT: 90,        // posun front za den k východu (body mapy, ~350 km)
  CELL: 260,        // velikost velkých front (body mapy, ~1000 km)
  CELL2: 110,       // drobnější přeháňky
  TIME: 4,          // za kolik dní se fronty promění
  TIME2: 2,
  HEAVY: 0.75,      // síla srážek, od které je déšť bouří
  BLIZZARD: 0.72,   // síla sněžení, od které je vánice (jen v mrazu pod −3 °C)
  MUD_K: 0.5,       // kolik bláta udělá déšť posledních dní
  MUD_SEASON: 0.2,  // jarní tání a podzimní plískanice v mírném pásu
  GROUND: { mudAtk: 0.05, mudSpd: 0.3, mudOrg: 0.1, snowAtk: 0.02, snowSpd: 0.05, snowOrg: 0.02 },
  COLD_SPD: 0.2,    // postihy za plný mráz v denním počasí: pochod, útok, obnova organizace (sníh na zemi a sněžení mají vlastní)
  COLD_ATK: 0.1,
  COLD_ORG: 0.3,
  CAP: { atk: 0.3, spd: 0.38, org: 0.6 },
  RAIL: 0.5,        // na železnici působí počasí na rychlost jen z poloviny
  ATTR_HP: 0.0003,  // ztráta síly za hodinu pochodu ve vánici nebo písečné bouři (podíl maxima)
};
