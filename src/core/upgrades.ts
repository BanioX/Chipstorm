/** Level-up-Auswahl, Boss-Truhen, Evolutionen und Fusionen (rein, testbar). */
import { FX } from './fx';
import type { World } from './world';
import { WEAPON_BY_ID, BASE_WEAPONS, FUSIONS, MAX_WEAPON_LEVEL, MAX_WEAPONS } from '../data/weapons';
import { PASSIVES, MAX_PASSIVE_LEVEL, MAX_PASSIVES } from '../data/passives';

export type Option =
  | { kind: 'weapon'; id: string; level: number; isNew: boolean }
  | { kind: 'passive'; id: string; level: number; isNew: boolean }
  | { kind: 'fusion'; id: string; a: string; b: string; into: string }
  | { kind: 'evo'; weapon: string; into: string }
  | { kind: 'gold'; amount: number }
  | { kind: 'heal'; amount: number };

export const optKey = (o: Option): string =>
  o.kind === 'weapon' || o.kind === 'passive' ? `${o.kind}:${o.id}` : o.kind === 'fusion' ? `fusion:${o.id}` : o.kind === 'evo' ? `evo:${o.weapon}` : o.kind;

/** Verfügbare Fusionen: beide Waffen auf Maximalstufe */
export function availableFusions(w: World): Option[] {
  const out: Option[] = [];
  for (const f of FUSIONS) {
    const a = w.weapons.find((x) => x.def.id === f.a), b = w.weapons.find((x) => x.def.id === f.b);
    if (a && b && a.level >= MAX_WEAPON_LEVEL && b.level >= MAX_WEAPON_LEVEL) out.push({ kind: 'fusion', id: f.id, a: f.a, b: f.b, into: f.into });
  }
  return out;
}

/** Evolutionen, die eine Boss-Truhe gerade auslösen würde */
export function availableEvolutions(w: World): Option[] {
  const out: Option[] = [];
  for (const inst of w.weapons) {
    const evo = inst.def.evo;
    if (!evo || inst.level < MAX_WEAPON_LEVEL) continue;
    if (!w.passives.some((p) => p.id === evo.passive)) continue;
    out.push({ kind: 'evo', weapon: inst.def.id, into: evo.into });
  }
  return out;
}

/** Alle normalen Upgrade-Möglichkeiten mit Gewicht */
export function upgradePool(w: World, onlyOwned = false): [Option, number][] {
  const pool: [Option, number][] = [];
  for (const inst of w.weapons) {
    if (inst.def.special || inst.level >= MAX_WEAPON_LEVEL) continue;
    if (w.banished.has('weapon:' + inst.def.id)) continue;
    pool.push([{ kind: 'weapon', id: inst.def.id, level: inst.level + 1, isNew: false }, inst.def.weight * 1.3]);
  }
  for (const p of w.passives) {
    if (p.level >= MAX_PASSIVE_LEVEL || w.banished.has('passive:' + p.id)) continue;
    const def = PASSIVES.find((d) => d.id === p.id)!;
    pool.push([{ kind: 'passive', id: p.id, level: p.level + 1, isNew: false }, def.weight * 1.2]);
  }
  if (onlyOwned) return pool;
  if (w.weapons.length < MAX_WEAPONS) {
    for (const def of BASE_WEAPONS) {
      if (w.weapons.some((x) => x.def.id === def.id || isFusedFrom(x.def.id, def.id) || x.def.id === def.id + '_evo')) continue;
      if (def.unlock && !w.cfg.unlockedWeapons.includes(def.id)) continue;
      if (w.banished.has('weapon:' + def.id)) continue;
      pool.push([{ kind: 'weapon', id: def.id, level: 1, isNew: true }, def.weight]);
    }
  }
  if (w.passives.length < MAX_PASSIVES) {
    for (const def of PASSIVES) {
      if (w.passives.some((p) => p.id === def.id)) continue;
      if (def.unlock && !w.cfg.unlockedPassives.includes(def.id)) continue;
      if (w.banished.has('passive:' + def.id)) continue;
      pool.push([{ kind: 'passive', id: def.id, level: 1, isNew: true }, def.weight]);
    }
  }
  return pool;
}

function isFusedFrom(have: string, base: string): boolean {
  return FUSIONS.some((f) => f.into === have && (f.a === base || f.b === base));
}

