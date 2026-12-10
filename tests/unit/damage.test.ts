import { describe, it, expect } from 'vitest';
import { damageFormula, computeStats, weaponStats, xpNeed } from '../../src/core/stats';
import { CHAR_BY_ID } from '../../src/data/characters';
import { WEAPON_BY_ID } from '../../src/data/weapons';
import { BASE_STATS } from '../../src/core/types';

describe('Schadensformel', () => {
  it('normaler Treffer = Basis', () => expect(damageFormula(10, false, 2, 1, 0)).toBe(10));
  it('Krit verdoppelt', () => expect(damageFormula(10, true, 2, 1, 0)).toBe(20));
  it('Verwundbarkeit multipliziert, Rüstung zieht ab', () => expect(damageFormula(10, false, 2, 1.5, 3)).toBe(12));
  it('mindestens 1 Schaden', () => expect(damageFormula(2, false, 2, 1, 10)).toBe(1));
});

describe('Werte', () => {
  it('Bit ohne Shop: Grundwerte plus Figurenwerte', () => {
    const s = computeStats(CHAR_BY_ID.bit, 1, [], {});
    expect(s.maxHp).toBe(BASE_STATS.maxHp + (CHAR_BY_ID.bit.stats.maxHp ?? 0));
    expect(s.might).toBeCloseTo(1);
  });
  it('Passive und Shop wirken', () => {
    const s = computeStats(CHAR_BY_ID.bit, 1, [{ id: 'overclock', level: 2 }], { s_might: 2 });
    expect(s.might).toBeGreaterThan(1.25);
  });
  it('Abklingzeit hat eine Untergrenze', () => {
    const s = computeStats(CHAR_BY_ID.bit, 1, [{ id: 'pipeline', level: 5 }], { s_cooldown: 99 });
    expect(s.cooldown).toBeGreaterThanOrEqual(0.4);
  });
  it('Waffenschaden skaliert mit Schaden', () => {
    const s1 = computeStats(CHAR_BY_ID.bit, 1, [], {}), s2 = { ...s1, might: 2 };
    expect(weaponStats(WEAPON_BY_ID.pulse, 1, s2).dmg).toBeCloseTo(weaponStats(WEAPON_BY_ID.pulse, 1, s1).dmg * 2);
  });
  it('Erfahrungsbedarf steigt', () => { for (let l = 1; l < 80; l++) expect(xpNeed(l + 1)).toBeGreaterThan(xpNeed(l)); });
});
