import type { CharacterDef } from '../core/types';
import { C } from '../art/palette';

/**
 * Spielbare Figuren. stats = Abweichung von BASE_STATS (additiv), bonus wächst mit der Stufe im Lauf.
 * price = Gold im Shop (alternativ Freischaltung über den Erfolg `unlock`). Bit ist von Anfang an da.
 */
export const CHARACTERS: CharacterDef[] = [
  { id: 'bit', weapon: 'pulse', color: C.neon, price: 0, stats: { maxHp: 20, regen: 0.1 }, bonus: { stat: 'might', per: 0.02, every: 2, max: 0.2 } },
  { id: 'bulwark', weapon: 'heat', color: C.red, price: 800, unlock: 'a_time_15',
    stats: { maxHp: 40, armor: 1, move: -0.1 }, bonus: { stat: 'armor', per: 1, every: 10, max: 5 } },
  { id: 'prisma', weapon: 'scanner', color: C.violet, price: 1500, unlock: 'a_level_40',
    stats: { maxHp: -30, might: 0.25, area: 0.1 }, bonus: { stat: 'might', per: 0.01, every: 1, max: 0.5 } },
  { id: 'nanna', weapon: 'nanite', color: C.mint, price: 1000, unlock: 'a_evolve_1',
    stats: { duration: 0.15, regen: 0.1 }, bonus: { stat: 'duration', per: 0.02, every: 1, max: 0.4 } },
  { id: 'volta', weapon: 'chain', color: C.yellow, price: 1200, unlock: 'a_killsrun_2000',
    stats: { status: 0.25, cooldown: -0.05 }, bonus: { stat: 'status', per: 0.02, every: 1, max: 0.6 } },
  { id: 'jackpot', weapon: 'strike', color: C.crimson, price: 1500, unlock: 'a_goldrun_500',
    stats: { luck: 0.3, greed: 0.2, crit: 0.05 }, bonus: { stat: 'luck', per: 0.02, every: 1, max: 0.5 } },
  { id: 'kelvin', weapon: 'mortar', color: C.ice, price: 1200, unlock: 'a_boss_10',
    stats: { area: 0.15, move: -0.05, maxHp: 20 }, bonus: { stat: 'area', per: 0.01, every: 1, max: 0.3 } },
  { id: 'nox', weapon: 'slash', color: C.pink, price: 2000, unlock: 'a_kills_20000',
    stats: { move: 0.15, crit: 0.1, maxHp: -10 }, bonus: { stat: 'crit', per: 0.01, every: 2, max: 0.2 } },
  { id: 'ventus', weapon: 'disk', color: C.sky, price: 3000, unlock: 'a_time_25',
    stats: { move: 0.1, speed: 0.2, magnet: 0.3 }, bonus: { stat: 'speed', per: 0.02, every: 1, max: 0.4 } },
  { id: 'mina', weapon: 'mine', color: C.sand, price: 3500, unlock: 'a_elites_300',
    stats: { maxHp: 30, armor: 1, might: 0.1, move: -0.1 }, bonus: { stat: 'might', per: 0.01, every: 1, max: 0.4 } },
  { id: 'echo', weapon: 'rear', color: C.grey, price: 4000, unlock: 'a_kills_250000',
    stats: { cooldown: -0.08, duration: 0.1, maxHp: -10 }, bonus: { stat: 'cooldown', per: -0.005, every: 1, max: -0.15 } },
  { id: 'vira', weapon: 'worm', color: C.green, price: 4500, unlock: 'a_evolve_8',
    stats: { status: 0.3, luck: 0.15, regen: 0.1 }, bonus: { stat: 'status', per: 0.02, every: 1, max: 0.6 } },
];
export const CHAR_BY_ID: Record<string, CharacterDef> = Object.fromEntries(CHARACTERS.map((c) => [c.id, c]));
