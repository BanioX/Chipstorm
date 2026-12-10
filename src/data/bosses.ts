import type { BossDef } from '../core/types';
import { C } from '../art/palette';

/**
 * Bosse: Phasen nach Lebensanteil (below = ab diesem Anteil aktiv), `every` Sekunden zwischen Angriffen,
 * Angriffe laufen der Reihe nach. Alle Angriffe werden `telegraph` Sekunden vorher angezeigt.
 * Bosse mit final=true beenden den Lauf als Sieg.
 */
export const BOSSES: BossDef[] = [
  // ----- Serverhalle -----
  { id: 'rack', hp: 2600, speed: 36, dmg: 18, radius: 24, w: 64, h: 64, telegraph: 0.9, shard: C.sky, phases: [
    { below: 1, every: 2.6, speed: 1, attacks: [{ t: 'ring', n: 14, speed: 95, dmg: 12 }, { t: 'charge', speed: 200, time: 0.9, dmg: 22 }, { t: 'summon', enemy: 'drone', n: 6 }] },
    { below: 0.5, every: 2.0, speed: 1.2, attacks: [{ t: 'ring', n: 20, speed: 105, dmg: 12 }, { t: 'slam', n: 3, radius: 50, dmg: 24, delay: 0.9 }, { t: 'charge', speed: 230, time: 0.9, dmg: 22 }] },
  ] },
  { id: 'hydra', hp: 9000, speed: 40, dmg: 22, radius: 26, w: 80, h: 64, telegraph: 0.85, shard: C.orange, phases: [
    { below: 1, every: 2.3, speed: 1, attacks: [{ t: 'aimed', n: 3, spread: 0.35, speed: 150, dmg: 14, volleys: 3 }, { t: 'beam', n: 1, len: 260, width: 14, dmg: 30, time: 0.7, sweep: 0 }, { t: 'summon', enemy: 'battery', n: 5 }] },
    { below: 0.6, every: 1.9, speed: 1.15, attacks: [{ t: 'beam', n: 3, len: 280, width: 14, dmg: 30, time: 0.8, sweep: 0.6 }, { t: 'aimed', n: 5, spread: 0.5, speed: 160, dmg: 14, volleys: 3 }, { t: 'ring', n: 24, speed: 110, dmg: 14 }] },
  ] },
  { id: 'root', hp: 26000, speed: 42, dmg: 26, radius: 30, w: 80, h: 80, telegraph: 0.8, final: true, shard: C.mint, phases: [
    { below: 1, every: 2.1, speed: 1, attacks: [{ t: 'spiral', arms: 4, rate: 9, time: 2.2, speed: 115, dmg: 14, turn: 1.6 }, { t: 'teleport' }, { t: 'slam', n: 5, radius: 55, dmg: 28, delay: 1.0 }, { t: 'summon', enemy: 'popup', n: 8 }] },
    { below: 0.66, every: 1.8, speed: 1.15, attacks: [{ t: 'beam', n: 4, len: 300, width: 16, dmg: 32, time: 1.0, sweep: 0.9 }, { t: 'spiral', arms: 5, rate: 11, time: 2.4, speed: 120, dmg: 14, turn: -1.8 }, { t: 'mines', n: 10, radius: 40, dmg: 26, delay: 1.2, spread: 170 }] },
    { below: 0.33, every: 1.5, speed: 1.3, attacks: [{ t: 'nova', speed: 140, dmg: 22, gap: 0.6 }, { t: 'teleport' }, { t: 'ring', n: 32, speed: 125, dmg: 16 }, { t: 'beam', n: 6, len: 300, width: 16, dmg: 32, time: 1.0, sweep: 1.2 }] },
  ] },
  // ----- Kühlkreislauf -----
  { id: 'compressor', hp: 3400, speed: 34, dmg: 20, radius: 24, w: 64, h: 64, telegraph: 0.9, shard: C.ice, phases: [
    { below: 1, every: 2.5, speed: 1, attacks: [{ t: 'ring', n: 16, speed: 90, dmg: 13 }, { t: 'mines', n: 6, radius: 44, dmg: 24, delay: 1.1, spread: 130 }, { t: 'summon', enemy: 'fridge', n: 3 }] },
    { below: 0.5, every: 2.0, speed: 1.2, attacks: [{ t: 'spiral', arms: 3, rate: 8, time: 2, speed: 100, dmg: 13, turn: 2 }, { t: 'mines', n: 9, radius: 44, dmg: 24, delay: 1.0, spread: 150 }] },
  ] },
  { id: 'leviathan', hp: 11000, speed: 48, dmg: 24, radius: 28, w: 96, h: 64, telegraph: 0.85, shard: C.sky, phases: [
    { below: 1, every: 2.2, speed: 1, attacks: [{ t: 'charge', speed: 260, time: 1.1, dmg: 26 }, { t: 'aimed', n: 5, spread: 0.6, speed: 150, dmg: 15, volleys: 2 }, { t: 'summon', enemy: 'vacuum', n: 8 }] },
    { below: 0.5, every: 1.8, speed: 1.2, attacks: [{ t: 'charge', speed: 300, time: 1.1, dmg: 26 }, { t: 'nova', speed: 130, dmg: 20, gap: 0.7 }, { t: 'ring', n: 26, speed: 115, dmg: 15 }] },
  ] },
  { id: 'zero', hp: 30000, speed: 38, dmg: 28, radius: 30, w: 80, h: 80, telegraph: 0.8, final: true, shard: C.ice, phases: [
    { below: 1, every: 2.0, speed: 1, attacks: [{ t: 'spiral', arms: 6, rate: 8, time: 2.4, speed: 105, dmg: 15, turn: 1.2 }, { t: 'slam', n: 6, radius: 58, dmg: 30, delay: 1.0 }, { t: 'summon', enemy: 'fridge', n: 4 }] },
    { below: 0.66, every: 1.7, speed: 1.15, attacks: [{ t: 'beam', n: 6, len: 300, width: 16, dmg: 32, time: 1.1, sweep: 1.0 }, { t: 'mines', n: 12, radius: 44, dmg: 28, delay: 1.1, spread: 190 }, { t: 'ring', n: 30, speed: 120, dmg: 16 }] },
    { below: 0.33, every: 1.4, speed: 1.3, attacks: [{ t: 'nova', speed: 150, dmg: 24, gap: 0.55 }, { t: 'spiral', arms: 7, rate: 12, time: 2.6, speed: 125, dmg: 16, turn: -1.5 }, { t: 'teleport' }, { t: 'slam', n: 8, radius: 58, dmg: 30, delay: 0.9 }] },
  ] },
  // ----- Hochspannungskern -----
  { id: 'transformer', hp: 4200, speed: 32, dmg: 22, radius: 26, w: 80, h: 80, telegraph: 0.9, shard: C.yellow, phases: [
    { below: 1, every: 2.4, speed: 1, attacks: [{ t: 'beam', n: 2, len: 260, width: 14, dmg: 28, time: 0.8, sweep: 0.5 }, { t: 'ring', n: 18, speed: 100, dmg: 14 }, { t: 'summon', enemy: 'battery', n: 6 }] },
    { below: 0.5, every: 1.9, speed: 1.2, attacks: [{ t: 'beam', n: 4, len: 280, width: 14, dmg: 28, time: 0.9, sweep: 0.8 }, { t: 'slam', n: 4, radius: 56, dmg: 28, delay: 0.9 }] },
  ] },
  { id: 'arc', hp: 13000, speed: 56, dmg: 24, radius: 24, w: 64, h: 64, telegraph: 0.8, shard: C.sky, phases: [
    { below: 1, every: 2.0, speed: 1, attacks: [{ t: 'teleport' }, { t: 'aimed', n: 3, spread: 0.25, speed: 190, dmg: 16, volleys: 4 }, { t: 'charge', speed: 280, time: 0.8, dmg: 26 }] },
    { below: 0.5, every: 1.6, speed: 1.25, attacks: [{ t: 'spiral', arms: 2, rate: 16, time: 2.2, speed: 140, dmg: 15, turn: 3 }, { t: 'teleport' }, { t: 'nova', speed: 150, dmg: 22, gap: 0.6 }] },
  ] },
  { id: 'moloch', hp: 36000, speed: 34, dmg: 30, radius: 36, w: 96, h: 96, telegraph: 0.8, final: true, shard: C.orange, phases: [
    { below: 1, every: 1.9, speed: 1, attacks: [{ t: 'ring', n: 28, speed: 110, dmg: 16 }, { t: 'mines', n: 12, radius: 46, dmg: 30, delay: 1.1, spread: 180 }, { t: 'summon', enemy: 'toaster', n: 5 }] },
    { below: 0.66, every: 1.6, speed: 1.15, attacks: [{ t: 'beam', n: 5, len: 320, width: 18, dmg: 34, time: 1.1, sweep: 1.1 }, { t: 'spiral', arms: 6, rate: 10, time: 2.6, speed: 120, dmg: 16, turn: 1.4 }, { t: 'charge', speed: 260, time: 1.0, dmg: 30 }] },
    { below: 0.33, every: 1.3, speed: 1.3, attacks: [{ t: 'nova', speed: 160, dmg: 26, gap: 0.5 }, { t: 'slam', n: 9, radius: 60, dmg: 32, delay: 0.9 }, { t: 'ring', n: 36, speed: 130, dmg: 18 }, { t: 'summon', enemy: 'battery', n: 8 }] },
  ] },
  // ----- Neuronaler Kern -----
  { id: 'hallu', hp: 5200, speed: 44, dmg: 24, radius: 28, w: 80, h: 80, telegraph: 0.85, shard: C.pink, phases: [
    { below: 1, every: 2.2, speed: 1, attacks: [{ t: 'teleport' }, { t: 'ring', n: 20, speed: 110, dmg: 15 }, { t: 'summon', enemy: 'deepfake', n: 3 }] },
    { below: 0.5, every: 1.8, speed: 1.2, attacks: [{ t: 'spiral', arms: 4, rate: 12, time: 2.2, speed: 120, dmg: 15, turn: -2.2 }, { t: 'teleport' }, { t: 'mines', n: 10, radius: 44, dmg: 28, delay: 1.0, spread: 170 }] },
  ] },
  { id: 'gradient', hp: 16000, speed: 52, dmg: 28, radius: 30, w: 96, h: 64, telegraph: 0.8, shard: C.violet, phases: [
    { below: 1, every: 2.0, speed: 1, attacks: [{ t: 'charge', speed: 300, time: 1.1, dmg: 30 }, { t: 'beam', n: 3, len: 300, width: 16, dmg: 32, time: 0.9, sweep: 0.8 }, { t: 'summon', enemy: 'ghost', n: 8 }] },
    { below: 0.5, every: 1.6, speed: 1.25, attacks: [{ t: 'nova', speed: 150, dmg: 24, gap: 0.55 }, { t: 'charge', speed: 320, time: 1.1, dmg: 30 }, { t: 'aimed', n: 7, spread: 0.8, speed: 170, dmg: 16, volleys: 3 }] },
  ] },
  { id: 'omni', hp: 44000, speed: 36, dmg: 32, radius: 38, w: 96, h: 96, telegraph: 0.75, final: true, shard: C.neon, phases: [
    { below: 1, every: 1.8, speed: 1, attacks: [{ t: 'spiral', arms: 6, rate: 12, time: 2.4, speed: 125, dmg: 17, turn: 1.6 }, { t: 'beam', n: 4, len: 340, width: 18, dmg: 36, time: 1.1, sweep: 1.0 }, { t: 'summon', enemy: 'deepfake', n: 4 }] },
    { below: 0.66, every: 1.5, speed: 1.15, attacks: [{ t: 'teleport' }, { t: 'nova', speed: 160, dmg: 26, gap: 0.5 }, { t: 'mines', n: 14, radius: 48, dmg: 32, delay: 1.0, spread: 200 }, { t: 'ring', n: 36, speed: 130, dmg: 18 }] },
    { below: 0.33, every: 1.2, speed: 1.3, attacks: [{ t: 'spiral', arms: 8, rate: 14, time: 2.6, speed: 135, dmg: 18, turn: -1.9 }, { t: 'beam', n: 8, len: 360, width: 18, dmg: 36, time: 1.2, sweep: 1.4 }, { t: 'slam', n: 10, radius: 62, dmg: 34, delay: 0.85 }, { t: 'summon', enemy: 'ghost', n: 10 }] },
  ] },
];
export const BOSS_BY_ID: Record<string, BossDef> = Object.fromEntries(BOSSES.map((b) => [b.id, b]));
export const BOSS_INDEX: Record<string, number> = Object.fromEntries(BOSSES.map((b, i) => [b.id, i]));
