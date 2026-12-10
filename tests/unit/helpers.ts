import { World, type RunConfig } from '../../src/core/world';
import { spawnEnemy } from '../../src/core/enemies';
import { ENEMY_INDEX } from '../../src/data/enemies';

export function world(over: Partial<RunConfig> = {}): World {
  return new World({ char: 'bit', stage: 'hall', hard: false, seed: 42, shop: {}, relics: [], unlockedWeapons: [], unlockedPassives: [], relicToFind: null, ...over });
}
/** Gegner direkt neben den Spieler setzen und das Raster aufbauen */
export function enemyAt(w: World, id: string, dx = 30, dy = 0, hpMul = 50): number {
  const e = spawnEnemy(w, ENEMY_INDEX[id], w.px + dx, w.py + dy, false, hpMul);
  w.grid.build(w.px, w.py, w.eAlive, w.eX, w.eY, w.eHigh);
  return e;
}
