import { describe, it, expect } from 'vitest';
import { world, enemyAt } from './helpers';

describe('Not-Akku (Wiederbelebung)', () => {
  it('gekaufte Wiederbelebung rettet einmal mit vollem Leben', () => {
    const w = world({ shop: { s_revive: 1 } });
    expect(w.revives).toBe(1);
    const e = enemyAt(w, 'spam', 40, 0, 1);
    w.hurt(9999);
    expect(w.dead).toBe(false);
    expect(w.over).toBe(false);
    expect(w.hp).toBe(w.stats.maxHp);
    expect(w.revives).toBe(0);
    expect(w.run.revived).toBe(1);
    expect(w.invuln).toBeGreaterThan(3);
    expect(w.freezeT).toBeGreaterThan(2);
    expect(w.eAlive[e]).toBe(0);
  });
  it('zweiter tödlicher Treffer beendet den Lauf', () => {
    const w = world({ shop: { s_revive: 1 } });
    w.hurt(9999); w.invuln = 0; w.hurt(9999);
    expect(w.dead).toBe(true);
  });
  it('Shop und Relikt zählen zusammen', () => {
    const w = world({ shop: { s_revive: 1 }, relics: ['revive'] });
    expect(w.revives).toBe(2);
  });
  it('ohne Kauf keine Rettung', () => {
    const w = world();
    w.hurt(9999);
    expect(w.dead).toBe(true);
  });
});
