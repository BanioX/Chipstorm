import { describe, it, expect } from 'vitest';
import { hitEnemy, COMBO } from '../../src/core/status';
import { FX } from '../../src/core/fx';
import { SLOT_MISC } from '../../src/core/world';
import { world, enemyAt } from './helpers';

const combos = (w: ReturnType<typeof world>): number[] => { const out: number[] = []; for (let i = 0; i < w.fx.n; i++) if (w.fx.type[i] === FX.COMBO) out.push(w.fx.a[i]); return out; };
const hit = (w: ReturnType<typeof world>, e: number, elem: number, dmg = 5) => hitEnemy(w, e, dmg, elem, SLOT_MISC, 0, 1, 0, 0);

describe('Elemente und Kombos', () => {
  it('Kryo stapelt Kälte und friert ein', () => {
    const w = world(); const e = enemyAt(w, 'spam');
    for (let i = 0; i < 5; i++) hit(w, e, 2);
    expect(w.sFrozenT[e]).toBeGreaterThan(0);
  });
  it('Kryo + Strom = Zerspringen mit Flächenschaden', () => {
    const w = world(); const e = enemyAt(w, 'spam'); const n = enemyAt(w, 'spam', 50, 10);
    for (let i = 0; i < 5; i++) hit(w, e, 2);
    const before = w.eHp[n];
    w.fx.clear();
    hit(w, e, 3);
    expect(combos(w)).toContain(COMBO.SHATTER);
    expect(w.eHp[n]).toBeLessThan(before);
    expect(w.sFrozenT[e]).toBe(0);
  });
  it('Virus (3 Stapel) + Hitze = Detonation', () => {
    const w = world(); const e = enemyAt(w, 'spam');
    for (let i = 0; i < 3; i++) hit(w, e, 4);
    w.fx.clear();
    hit(w, e, 1);
    expect(combos(w)).toContain(COMBO.DETONATE);
    expect(w.sVirusN[e]).toBe(0);
  });
  it('Brand + Luftstrom breitet das Feuer aus', () => {
    const w = world(); const e = enemyAt(w, 'spam'); const n = enemyAt(w, 'spam', 45, 0);
    hit(w, e, 1);
    expect(w.sBurnT[n]).toBe(0);
    hit(w, e, 7);
    expect(w.sBurnT[n]).toBeGreaterThan(0);
  });
  it('Hitze auf Eingefrorenes = Thermoschock (mehr Schaden)', () => {
    const w = world(); const a = enemyAt(w, 'spam'); const b = enemyAt(w, 'spam', 0, 60);
    w.rng.next = () => 0.99; // keine Krits
    const plain = hit(w, b, 1, 10);
    for (let i = 0; i < 5; i++) hit(w, a, 2, 0.01);
    w.fx.clear();
    const shock = hit(w, a, 1, 10);
    expect(combos(w)).toContain(COMBO.THERMO);
    expect(shock).toBeGreaterThan(plain);
  });
  it('Photon nach Null-Stapeln = Eklipse', () => {
    const w = world(); const e = enemyAt(w, 'spam');
    hit(w, e, 6); hit(w, e, 6);
    w.fx.clear();
    hit(w, e, 5);
    expect(combos(w)).toContain(COMBO.ECLIPSE);
  });
});
