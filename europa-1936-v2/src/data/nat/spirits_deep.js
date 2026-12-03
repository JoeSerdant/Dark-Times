// P21: národní duchové z vrcholů prohloubených cest (vlastní názvy, texty a čísla). Připojují se k SPIRITS.
export const DEEP_SPIRITS = {
  k_specialiste: { n: 'Armáda specialistů', info: 'Vojáci ovládají víc zbraní a útvary se po boji rychle vzpamatují.', tone: 'good', mod: {}, army: { orgRegen: 0.08, atk: 0.03 } },
  k_hluboky_prulom: { n: 'Hluboký průlom', info: 'Rychlé svazky po průlomu nezastaví a jdou dál do týlu.', tone: 'good', mod: {}, army: { speed: 0.05, atkArm: 0.05 } },
  k_obrana_do_hloubky: { n: 'Obrana do hloubky', info: 'Několik obranných pásem za sebou.', tone: 'good', mod: {}, army: { def: 0.06 } },
  k_utocna_doktrina: { n: 'Útok všech zbraní', info: 'Pěchota, dělostřelectvo, tanky i letadla útočí podle jednoho plánu.', tone: 'good', mod: {}, army: { atk: 0.05 } },
  k_horska_valka: { n: 'Mistři horské války', info: 'Vojáci znají každý průsmyk a útočí i brání se ve skalách.', tone: 'good', mod: {}, army: { hillAtk: 0.1, hillDef: 0.1 } },
  k_pevnostni_armada: { n: 'Pevnostní armáda', info: 'Opevnění, minová pole a protitanková děla na každém kroku.', tone: 'good', mod: {}, army: { def: 0.05, defInf: 0.04 } },
  k_rychle_divize: { n: 'Rychlé divize', info: 'Motorizované svazky jsou tam, kde je jich nejvíc třeba.', tone: 'good', mod: {}, army: { speed: 0.06, atk: 0.02 } },
  k_odboj: { n: 'Připravený odboj', info: 'Sklady zbraní a sítě spojek čekají na den, kdy budou potřeba.', tone: 'good', mod: { ws: 0.03 }, army: { def: 0.02 } },
  k_zimni_valka: { n: 'Zimní válečníci', info: 'Lyžaři a zimní výstroj: mráz je spojenec, ne nepřítel.', tone: 'good', mod: {}, army: { winter: 0.15, forDef: 0.05 } },
  k_valka_v_pousti: { n: 'Pouštní válečníci', info: 'Vojáci, vozy i zásobování zvládnou písek, žár i dlouhé pochody bez vody.', tone: 'good', mod: {}, army: { desAtk: 0.1, desDef: 0.1 } },
  k_ostrovni_valka: { n: 'Válka o ostrovy', info: 'Výsadky z moře a boj v džungli cvičí celé divize.', tone: 'good', mod: {}, army: { marAtk: 0.1, forAtk: 0.05 } },
  k_nocni_utok: { n: 'Noční útoky', info: 'Pěchota cvičí útoky za tmy, kdy je nepřítel nejslabší.', tone: 'good', mod: {}, army: { night: 0.1 } },
};