/** Karten für ein Level-up: 3, mit Glück und Linse manchmal 4. Fusionen stehen immer vorn. */
export function rollOptions(w: World, count?: number): Option[] {
  let n = count ?? 3;
  if (count === undefined && w.hasRelic('fourth') && w.rng.next() < 0.15 * w.stats.luck) n = 4;
  const out: Option[] = [...availableFusions(w)].slice(0, n);
  const pool = upgradePool(w);
  while (out.length < n && pool.length) {
    let sum = 0;
    for (const [, wt] of pool) sum += wt;
    let r = w.rng.next() * sum, pick = 0;
    for (let i = 0; i < pool.length; i++) { r -= pool[i][1]; if (r <= 0) { pick = i; break; } }
    out.push(pool[pick][0]);
    pool.splice(pick, 1);
  }
  if (out.length === 0) out.push({ kind: 'gold', amount: 25 }, { kind: 'heal', amount: 30 });
  return out;
}

export function applyOption(w: World, o: Option): void {
  switch (o.kind) {
    case 'weapon': {
      const inst = w.weapons.find((x) => x.def.id === o.id);
      if (inst) { inst.level = Math.min(MAX_WEAPON_LEVEL, inst.level + 1); if (inst.level === MAX_WEAPON_LEVEL) w.run.maxed++; }
      else w.addWeapon(o.id);
      break;
    }
    case 'passive': {
      const p = w.passives.find((x) => x.id === o.id);
      if (p) p.level = Math.min(MAX_PASSIVE_LEVEL, p.level + 1);
      else w.passives.push({ id: o.id, level: 1 });
      break;
    }
    case 'fusion': {
      const a = w.weapons.find((x) => x.def.id === o.a), b = w.weapons.find((x) => x.def.id === o.b);
      if (!a || !b) return;
      w.removeWeapon(b);
      w.replaceWeapon(a, o.into);
      w.run.fusions.push(o.into);
      w.fx.push(FX.LEVEL, w.px, w.py, 2);
      w.sound('evolve');
      break;
    }
    case 'evo': {
      const inst = w.weapons.find((x) => x.def.id === o.weapon);
      if (!inst) return;
      w.replaceWeapon(inst, o.into);
      w.run.evolutions.push(o.into);
      w.fx.push(FX.LEVEL, w.px, w.py, 1);
      w.sound('evolve');
      break;
    }
    case 'gold': w.addGold(o.amount); break;
    case 'heal': w.heal(o.amount); break;
  }
  w.recalc();
}

/** Verbannen: Karte erscheint in diesem Lauf nicht mehr */
export function banish(w: World, o: Option): boolean {
  if (w.charges.banish <= 0 || (o.kind !== 'weapon' && o.kind !== 'passive')) return false;
  w.charges.banish--; w.banished.add(optKey(o));
  return true;
}

/** Boss-Truhe: 1, 3 oder 5 Belohnungen; Evolutionen zuerst */
export function rollChest(w: World): Option[] {
  const luck = w.stats.luck, r = w.rng.next();
  const count = r < 0.05 * luck + (w.run.bosses >= 2 ? 0.05 : 0) ? 5 : r < 0.3 * luck ? 3 : 1;
  const out: Option[] = [];
  const evos = availableEvolutions(w);
  for (const e of evos) if (out.length < count) out.push(e);
  // Für weitere Plätze: Upgrades vorhandener Dinge, Stufen nacheinander simulieren
  const levels = new Map<string, number>();
  for (const inst of w.weapons) levels.set('weapon:' + inst.def.id, inst.level);
  for (const p of w.passives) levels.set('passive:' + p.id, p.level);
  let guard = 0;
  while (out.length < count && guard++ < 40) {
    const owned: Option[] = [];
    for (const inst of w.weapons) {
      if (inst.def.special || out.some((o) => o.kind === 'evo' && o.weapon === inst.def.id)) continue;
      const lv = levels.get('weapon:' + inst.def.id)!;
      if (lv < MAX_WEAPON_LEVEL) owned.push({ kind: 'weapon', id: inst.def.id, level: lv + 1, isNew: false });
    }
    for (const p of w.passives) { const lv = levels.get('passive:' + p.id)!; if (lv < MAX_PASSIVE_LEVEL) owned.push({ kind: 'passive', id: p.id, level: lv + 1, isNew: false }); }
    if (!owned.length) break;
    const pick = w.rng.pick(owned);
    out.push(pick);
    if (pick.kind === 'weapon' || pick.kind === 'passive') levels.set(optKey(pick), pick.level);
  }
  while (out.length < count) out.push({ kind: 'gold', amount: 30 + 10 * w.run.bosses });
  return out;
}

/** Ist die Waffe eine Evolution/Fusion? */
export const weaponKind = (id: string): 'base' | 'evo' | 'fusion' => (WEAPON_BY_ID[id]?.special ?? 'base') as 'base' | 'evo' | 'fusion';
