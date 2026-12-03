// P20: národní duchové z nových evropských cílů a rozhodnutí (vlastní názvy, texty a čísla). Připojují se k SPIRITS.
export const EURO_SPIRITS = {
  // z národních cílů
  e_sos: { n: 'Stráž obrany státu', info: 'Dobrovolníci z pohraničí drží hlídky po boku četníků a financů.', tone: 'good', mod: { ws: 0.02 }, army: { def: 0.04 } },
  e_slovensky_snem: { n: 'Slovenský sněm', info: 'Slováci spravují své věci sami; ústředí ale přichází o část branců a peněz.', tone: 'mixed', mod: { stab: 0.04, man: -0.02 } },
  e_legie: { n: 'Odkaz legií', info: 'Velitelé z legií drží armádu pohromadě a vojáci se po ztrátách rychle vzpamatují.', tone: 'good', mod: { ws: 0.03 }, army: { orgRegen: 0.1 } },
  e_horska_pevnost: { n: 'Hory jako pevnost', info: 'Armáda brání horské hřebeny a lesy, kde je útočník nejslabší.', tone: 'good', mod: {}, army: { hillDef: 0.15, forDef: 0.1 } },
  e_pohybliva_obrana: { n: 'Pohyblivá obrana', info: 'Motorizované zálohy přijedou k průlomu dřív, než se nepřítel rozvine.', tone: 'good', mod: {}, army: { speed: 0.05, atkArm: 0.05 } },
  // z rozhodnutí (dočasní)
  e_splatky_uveru: { n: 'Splátky úvěru', info: 'Stát splácí zahraniční úvěr a na zboží pro obyvatele zbývá méně.', tone: 'bad', mod: { cons: 0.03 } },
  e_stipendia: { n: 'Vědecká stipendia', info: 'Mladí vědci studují v cizině a vracejí se s novými poznatky.', tone: 'good', mod: { research: 0.05 } },
  e_zbrojni_smeny: { n: 'Zbrojní směny', info: 'Zbrojovky jedou na tři směny; na civilní zboží zbývá méně.', tone: 'mixed', mod: { prod: 0.03, cons: 0.02 } },
  e_udernici: { n: 'Úderníci', info: 'Soutěže o překročení norem zvedají výrobu, dělníci jsou ale vyčerpaní.', tone: 'mixed', mod: { prod: 0.04, stab: -0.02 } },
  e_obili: { n: 'Bitva o obilí', info: 'Vlastní úroda místo dovozu.', tone: 'good', mod: { imp: -0.05 } },
  e_stinove_tovarny: { n: 'Stínové továrny', info: 'Automobilky stavějí vedle svých závodů haly, které za války převezmou zbrojní výrobu.', tone: 'good', mod: { build: 0.04 } },
};
