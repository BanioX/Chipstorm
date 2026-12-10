/**
 * Stresstest (?stress in der Adresse): hält 600 Gegner, 1000 Geschosse und 300 Kristalle gleichzeitig auf dem Feld.
 * Der Spieler ist unverwundbar. Die Debug-Anzeige (F3) zeigt Bildrate und Zahlen.
 */
import { World, SLOT_MISC } from '../core/world';
import { spawnEnemy } from '../core/enemies';
import { ENEMY_INDEX } from '../data/enemies';
import { spriteId } from '../core/sprites';
import { M } from '../core/weapons';

export const STRESS = { enemies: 600, proj: 1000, gems: 300 };
const types = ['spam', 'bug', 'drone', 'popup', 'cookie', 'spider'];
let spr = -1;

export function stressFill(w: World): void {
  w.invuln = 1; w.hp = w.stats.maxHp;
  w.pendingLevels = 0; w.pendingChest = 0;
  let guard = 0;
  while (w.eCount < STRESS.enemies && guard++ < 80) {
    const a = w.rng.range(0, Math.PI * 2), d = w.rng.range(90, 330);
    const e = spawnEnemy(w, ENEMY_INDEX[types[guard % types.length]], w.px + Math.cos(a) * d, w.py + Math.sin(a) * d, guard % 40 === 0, 400);
    if (e < 0) break;
  }
  if (spr < 0) spr = spriteId('proj_pulse');
  guard = 0;
  while (w.pCount < STRESS.proj && guard++ < 120) {
    const i = w.allocProj();
    if (i < 0) break;
    const a = w.rng.range(0, Math.PI * 2), s = w.rng.range(60, 160);
    w.pSlot[i] = SLOT_MISC; w.pMotion[i] = M.STRAIGHT; w.pX[i] = w.px; w.pY[i] = w.py; w.pVX[i] = Math.cos(a) * s; w.pVY[i] = Math.sin(a) * s;
    w.pLife[i] = w.pMax[i] = w.rng.range(1.5, 3); w.pDmg[i] = 0.01; w.pR[i] = 3; w.pPierce[i] = 9999; w.pElem[i] = 0; w.pKnock[i] = 0;
    w.pSprite[i] = spr; w.pCrit[i] = 0; w.pRot[i] = a;
  }
  guard = 0;
  while (w.gCount < STRESS.gems && guard++ < 60) {
    const a = w.rng.range(0, Math.PI * 2), d = w.rng.range(140, 600);
    w.spawnGem(w.px + Math.cos(a) * d, w.py + Math.sin(a) * d, guard % 7 === 0 ? 5 : 1);
  }
}
