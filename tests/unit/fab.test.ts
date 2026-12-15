import { describe, it, expect } from 'vitest';
import { world, enemyAt } from './helpers';
import { fabPick, updateFab } from '../../src/core/fab';
import { descend, updateLift } from '../../src/core/lift';
import { killEnemy } from '../../src/core/enemies';
import { spawnBoss } from '../../src/core/boss';
import { FAB } from '../../src/data/fab';
import { LIFT, LOWER, inTrench, lowerGeo } from '../../src/data/lift';
import { SLOT_FAB } from '../../src/core/world';

describe('Fertigung', () => {
  it('Chips werden zum Superchip, drei Superchips zur Grafikkarte', () => {
    const w = world();
    for (let i = 0; i < FAB.need; i++) fabPick(w, 1);
    expect(w.fab.chips).toBe(1);
    expect(w.fab.need).toBe(FAB.need + FAB.needGrow);
    // große Chips zählen mehr
    while (w.fab.gpus === 0) fabPick(w, 20);
    expect(w.fab.gpus).toBe(1);
    expect(w.fab.chips).toBe(0);
    expect(w.fab.made).toBe(FAB.perGpu);
  });
  it('auf dem Sockel stehen baut ein, der Knoten schießt', () => {
    const w = world();
    w.fab.chips = 1;
    w.fab.sockets.push({ x: w.px, y: w.py, pc: true, node: 0, prog: 0, cd: 0, t: 0 });
    w.fab.nextSocket = 999;
    for (let t = 0; t < FAB.installTime + 0.1; t += 0.05) updateFab(w, 0.05);
    expect(w.fab.sockets[0].node).toBe(1);
    expect(w.fab.chips).toBe(0);
    expect(w.fab.installed).toBe(1);
    enemyAt(w, 'spam', 80, 0);
    for (let t = 0; t < 1; t += 0.05) updateFab(w, 0.05);
    let shots = 0;
    for (let j = 0; j < w.pHigh; j++) if (w.pAlive[j] && w.pSlot[j] === SLOT_FAB) shots++;
    expect(shots).toBeGreaterThan(0);
  });
  it('eingebaute Grafikkarte gibt Kraft', () => {
    const w = world();
    const before = w.stats.might;
    w.fab.gpus = 1;
    w.fab.sockets.push({ x: w.px, y: w.py, pc: true, node: 0, prog: 0, cd: 0, t: 0 });
    w.fab.nextSocket = 999;
    for (let t = 0; t < FAB.installTime + 0.1; t += 0.05) updateFab(w, 0.05);
    expect(w.fab.sockets[0].node).toBe(2);
    expect(w.stats.might).toBeCloseTo(before + FAB.gpu.might, 5);
  });
});

describe('Lift', () => {
  it('Boss besiegt ruft den Lift, Einsteigen öffnet die Planung', () => {
    const w = world();
    const b = spawnBoss(w, 'rack');
    expect(b).not.toBeNull();
    killEnemy(w, b!.e, 0, true);
    expect(w.lift).not.toBeNull();
    w.px = w.lift!.x; w.py = w.lift!.y;
    for (let t = 0; t < LIFT.arrive + LIFT.enterTime + 0.2; t += 0.05) updateLift(w, 0.05);
    expect(w.pendingLift).toBe(true);
  });
  it('der letzte Boss ruft keinen Lift', () => {
    const w = world();
    const b = spawnBoss(w, 'root');
    killEnemy(w, b!.e, 0, true);
    expect(w.lift).toBeNull();
    expect(w.won).toBe(true);
  });
  it('Abwärts: neue Etage, Gegner bleiben oben, Wartung wirkt', () => {
    const w = world();
    const e = enemyAt(w, 'spam', 60, 0);
    w.hp = 1;
    w.pendingLift = true;
    descend(w, 'repair');
    expect(w.floorLevel).toBe(1);
    expect(w.pendingLift).toBe(false);
    expect(w.eAlive[e]).toBe(0);
    expect(w.hp).toBeCloseTo(1 + w.stats.maxHp * 0.5, 3);
    expect(w.invuln).toBeGreaterThanOrEqual(LIFT.invuln);
  });
  it('Übertakten gibt dauerhaft Kraft', () => {
    const w = world();
    const before = w.stats.might;
    descend(w, 'overclock');
    expect(w.stats.might).toBeCloseTo(before + 0.06, 5);
  });
});

describe('Schächte und Brücken', () => {
  it('oben gibt es keine Schächte', () => {
    expect(inTrench(0, 0, LOWER.hy[0] + 5)).toBe(false);
  });
  it('im Schacht ja, auf der Brücke nein', () => {
    const g = lowerGeo(1);
    const y = g.hy + LOWER.w / 2;
    expect(g.hb.length).toBeGreaterThan(0);
    expect(inTrench(1, g.hb[0] + LOWER.bridge / 2, y)).toBe(false);
    // ein Stück neben der Brücke, aber nicht im senkrechten Schacht
    let x = g.hb[0] + LOWER.bridge + 4;
    while (((x - g.vx) % LOWER.tile + LOWER.tile) % LOWER.tile < LOWER.w) x += LOWER.w;
    expect(inTrench(1, x, y)).toBe(true);
    // auch eine Kachel weiter
    expect(inTrench(1, x + LOWER.tile, y + LOWER.tile)).toBe(true);
  });
});
