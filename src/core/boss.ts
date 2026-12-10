/** Boss-KI: Phasen nach Leben, Angriffe der Reihe nach, jeder Angriff wird vorher angezeigt (Telegrafie). */
import { FX } from './fx';
import { TYPE_BOSS, SPR, type World } from './world';
import { spawnEnemy } from './enemies';
import { BOSSES } from '../data/bosses';
import { ENEMY_INDEX } from '../data/enemies';
import type { BossAttack, BossDef } from './types';

export interface BossState {
  e: number; def: BossDef; phase: number; atk: number; timer: number;
  /** 0 = laufen, 1 = anzeigen, 2 = ausführen */
  state: number; t: number; attack: BossAttack | null;
  ang: number; left: number; dx: number; dy: number;
}

export function spawnBoss(w: World, id: string, hpMul = 1): BossState | null {
  const idx = BOSSES.findIndex((b) => b.id === id);
  if (idx < 0) return null;
  const p = w.spawnPoint(false);
  const e = spawnEnemy(w, TYPE_BOSS + idx, p.x, p.y, false, hpMul);
  if (e < 0) return null;
  const st: BossState = { e, def: BOSSES[idx], phase: 0, atk: 0, timer: 2.5, state: 0, t: 0, attack: null, ang: 0, left: 0, dx: 0, dy: 0 };
  w.bosses.push(st);
  w.fx.push(FX.BOSS, p.x, p.y, idx);
  w.sound('boss');
  return st;
}

export function updateBosses(w: World, dt: number): void {
  const frozen = w.freezeT > 0;
  for (const b of w.bosses) {
    const e = b.e;
    if (!w.eAlive[e]) continue;
    const def = b.def;
    // Phase
    const ratio = w.eHp[e] / w.eMax[e];
    let ph = 0;
    for (let i = 0; i < def.phases.length; i++) if (ratio <= def.phases[i].below) ph = i;
    if (ph !== b.phase) { b.phase = ph; b.atk = 0; w.fx.push(FX.WARN, w.eX[e], w.eY[e], 1); w.sound('boss', 1.2); w.fx.push(FX.SHAKE, 0, 0, 6); }
    const phase = def.phases[b.phase];
    const dx = w.px - w.eX[e], dy = w.py - w.eY[e], dist = Math.hypot(dx, dy) || 1;
    w.eFace[e] = dx >= 0 ? 1 : -1;
    if (frozen) continue;
    // Bewegung
    if (b.state === 2 && b.attack?.t === 'charge') {
      w.eX[e] += b.dx * b.attack.speed * dt; w.eY[e] += b.dy * b.attack.speed * dt;
    } else {
      const sp = def.speed * phase.speed * (b.state === 1 ? 0.3 : 1) * (w.sSlowT[e] > 0 ? 0.75 : 1);
      if (dist > def.radius + 10) { w.eX[e] += (dx / dist) * sp * dt; w.eY[e] += (dy / dist) * sp * dt; }
    }
    // Ablauf
    b.t -= dt;
    if (b.state === 0) {
      b.timer -= dt;
      if (b.timer <= 0) {
        b.attack = phase.attacks[b.atk % phase.attacks.length]; b.atk++;
        b.state = 1; b.t = def.telegraph;
        prepare(w, b, b.attack);
      }
    } else if (b.state === 1) {
      if (b.t <= 0) { b.state = 2; b.t = start(w, b, b.attack!); }
    } else if (b.state === 2) {
      act(w, b, b.attack!, dt);
      if (b.t <= 0) { b.state = 0; b.timer = phase.every; b.attack = null; }
    }
  }
}

/** Telegrafie: Warnung für den kommenden Angriff */
function prepare(w: World, b: BossState, a: BossAttack): void {
  const e = b.e;
  w.sound('telegraph');
  const ang = Math.atan2(w.py - w.eY[e], w.px - w.eX[e]);
  b.ang = ang;
  switch (a.t) {
    case 'charge': b.dx = Math.cos(ang); b.dy = Math.sin(ang); w.dashTele.push({ e, x: b.dx, y: b.dy, t: b.def.telegraph }); break;
    case 'beam': for (let i = 0; i < a.n; i++) w.addBeam(e, ang + (i * Math.PI * 2) / a.n, a.len, a.width, b.def.telegraph + 0.25, a.time, a.sweep * (b.atk % 2 ? 1 : -1), a.dmg); break;
    case 'slam': {
      for (let i = 0; i < a.n; i++) {
        const r = i === 0 ? 0 : w.rng.range(40, 140), aa = w.rng.range(0, Math.PI * 2);
        w.addHazard(w.px + Math.cos(aa) * r, w.py + Math.sin(aa) * r, a.radius, a.delay + b.def.telegraph, a.dmg);
      }
      break;
    }
    case 'mines': {
      for (let i = 0; i < a.n; i++) {
        const aa = w.rng.range(0, Math.PI * 2), r = w.rng.range(0, a.spread);
        w.addHazard(w.px + Math.cos(aa) * r, w.py + Math.sin(aa) * r, a.radius, a.delay + b.def.telegraph + i * 0.08, a.dmg);
      }
      break;
    }
    default: w.fx.push(FX.WARN, w.eX[e], w.eY[e], 0, b.def.telegraph); break;
  }
}

