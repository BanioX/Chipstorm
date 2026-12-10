import type { AchievementDef, AchievementKind } from '../core/types';

/**
 * Erfolge (48). Fortschritt kommt aus dem Spielstand (Summen) oder dem besten Lauf.
 * `unlocks` schaltet Figuren, Waffen, Stages, Relikte oder Passive frei; `gold` = Belohnung.
 */
const A = (id: string, kind: AchievementKind, target: number, gold: number, unlocks?: AchievementDef['unlocks'], arg?: string): AchievementDef =>
  ({ id, kind, target, gold, unlocks, arg });

export const ACHIEVEMENTS: AchievementDef[] = [
  A('a_kills_100', 'kills', 100, 25),
  A('a_kills_1000', 'kills', 1000, 50, { type: 'weapon', id: 'strike' }),
  A('a_kills_5000', 'kills', 5000, 100),
  A('a_kills_20000', 'kills', 20000, 200, { type: 'char', id: 'nox' }),
  A('a_kills_100000', 'kills', 100000, 500),
  A('a_killsrun_500', 'killsRun', 500, 50),
  A('a_killsrun_2000', 'killsRun', 2000, 100, { type: 'char', id: 'volta' }),
  A('a_killsrun_5000', 'killsRun', 5000, 250),
  A('a_time_5', 'time', 5, 25),
  A('a_time_10', 'time', 10, 50, { type: 'weapon', id: 'rear' }),
  A('a_time_15', 'time', 15, 100, { type: 'char', id: 'bulwark' }),
  A('a_time_20', 'time', 20, 150, { type: 'relic', id: 'revive' }),
  A('a_time_30', 'time', 30, 300),
  A('a_level_10', 'level', 10, 25),
  A('a_level_20', 'level', 20, 50, { type: 'weapon', id: 'worm' }),
  A('a_level_40', 'level', 40, 100, { type: 'char', id: 'prisma' }),
  A('a_level_70', 'level', 70, 300),
  A('a_boss_1', 'bosses', 1, 100, { type: 'weapon', id: 'wave' }),
  A('a_boss_10', 'bosses', 10, 200, { type: 'char', id: 'kelvin' }),
  A('a_boss_30', 'bosses', 30, 400),
  A('a_clear_hall', 'clear', 1, 300, { type: 'stage', id: 'cooling' }, 'hall'),
  A('a_clear_cooling', 'clear', 1, 400, { type: 'stage', id: 'voltage' }, 'cooling'),
  A('a_clear_voltage', 'clear', 1, 500, { type: 'stage', id: 'neural' }, 'voltage'),
  A('a_clear_neural', 'clear', 1, 800, undefined, 'neural'),
  A('a_hard_hall', 'clearHard', 1, 600, undefined, 'hall'),
  A('a_hard_neural', 'clearHard', 1, 1500, undefined, 'neural'),
  A('a_evolve_1', 'evolve', 1, 100, { type: 'char', id: 'nanna' }),
  A('a_evolve_8', 'evolve', 8, 250),
  A('a_evolve_all', 'codex', 16, 600, undefined, 'evo'),
  A('a_fusion_1', 'fusion', 1, 200),
  A('a_fusion_all', 'codex', 4, 600, undefined, 'fusion'),
  A('a_gold_1000', 'gold', 1000, 50, { type: 'passive', id: 'rng' }),
  A('a_gold_10000', 'gold', 10000, 200),
  A('a_goldrun_500', 'goldRun', 500, 100, { type: 'char', id: 'jackpot' }),
  A('a_runs_3', 'runs', 3, 25, { type: 'weapon', id: 'slash' }),
  A('a_runs_25', 'runs', 25, 150),
  A('a_relics_1', 'relics', 1, 100),
  A('a_relics_8', 'relics', 8, 600),
  A('a_weaponmax_1', 'weaponMax', 1, 50),
  A('a_chars_4', 'chars', 4, 150),
  A('a_chars_8', 'chars', 8, 500),
  A('a_shop_10', 'shop', 10, 100),
  A('a_shop_40', 'shop', 40, 400),
  A('a_elites_10', 'elites', 10, 50),
  A('a_elites_100', 'elites', 100, 250),
  A('a_nohit_3', 'noHit', 3, 150),
  A('a_items_50', 'items', 50, 100, { type: 'relic', id: 'magnet' }),
  A('a_combo_200', 'combo', 200, 100),
  A('a_combo_5000', 'combo', 5000, 300),
  A('a_chests_10', 'chests', 10, 150),
  A('a_codex_60', 'codex', 60, 300, undefined, 'all'),
  A('a_damage_1m', 'damage', 1_000_000, 200),
];
export const ACH_BY_ID: Record<string, AchievementDef> = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));
