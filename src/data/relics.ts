import type { ItemDef, RelicDef } from '../core/types';

/**
 * Relikte liegen versteckt in den Stages (ein Relikt pro Lauf, das erste noch nicht gefundene der Stage).
 * Gefunden schalten sie dauerhaft eine Mechanik frei. `unlock`: erst nach diesem Erfolg auffindbar.
 */
export const RELICS: RelicDef[] = [
  { id: 'dice', effect: 'reroll', stage: 'hall' },
  { id: 'bin', effect: 'banish', stage: 'hall' },
  { id: 'lens', effect: 'fourth', stage: 'cooling' },
  { id: 'timecap', effect: 'timestop', stage: 'cooling' },
  { id: 'revive', effect: 'revive', stage: 'voltage', unlock: 'a_time_20' },
  { id: 'goldchip', effect: 'coins', stage: 'voltage' },
  { id: 'codex', effect: 'hints', stage: 'neural' },
  { id: 'magnet', effect: 'pulse', stage: 'neural', unlock: 'a_items_50' },
];
export const RELIC_BY_ID: Record<string, RelicDef> = Object.fromEntries(RELICS.map((r) => [r.id, r]));
/** Abstand der Relikte vom Start (px) */
export const RELIC_DISTANCE: [number, number] = [1500, 2300];

/** Boden-Items: Chance je besiegtem Gegner (vor Glück). `requires` = Relikt-Effekt nötig */
export const ITEMS: ItemDef[] = [
  { id: 'heal', sprite: 'item_heal', chance: 0.0035 },
  { id: 'magnet', sprite: 'item_magnet', chance: 0.0011 },
  { id: 'bomb', sprite: 'item_bomb', chance: 0.0008 },
  { id: 'freeze', sprite: 'item_freeze', chance: 0.0006, requires: 'timestop' },
  { id: 'gold', sprite: 'item_gold', chance: 0.002 },
  { id: 'coin', sprite: 'coin', chance: 0.02, requires: 'coins' },
  { id: 'chest', sprite: 'chest_0', chance: 0 },
];
export const ITEM_VALUES = { heal: 30, gold: 25, coin: 2, freeze: 5, bombDmg: 400 };
