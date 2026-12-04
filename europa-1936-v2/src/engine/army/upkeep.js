// Hodinová údržba divizí: časovače ústupu a výdrže, obnova organizace, ztráty bez zásobování.
import { weatherAt } from '../weather.js';
import { WX } from '../../data/world/weather.js';
import { C } from './constants.js';
import { TERRAIN_RULES } from '../../data/army/terrain.js';
import { getWorld } from '../world.js';
import { editDiv, removeDiv, addCas } from './ctx.js';
import { statsOf, lackOf, modsOf } from './unit.js';

export function upkeepStep(ctx) {
  const w = getWorld();
  const mil = ctx.mil;
  for (let id = 1; id < ctx.divs.length; id++) {
    const d = ctx.divs[id];
    if (!d) continue;
    const st = statsOf(mil, d);
    const lack = lackOf(d);
    const fighting = d.b !== 0;
    const moving = d.path.length > 0 && d.prog > 0 && !fighting;
    const cap = st.org * (1 - (1 - C.SUP_ORG_CAP) * lack);
    let org = d.org;
    if (!fighting && !moving && org < cap) {   // F2: obnova se počítá jen pod stropem (dřív se činitel počítal zbytečně i u plné organizace)
      const share = st.org ? org / st.org : 1;
      let f = share >= C.ORG_REGEN_SLOW_AT ? C.ORG_REGEN_SLOW : share <= C.ORG_REGEN_FAST_AT ? C.ORG_REGEN_FAST : 1;
      const m = modsOf(ctx, d), wx = weatherAt(ctx.tick, d.p);
      f *= 1 + m.orgRegen;
      if (d.enc) f *= 1 - C.ENC_ORG;   // P24: v kotli se organizace obnovuje pomaleji
      f *= 1 - C.ORG_INFRA * (1 - ctx.infra[d.p] / 5);
      f *= 1 - (wx.org - (m.winter || 0) * wx.worg);   // M43; P17: zimní specialista
      org = Math.min(cap, org + st.org * C.ORG_REGEN * f);
    }
    if (org > cap) org = Math.max(cap, org - st.org * 0.02);
    const wx = weatherAt(ctx.tick, d.p);
    const win = (lack > 0 || moving) && wx.wattr > 0 ? modsOf(ctx, d).winter || 0 : 0;   // P17: zimní specialista
    let attr = lack > 0 ? C.SUP_ATTRITION * st.hp * lack * (1 + C.SUP_ATTR_TERRAIN * TERRAIN_RULES[w.terrain[d.p]].attr) * (1 + wx.attr - win * wx.wattr) : 0;   // P16: mráz, vedro, vánice a písečné bouře
    if (moving && (wx.w === 'blizzard' || wx.w === 'sand')) attr += WX.ATTR_HP * st.hp * (wx.w === 'blizzard' ? 1 - win : 1);   // P16: pochod ve vánici nebo písečné bouři bere sílu i se zásobami
    if (attr > 0 && st.rel) attr *= 1 - Math.min(0.5, st.rel);   // P19: údržbová rota (spolehlivost) tlumí opotřebení
    if (attr > 0) attr = Math.min(attr, Math.max(0, d.hp - st.hp * C.SUP_ATTR_FLOOR));   // M93: hlad divizi oslabí, ale nezničí (jako v HOI4)
    const needsEdit = org !== d.org || d.rt > 0 || d.hold > 0 || attr > 0;
    if (!needsEdit) continue;
    if (attr > 0 && d.hp - attr <= st.hp * C.DEATH_HP) {
      addCas(ctx, d.o, st.men * C.EQUIP_LOSS);
      removeDiv(ctx, id);
      continue;
    }
    const e = editDiv(ctx, id);
    e.org = org;
    if (e.rt > 0) e.rt--;
    if (e.hold > 0) e.hold--;
    if (attr > 0) e.hp -= attr;
  }
}
