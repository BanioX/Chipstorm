/**
 * Lift nach jedem Boss (Werte in data/lift.ts). Kein Phaser, kein DOM: die Szene öffnet bei `w.pendingLift`
 * das Planungsfenster und ruft danach `descend()`.
 */
import { LIFT, BOONS, BOON_BY_ID } from '../data/lift';
import { FX } from './fx';
import { fabPick } from './fab';
import { TYPE_BOSS, TYPE_PILLAR, type World } from './world';

export interface LiftState { x: number; y: number; t: number; prog: number; }

/** Boss besiegt: der Lift fährt an diese Stelle */
export function callLift(w: World, x: number, y: number): void {
  const a = Math.atan2(y - w.py, x - w.px);
  w.lift = { x: x - Math.cos(a) * LIFT.offset, y: y - Math.sin(a) * LIFT.offset, t: -LIFT.arrive, prog: 0 };
}

export function updateLift(w: World, dt: number): void {
  const L = w.lift;
  if (!L) return;
  L.t += dt;
  if (L.t < 0) return;
  if (L.t > LIFT.wait) { w.lift = null; w.fx.push(FX.LIFT, L.x, L.y, -1); return; }
  const dx = w.px - L.x, dy = w.py - L.y;
  if (dx * dx + dy * dy < LIFT.radius * LIFT.radius) {
    L.prog += dt;
    if (L.prog >= LIFT.enterTime) { w.pendingLift = true; L.prog = 0; }
  } else L.prog = Math.max(0, L.prog - dt * 2);
}

/** Drei zufällige Wartungen für das Planungsfenster */
export function rollBoons(w: World): string[] {
  const ids = BOONS.map((b) => b.id);
  for (let i = ids.length - 1; i > 0; i--) { const j = w.rng.int(i + 1); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  return ids.slice(0, 3);
}

/** Wartung anwenden und eine Etage tiefer fahren */
export function descend(w: World, boon: string | null): void {
  const b = boon ? BOON_BY_ID[boon] : undefined;
  if (b) {
    if (b.might) { w.liftMight += b.might; }
    if (b.heal) w.heal(w.stats.maxHp * b.heal);
    if (b.reroll) w.charges.reroll += b.reroll;
    if (b.skip) w.charges.skip += b.skip;
    if (b.banish) w.charges.banish += b.banish;
    if (b.chips) { w.fab.chips += b.chips; while (w.fab.chips >= 3) { w.fab.chips -= 3; w.fab.gpus++; w.fab.gpuMade++; } }
  }
  // Chips im Umkreis mitnehmen (mit Kehrbesen alle), Gegner und Geschosse bleiben oben
  const all = !!b?.magnet, r2 = (w.viewW * w.viewW + w.viewH * w.viewH) / 4 + 200 * 200;
  for (let i = 0; i < w.gHigh; i++) {
    if (!w.gAlive[i]) continue;
    if (!all && (w.gX[i] - w.px) ** 2 + (w.gY[i] - w.py) ** 2 > r2) continue;
    w.gainXp(w.gVal[i]); fabPick(w, w.gVal[i]);
    w.gAlive[i] = 0; w.gCount--;
  }
  for (let e = 0; e < w.eHigh; e++) {
    if (!w.eAlive[e] || w.eType[e] >= TYPE_BOSS) continue;
    if (w.eType[e] === TYPE_PILLAR) w.pillarCount--;
    w.freeEnemy(e);
  }
  w.clearEnemyShots();
  w.floorLevel++;
  w.lift = null; w.pendingLift = false;
  w.invuln = Math.max(w.invuln, LIFT.invuln);
  w.recalc();
  w.fx.push(FX.LIFT, w.px, w.py, w.floorLevel);
  w.sound('relic', 0.7);
}
