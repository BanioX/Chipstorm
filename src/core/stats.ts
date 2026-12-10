import { BASE_STATS, type CharacterDef, type Stats, type StatKey, type WeaponDef, type WeaponStats } from './types';
import { PASSIVE_BY_ID } from '../data/passives';
import { SHOP } from '../data/shop';

export interface OwnedPassive { id: string; level: number; }

/** Bonus der Figur auf ihrer aktuellen Stufe */
export function charBonus(c: CharacterDef, level: number): number {
  return Math.min(c.bonus.max, c.bonus.per * Math.floor(level / c.bonus.every));
}

/** Endwerte des Spielers: Grundwerte + Figur + Figurenbonus + Passive + Shop */
export function computeStats(c: CharacterDef, level: number, passives: OwnedPassive[], shop: Record<string, number>): Stats {
  const s: Stats = { ...BASE_STATS };
  const add = (k: StatKey, v: number) => { s[k] += v; };
  for (const k in c.stats) add(k as StatKey, c.stats[k as StatKey] ?? 0);
  add(c.bonus.stat, charBonus(c, level));
  for (const p of passives) {
    const def = PASSIVE_BY_ID[p.id];
    if (!def) continue;
    for (let i = 0; i < p.level && i < def.per.length; i++) add(def.stat, def.per[i]);
  }
  for (const sh of SHOP) {
    const lv = shop[sh.id] ?? 0;
    if (sh.stat && lv) add(sh.stat, sh.per * lv);
  }
  s.cooldown = Math.max(0.4, s.cooldown);
  s.move = Math.max(0.5, s.move);
  s.maxHp = Math.max(20, s.maxHp);
  return s;
}

/** Werte einer Waffe auf Stufe `level` (ohne Spielerwerte) */
export function weaponRaw(def: WeaponDef, level: number): WeaponStats {
  const w: WeaponStats = { ...def.base };
  for (let i = 0; i < level - 1 && i < def.levels.length; i++) {
    const l = def.levels[i];
    for (const k in l) (w as unknown as Record<string, number>)[k] += (l as Record<string, number>)[k];
  }
  return w;
}

/** Waffe mit Spielerwerten verrechnet */
export function weaponStats(def: WeaponDef, level: number, s: Stats): WeaponStats {
  const w = weaponRaw(def, level);
  return {
    dmg: w.dmg * s.might,
    cooldown: Math.max(0.08, w.cooldown * s.cooldown),
    amount: Math.max(1, Math.round(w.amount + s.amount)),
    area: w.area * s.area,
    speed: w.speed * (def.behavior === 'orbit' || def.behavior === 'beam' || def.behavior === 'eclipse' || def.behavior === 'plasmanet' || def.behavior === 'lob' ? 1 : s.speed),
    duration: w.duration >= 99 ? 99 : w.duration * s.duration,
    pierce: w.pierce,
    knock: w.knock,
    extra: w.extra,
    crit: w.crit + s.crit,
  };
}

/** Benötigte Erfahrung für die nächste Stufe */
export function xpNeed(level: number): number {
  if (level < 20) return 5 + (level - 1) * 10;
  if (level < 40) return 195 + (level - 20) * 13;
  return 455 + (level - 40) * 16;
}

/**
 * Schadensformel: Grundschaden × Krit × Verwundbarkeit − Rüstung (mindestens 1).
 * Getrennt und rein, damit Tests sie direkt prüfen können.
 */
export function damageFormula(base: number, crit: boolean, critMult: number, vuln: number, armor: number): number {
  const d = base * (crit ? critMult : 1) * vuln - armor;
  return Math.max(1, d);
}
