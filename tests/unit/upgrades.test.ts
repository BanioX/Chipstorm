import { describe, it, expect } from 'vitest';
import { rollOptions, applyOption, availableEvolutions, availableFusions, rollChest, banish, optKey } from '../../src/core/upgrades';
import { MAX_WEAPON_LEVEL, MAX_WEAPONS } from '../../src/data/weapons';
import { world } from './helpers';

describe('Level-up-Auswahl', () => {
  it('liefert 3 verschiedene Karten', () => {
    const w = world();
    for (let i = 0; i < 50; i++) {
      const o = rollOptions(w);
      expect(o.length).toBe(3);
      expect(new Set(o.map(optKey)).size).toBe(3);
    }
  });
  it('gesperrte Waffen erscheinen nicht', () => {
    const w = world();
    for (let i = 0; i < 200; i++) for (const o of rollOptions(w)) if (o.kind === 'weapon') expect(['strike', 'rear', 'worm', 'wave', 'slash', 'mortar']).not.toContain(o.id);
  });
  it('höchstens 6 Waffen', () => {
    const w = world({ unlockedWeapons: ['strike', 'rear', 'worm', 'wave', 'slash', 'mortar'] });
    for (let i = 0; i < 400; i++) { const o = rollOptions(w); applyOption(w, o[0]); }
    expect(w.weapons.length).toBeLessThanOrEqual(MAX_WEAPONS);
    for (const x of w.weapons) expect(x.level).toBeLessThanOrEqual(MAX_WEAPON_LEVEL);
  });
  it('alles ausgebaut → Gold oder Heilung', () => {
    const w = world();
    for (let i = 0; i < 2000; i++) { const o = rollOptions(w); if (o[0].kind === 'gold') break; applyOption(w, o[0]); }
    expect(rollOptions(w).map((o) => o.kind).sort()).toEqual(['gold', 'heal']);
  });
  it('verbannte Karten kommen nicht wieder', () => {
    const w = world(); w.charges.banish = 1;
    const o = rollOptions(w).find((x) => x.kind === 'weapon' || x.kind === 'passive')!;
    expect(banish(w, o)).toBe(true);
    for (let i = 0; i < 200; i++) expect(rollOptions(w).map(optKey)).not.toContain(optKey(o));
    expect(banish(w, o)).toBe(false); // keine Ladung mehr
  });
});

describe('Evolution und Fusion', () => {
  it('Evolution braucht Stufe 8 und das Passiv', () => {
    const w = world();
    w.weapons[0].level = MAX_WEAPON_LEVEL;
    expect(availableEvolutions(w)).toEqual([]);
    w.passives.push({ id: 'overclock', level: 1 });
    const evo = availableEvolutions(w);
    expect(evo).toEqual([{ kind: 'evo', weapon: 'pulse', into: 'pulse_evo' }]);
    expect(rollChest(w)[0]).toEqual(evo[0]);
    applyOption(w, evo[0]);
    expect(w.weapons[0].def.id).toBe('pulse_evo');
    expect(w.run.evolutions).toContain('pulse_evo');
  });
  it('Fusion braucht zwei Waffen auf Stufe 8 und ersetzt beide', () => {
    const w = world();
    w.addWeapon('orbit'); w.addWeapon('chain');
    const orbit = w.weapons.find((x) => x.def.id === 'orbit')!, chain = w.weapons.find((x) => x.def.id === 'chain')!;
    orbit.level = MAX_WEAPON_LEVEL;
    expect(availableFusions(w)).toEqual([]);
    chain.level = MAX_WEAPON_LEVEL;
    const f = availableFusions(w);
    expect(f.length).toBe(1);
    expect(rollOptions(w)[0]).toEqual(f[0]); // Fusionen stehen vorn
    applyOption(w, f[0]);
    expect(w.weapons.map((x) => x.def.id).sort()).toEqual(['plasmanet', 'pulse']);
    expect(w.run.fusions).toEqual(['plasmanet']);
  });
});