/** Start der Ausführung, gibt Dauer zurück */
function start(w: World, b: BossState, a: BossAttack): number {
  const e = b.e, x = w.eX[e], y = w.eY[e];
  switch (a.t) {
    case 'ring': ring(w, x, y, a.n, a.speed, a.dmg, w.rng.range(0, 1)); return 0.3;
    case 'nova': {
      const n = 52, gapAt = w.rng.range(0, Math.PI * 2);
      for (let i = 0; i < n; i++) {
        const aa = (i / n) * Math.PI * 2;
        let d = Math.abs(aa - gapAt); d = Math.min(d, Math.PI * 2 - d);
        if (d < a.gap / 2 + 0.15) continue;
        w.spawnEnemyShot(x, y, Math.cos(aa) * a.speed, Math.sin(aa) * a.speed, a.dmg, SPR.big, 6, 0, 6);
      }
      w.sound('enemyShot', 0.7);
      return 0.4;
    }
    case 'spiral': b.left = 0; b.ang = w.rng.range(0, Math.PI * 2); return a.time;
    case 'aimed': b.left = a.volleys; b.ang = 0; return a.volleys * 0.28 + 0.1;
    case 'charge': w.sound('teleport', 0.6); return a.time;
    case 'summon': {
      const idx = ENEMY_INDEX[a.enemy];
      for (let i = 0; i < a.n; i++) { const aa = (i / a.n) * Math.PI * 2; spawnEnemy(w, idx, x + Math.cos(aa) * 50, y + Math.sin(aa) * 50, false, 1 + w.time / 240); }
      w.fx.push(FX.TELEPORT, x, y, 1);
      return 0.5;
    }
    case 'teleport': {
      w.fx.push(FX.TELEPORT, x, y, 1.5);
      const aa = w.rng.range(0, Math.PI * 2), r = w.rng.range(130, 170);
      w.eX[e] = w.px + Math.cos(aa) * r; w.eY[e] = w.py + Math.sin(aa) * r;
      w.fx.push(FX.TELEPORT, w.eX[e], w.eY[e], 1.5);
      w.sound('teleport');
      ring(w, w.eX[e], w.eY[e], 12, 90, b.def.dmg * 0.5, 0);
      return 0.6;
    }
    case 'beam': return a.time + 0.3;
    case 'slam': return 0.5;
    case 'mines': return 0.6;
  }
}

function act(w: World, b: BossState, a: BossAttack, dt: number): void {
  const e = b.e, x = w.eX[e], y = w.eY[e];
  if (a.t === 'spiral') {
    b.left += a.rate * dt;
    while (b.left >= 1) {
      b.left -= 1;
      for (let k = 0; k < a.arms; k++) { const aa = b.ang + (k / a.arms) * Math.PI * 2; w.spawnEnemyShot(x, y, Math.cos(aa) * a.speed, Math.sin(aa) * a.speed, a.dmg, SPR.orb, 4); }
      b.ang += a.turn / a.rate;
    }
  } else if (a.t === 'aimed') {
    b.ang -= dt;
    if (b.ang <= 0 && b.left > 0) {
      b.ang = 0.28; b.left--;
      const base = Math.atan2(w.py - y, w.px - x);
      for (let i = 0; i < a.n; i++) { const aa = base + (a.n > 1 ? (i / (a.n - 1) - 0.5) * a.spread * 2 : 0); w.spawnEnemyShot(x, y, Math.cos(aa) * a.speed, Math.sin(aa) * a.speed, a.dmg, SPR.orb, 4); }
      w.sound('enemyShot');
    }
  }
}

function ring(w: World, x: number, y: number, n: number, speed: number, dmg: number, off: number): void {
  for (let i = 0; i < n; i++) { const aa = ((i + off) / n) * Math.PI * 2; w.spawnEnemyShot(x, y, Math.cos(aa) * speed, Math.sin(aa) * speed, dmg, SPR.orb, 4); }
  w.sound('enemyShot', 0.8);
}
