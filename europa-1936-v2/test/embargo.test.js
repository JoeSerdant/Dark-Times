// P18: embarga – počáteční sankce vůči Itálii, příkazy, zastavení obchodu, trh s výzbrojí, AI dodavatelé, historické ropné embargo na Japonsko.
import { describe, it, expect } from 'vitest';
import {
  createGame, getWorld, advance, embargoes, embargoed, embargoBlock, embargo, liftEmbargo, addTrade, declareWar, relOf, DIP, validateState,
  RES_IDS, industryOf,
} from '../src/engine/index.js';
import { resSupplier } from '../src/engine/ai/logistics.js';
import { aiDiplomacy } from '../src/engine/ai/diplomacy.js';

const W = getWorld();
const I = (t) => W.ownerIdx[t];
const withPp = (s, o, pp) => { const own = s.pol.own.slice(); own[o] = { ...own[o], pp }; return { ...s, pol: { ...s.pol, own } }; };

describe('embarga (P18)', () => {
  const s0 = createGame({ player: 'GER' });
  it('sankce Společnosti národů vůči Itálii platí od začátku a 15. 7. 1936 skončí', () => {
    expect(embargoes(s0, I('ENG'), I('ITA'))).toBe(true);
    expect(embargoes(s0, I('FRA'), I('ITA'))).toBe(true);
    expect(embargoed(s0, I('ITA'), I('ENG'))).toBe(true);
    const t = advance({ ...s0, tick: 24 * 195 }, 48);
    expect(embargoed(t, I('ITA'), I('ENG'))).toBe(false);
    expect(t.log.items.filter((e) => e.k === 'embend').length).toBe(2);
  });
  it('příkazy: cena, vztahy, zrušení smluv, obchod a trh zablokované; neplatný vstup', () => {
    const GER = I('GER'), SWE = I('SWE');
    let s = withPp(s0, GER, 50);
    const res = RES_IDS.find((r) => (industryOf(s, SWE).res[r]?.ext || 0) > 0) || 'ocel';
    s = addTrade(s, SWE, GER, res, 1);
    expect(s.ind.trade.some((d) => d.from === SWE && d.to === GER)).toBe(true);
    const rel0 = relOf(s, GER, SWE);
    const t = embargo(s, GER, SWE);
    expect(embargoes(t, GER, SWE)).toBe(true);
    expect(t.pol.own[GER].pp).toBe(50 - DIP.EMB_PP);
    expect(relOf(t, GER, SWE)).toBe(rel0 - DIP.EMB_REL);
    expect(t.ind.trade.some((d) => (d.from === SWE && d.to === GER) || (d.from === GER && d.to === SWE))).toBe(false);
    expect(addTrade(t, SWE, GER, res, 1)).toBe(t);
    expect(addTrade(t, GER, SWE, res, 1)).toBe(t);
    expect(embargoBlock(t, GER, SWE)).toMatch(/už platí/);
    expect(embargo(t, GER, SWE)).toBe(t);
    expect(embargoBlock(withPp(s0, GER, 0), GER, SWE)).toMatch(/politická moc/);
    expect(embargoBlock(s0, GER, GER)).toBeTruthy();
    expect(embargoBlock(declareWar(withPp(s0, GER, 50), 'GER', 'SWE'), GER, SWE)).toMatch(/válce/);
    const u = liftEmbargo(t, GER, SWE);
    expect(embargoed(u, GER, SWE)).toBe(false);
    expect(u.log.items.at(-1).k).toBe('embend');
    expect(addTrade(u, SWE, GER, res, 1)).not.toBe(u);
    expect(liftEmbargo(u, GER, SWE)).toBe(u);
    expect(validateState(t)).toBeNull();
  });
  it('AI si nevybere dodavatele, se kterým má embargo', () => {
    const ITA = I('ITA'), bad = new Set([I('ENG'), I('FRA')]);
    for (const r of RES_IDS) { const x = resSupplier(s0, ITA, r, 0.01); if (x) expect(bad.has(x.from)).toBe(false); }
  });
  it('historické ropné embargo na Japonsko po obsazení jižní Indočíny', () => {
    const USA = I('USA'), JAP = I('JAP');
    let s = withPp(createGame({ player: null, aiLevel: 2 }), USA, 100);
    s = { ...s, tick: 24 * 2034 };
    expect(embargoes(aiDiplomacy(s, USA), USA, JAP)).toBe(false);   // Japonsko jižní Indočínu nedrží
    const cochin = W.states.findIndex((x) => x && x.n === 'Kočinčína');
    const stateOwner = s.stateOwner.slice(); stateOwner[cochin] = JAP;
    const t = aiDiplomacy({ ...s, stateOwner, ownerVer: s.ownerVer + 1 }, USA);
    expect(embargoes(t, USA, JAP)).toBe(true);
    expect(embargoes(aiDiplomacy({ ...s, stateOwner, tick: 24 * 1900 }, USA), USA, JAP)).toBe(false);   // ještě není čas
  });
});
