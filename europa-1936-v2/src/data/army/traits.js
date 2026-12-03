// Rysy velitelů. `mod` se sčítá s bonusy z dovedností (viz engine/army/leaders.js):
//  atk, def           přidává se k násobiči útoku a obrany jednotek armády
//  atkArm             navíc útok pancéřových divizí; atkInf/defInf navíc pro pěší divize; hillAtk/hillDef v pahorkatině a horách
//  planCap, planGain  strop plánování (přičte se) a rychlost jeho růstu (násobí)
//  orgRegen           rychlost obnovy organizace (násobí); supUse spotřeba zásob (násobí); speed rychlost pohybu (násobí)
//  forAtk/forDef, marAtk/marDef, desAtk/desDef, urbAtk/urbDef  útok a obrana v lesích a džungli, bažinách, poušti a městech (P17)
//  rivAtk             útok přes řeku (přičte se k postihu řeky); winter podíl zimních postihů počasí, který armáda nepocítí (P17)
// P17: `earn` = rys, který se velitel naučí v bojích: `k` je druh zkušenosti (počítá se v hodinách boje divizí jeho armády,
// polní maršál dostane 30 %), `need` kolik jí je třeba. `learn: true` = rys jen z bojů (nový velitel se s ním nenarodí).

export const TRAITS = {
  utocny:      { n: 'Útočný duch', info: '+6 % útoku', mod: { atk: 0.06 }, earn: { k: 'att', need: 3000 } },
  obrance:     { n: 'Mistr obrany', info: '+6 % obrany', mod: { def: 0.06 }, earn: { k: 'def', need: 3000 } },
  opatrny:     { n: 'Opatrný', info: '+3 % obrany, strop plánování +4 %', mod: { def: 0.03, planCap: 0.04 } },
  odvazny:     { n: 'Odvážný', info: '+8 % útoku, −4 % obrany', mod: { atk: 0.08, def: -0.04 } },
  organizator: { n: 'Organizátor', info: 'Organizace se obnovuje o 15 % rychleji', mod: { orgRegen: 0.15 } },
  logistik:    { n: 'Logistik', info: 'Spotřeba zásob −8 %, rychlost +4 %', mod: { supUse: -0.08, speed: 0.04 } },
  tankista:    { n: 'Znalec tanků', info: '+10 % útoku pancéřových divizí', mod: { atkArm: 0.1 }, earn: { k: 'arm', need: 800 } },
  horal:       { n: 'Horal', info: '+10 % útoku a obrany v pahorkatině a horách', mod: { hillAtk: 0.1, hillDef: 0.1 }, earn: { k: 'hill', need: 1000 } },
  strateg:     { n: 'Stratég', info: 'Strop plánování +8 %, plánování o 30 % rychleji', mod: { planCap: 0.08, planGain: 0.3 } },
  pesak:       { n: 'Znalec pěchoty', info: '+4 % útoku a obrany pěších divizí', mod: { atkInf: 0.04, defInf: 0.04 }, earn: { k: 'inf', need: 4000 } },
  // P17: rysy jen z bojů
  zimni:       { n: 'Zimní specialista', info: 'Zimní postihy (mráz, sníh, vánice) jen poloviční: útok, pochod, organizace i opotřebení', mod: { winter: 0.5 }, earn: { k: 'cold', need: 1000 }, learn: true },
  lesak:       { n: 'Lesní bojovník', info: '+10 % útoku a obrany v lesích a džungli', mod: { forAtk: 0.1, forDef: 0.1 }, earn: { k: 'forest', need: 1000 }, learn: true },
  bazinar:     { n: 'Znalec bažin', info: '+12 % útoku a obrany v bažinách', mod: { marAtk: 0.12, marDef: 0.12 }, earn: { k: 'marsh', need: 500 }, learn: true },
  poustni:     { n: 'Pouštní stratég', info: '+10 % útoku a obrany v poušti', mod: { desAtk: 0.1, desDef: 0.1 }, earn: { k: 'desert', need: 700 }, learn: true },
  mestsky:     { n: 'Pouliční bojovník', info: '+10 % útoku a obrany ve městech', mod: { urbAtk: 0.1, urbDef: 0.1 }, earn: { k: 'urban', need: 700 }, learn: true },
  zenista:     { n: 'Ženista', info: 'Útok přes řeku +12 % (přes velkou řeku také)', mod: { rivAtk: 0.12 }, earn: { k: 'river', need: 800 }, learn: true },
  nocni:       { n: 'Noční útočník', info: 'Postih útoku v noci jen poloviční', mod: { night: 0.5 }, earn: { k: 'night', need: 1200 }, learn: true },   // P19
};

/** Rysy, se kterými se velitel může narodit (pořadí beze změny – na něm závisí náhodné rozdělení při vytvoření světa). */
export const TRAIT_IDS = Object.keys(TRAITS).filter((t) => !TRAITS[t].learn);
/** P17: rysy, které se velitel může naučit v bojích. */
export const EARN_IDS = Object.keys(TRAITS).filter((t) => TRAITS[t].earn);
/** P17: názvy druhů bojové zkušenosti velitele. */
export const EXP_KINDS = { att: 'útok', def: 'obrana', arm: 'tanky', inf: 'pěchota', hill: 'kopce a hory', forest: 'lesy a džungle', marsh: 'bažiny',
  desert: 'poušť', urban: 'města', river: 'přechody řek', cold: 'zima', night: 'noční boje' };
