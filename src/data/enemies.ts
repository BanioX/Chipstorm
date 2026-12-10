import type { EnemyDef } from '../core/types';
import { C } from '../art/palette';

/**
 * Gegner-Tabelle. Neue Gegnerart: Eintrag hier, Texte (e.<id>.name/desc) in i18n, Sprites enemy_<id>_0..3 in
 * src/art/enemies.ts. `ai` wählt das Verhalten (src/core/enemies.ts), `p` trägt dessen Parameter.
 * Werte gelten für Minute 0; die Wellen-Tabelle skaliert Leben mit der Zeit.
 */
export const ENEMIES: EnemyDef[] = [
  { id: 'spam', ai: 'chase', hp: 7, speed: 42, dmg: 5, radius: 6, size: 16, xp: 1, mass: 0.1, shard: C.white },
  { id: 'bug', ai: 'chase', hp: 5, speed: 66, dmg: 4, radius: 5, size: 16, xp: 1, mass: 0.05, shard: C.red },
  { id: 'drone', ai: 'chase', hp: 9, speed: 58, dmg: 5, radius: 6, size: 16, xp: 1, mass: 0.1, shard: C.steelL },
  { id: 'crumb', ai: 'chase', hp: 4, speed: 70, dmg: 3, radius: 4, size: 12, xp: 1, mass: 0, shard: C.sand },
  { id: 'spider', ai: 'chase', hp: 14, speed: 72, dmg: 7, radius: 7, size: 20, xp: 2, mass: 0.15, shard: C.lime },
  { id: 'cable', ai: 'tank', hp: 70, speed: 26, dmg: 12, radius: 13, size: 32, xp: 6, mass: 0.85, shard: C.orange },
  { id: 'loader', ai: 'tank', hp: 160, speed: 24, dmg: 18, radius: 14, size: 32, xp: 12, mass: 0.95, shard: C.yellow },
  { id: 'captcha', ai: 'tank', hp: 60, speed: 32, dmg: 10, radius: 10, size: 24, xp: 5, mass: 0.7, armor: 3, shard: C.sky },
  { id: 'cookie', ai: 'split', hp: 30, speed: 38, dmg: 8, radius: 10, size: 24, xp: 3, mass: 0.4, p: { child: 'crumb', n: 3 }, shard: C.sand },
  { id: 'trojan', ai: 'split', hp: 55, speed: 30, dmg: 10, radius: 10, size: 24, xp: 6, mass: 0.6, p: { child: 'bug', n: 5 }, shard: C.ochre },
  { id: 'battery', ai: 'explode', hp: 16, speed: 46, dmg: 6, radius: 7, size: 20, xp: 2, mass: 0.3, p: { fuse: 0.8, range: 26, blast: 48, blastDmg: 16 }, shard: C.yellow },
  { id: 'printer', ai: 'ranged', hp: 22, speed: 36, dmg: 6, radius: 9, size: 24, xp: 3, mass: 0.5, p: { range: 150, every: 2.4, shot: 'eproj_paper', shotSpeed: 120, shotDmg: 8 }, shard: C.white },
  { id: 'toaster', ai: 'ranged', hp: 26, speed: 34, dmg: 7, radius: 8, size: 20, xp: 3, mass: 0.5, p: { range: 170, every: 2.8, shot: 'eproj_toast', shotSpeed: 105, shotDmg: 10, burn: 1 }, shard: C.orange },
  { id: 'fridge', ai: 'ranged', hp: 40, speed: 30, dmg: 9, radius: 10, size: 24, xp: 4, mass: 0.7, p: { range: 160, every: 2.2, shot: 'eproj_ice', shotSpeed: 130, shotDmg: 7, slow: 1, n: 3 }, shard: C.ice },
  { id: 'deepfake', ai: 'mirror', hp: 45, speed: 44, dmg: 9, radius: 9, size: 24, xp: 5, mass: 0.4, p: { range: 140, every: 2.0, shot: 'eproj_orb', shotSpeed: 140, shotDmg: 9, n: 3 }, shard: C.pink },
  { id: 'popup', ai: 'teleport', hp: 18, speed: 40, dmg: 7, radius: 8, size: 20, xp: 2, mass: 0.3, p: { every: 3.2, near: 70 }, shard: C.sky },
  { id: 'ghost', ai: 'phase', hp: 24, speed: 50, dmg: 8, radius: 8, size: 20, xp: 3, mass: 0.2, p: { on: 2.2, off: 1.1 }, shard: C.violet },
  { id: 'patch', ai: 'heal', hp: 30, speed: 40, dmg: 5, radius: 8, size: 20, xp: 4, mass: 0.4, p: { range: 90, every: 2.5, amount: 0.15, keep: 110 }, shard: C.mint },
  { id: 'proxy', ai: 'shield', hp: 50, speed: 36, dmg: 9, radius: 10, size: 24, xp: 5, mass: 0.7, p: { front: 0.25, aura: 60 }, shard: C.ice },
  { id: 'dog', ai: 'charge', hp: 36, speed: 50, dmg: 12, radius: 9, size: 24, xp: 4, mass: 0.5, p: { range: 150, wind: 0.6, dash: 3.6, time: 0.5 }, shard: C.red },
  { id: 'vacuum', ai: 'orbit', hp: 22, speed: 70, dmg: 7, radius: 8, size: 20, xp: 2, mass: 0.3, p: { shrink: 12 }, shard: C.steel },
  { id: 'banner', ai: 'summon', hp: 46, speed: 30, dmg: 6, radius: 10, size: 24, xp: 6, mass: 0.6, p: { keep: 170, every: 5, child: 'popup', n: 2 }, shard: C.pink },
  { id: 'miner', ai: 'thief', hp: 34, speed: 56, dmg: 6, radius: 8, size: 20, xp: 3, mass: 0.4, p: { sniff: 260 }, shard: C.yellow },
];
export const ENEMY_BY_ID: Record<string, EnemyDef> = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));
export const ENEMY_INDEX: Record<string, number> = Object.fromEntries(ENEMIES.map((e, i) => [e.id, i]));

/** Elite-Variante: Faktoren und garantierter Drop */
export const ELITE = { hp: 9, dmg: 1.5, scale: 1.5, speed: 1.05, xp: 8 };
