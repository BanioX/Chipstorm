import type { PassiveDef } from '../core/types';

/**
 * Passive Upgrades (je 5 Stufen). `per` = Zuwachs je Stufe auf den Wert in core/types BASE_STATS.
 * Multiplikative Werte (might, area …) sind Faktoren um 1, cooldown wird kleiner.
 */
export const PASSIVES: PassiveDef[] = [
  { id: 'overclock', stat: 'might', per: [0.1, 0.1, 0.1, 0.1, 0.1], weight: 10 },
  { id: 'broadband', stat: 'area', per: [0.1, 0.1, 0.1, 0.1, 0.1], weight: 9 },
  { id: 'fiber', stat: 'speed', per: [0.12, 0.12, 0.12, 0.12, 0.12], weight: 7 },
  { id: 'cache', stat: 'duration', per: [0.12, 0.12, 0.12, 0.12, 0.12], weight: 7 },
  { id: 'threads', stat: 'amount', per: [1, 0, 1, 0, 1], weight: 5 },
  { id: 'pipeline', stat: 'cooldown', per: [-0.06, -0.06, -0.06, -0.06, -0.06], weight: 8 },
  { id: 'fan', stat: 'move', per: [0.08, 0.08, 0.08, 0.08, 0.08], weight: 8 },
  { id: 'psu', stat: 'maxHp', per: [20, 20, 20, 20, 20], weight: 8 },
  { id: 'repair', stat: 'regen', per: [0.25, 0.25, 0.25, 0.25, 0.25], weight: 7 },
  { id: 'firewall', stat: 'armor', per: [1, 1, 1, 1, 1], weight: 7 },
  { id: 'signal', stat: 'magnet', per: [0.3, 0.3, 0.3, 0.3, 0.3], weight: 7 },
  { id: 'rng', stat: 'luck', per: [0.12, 0.12, 0.12, 0.12, 0.12], weight: 6, unlock: 'a_gold_1000' },
];
export const MAX_PASSIVE_LEVEL = 5;
export const MAX_PASSIVES = 6;
export const PASSIVE_BY_ID: Record<string, PassiveDef> = Object.fromEntries(PASSIVES.map((p) => [p.id, p]));
