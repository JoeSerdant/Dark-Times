// P15: světové napětí z činů – záznamy deníku, které napětí zvednou (jednorázově, pak denně opadá), a zbrojení.
// Vlastní čísla. `y` = podmínka na pole `y` záznamu (např. jen přijaté ultimátum).

export const TENSION_EV = {
  war: { n: 'Vyhlášené války', v: 0.025 },
  cap: { n: 'Kapitulace', v: 0.02 },
  cede: { n: 'Vynucené mírové smlouvy', v: 0.015 },
  annex: { n: 'Anexe', v: 0.03 },
  puppet: { n: 'Dosazené loutkové vlády', v: 0.02 },
  take: { n: 'Zabrané státy', v: 0.01 },
  garend: { n: 'Porušené záruky', v: 0.015 },
  ult: { n: 'Splněná ultimáta', v: 0.02, y: 1 },
  nuke: { n: 'Jaderné útoky', v: 0.06 },
  remil: { n: 'Remilitarizace pásem', v: 0.015 },   // P19
};

export const TENSION = {
  DECAY: 0.0004,        // úbytek každé složky z činů za den (≈ 15 % za rok)
  MAX_EV: 0.12,         // strop jedné složky z činů
  ARM: 0.006,           // za každou zemi ve válečné nebo totální ekonomice v míru
  ARM_MAX: 0.05,
  ARM_LAWS: ['war', 'total'],
};
