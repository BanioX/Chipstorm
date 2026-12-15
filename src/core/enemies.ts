/** Gegner: Erzeugen, Verhalten je KI-Typ, Tod mit Beute. */
import { FX } from './fx';
import { spriteId } from './sprites';
import { TYPE_BOSS, TYPE_PILLAR, SLOT_ALLY, ITEM_IDX, PLAYER, type World } from './world';
import { callLift } from './lift';
import { ENEMIES, ELITE, ENEMY_INDEX } from '../data/enemies';
import { BOSSES } from '../data/bosses';
import { ITEMS } from '../data/relics';
import { spawnAllyBot } from './weapons';

const PILLAR_HP = 60;

/** Gegner anlegen. type: Index in ENEMIES, TYPE_BOSS+i oder TYPE_PILLAR. Gibt Index oder -1 zurück. */
export function spawnEnemy(w: World, type: number, x: number, y: number, elite: boolean, hpMul: number): number {
  const e = w.allocEnemy();
  if (e < 0) return -1;
  w.eAlive[e] = 1; w.eType[e] = type; w.eX[e] = x; w.eY[e] = y; w.eKX[e] = 0; w.eKY[e] = 0;
  w.eElite[e] = elite ? 1 : 0; w.eFace[e] = 1; w.eT1[e] = w.rng.range(0.5, 2); w.eT2[e] = 0; w.eT3[e] = 0; w.eState[e] = 0;
  w.eFlash[e] = 0; w.eForm[e] = 0; w.eChest[e] = 0; w.eSpawnT[e] = w.time;
  w.sBurnT[e] = 0; w.sBurnDps[e] = 0; w.sChill[e] = 0; w.sSlowT[e] = 0; w.sFrozenT[e] = 0; w.sVirusN[e] = 0; w.sVirusT[e] = 0;
  w.sVirusDps[e] = 0; w.sBlindT[e] = 0; w.sShadowN[e] = 0; w.sShadowT[e] = 0; w.sShockT[e] = 0; w.sDotAcc[e] = 0; w.sDotT[e] = 0.5;
  const base = e * 8; for (let s = 0; s < 8; s++) w.eHitCd[base + s] = 0;
  if (type === TYPE_PILLAR) {
    w.eHp[e] = w.eMax[e] = PILLAR_HP * (1 + w.time / 300); w.eSpd[e] = 0; w.eDmg[e] = 0; w.eR[e] = 9; w.eScale[e] = 1; w.eXp[e] = 0;
    return e;
  }
  if (type >= TYPE_BOSS) {
    const b = BOSSES[type - TYPE_BOSS];
    w.eHp[e] = w.eMax[e] = b.hp * w.hard.hp * hpMul; w.eSpd[e] = b.speed; w.eDmg[e] = b.dmg * w.hard.dmg; w.eR[e] = b.radius; w.eScale[e] = 1; w.eXp[e] = 0;
    return e;
  }
  const d = ENEMIES[type];
  w.run.enemiesSeen.add(d.id);
  const ef = elite ? ELITE : null;
  w.eHp[e] = w.eMax[e] = d.hp * hpMul * w.hard.hp * (ef ? ef.hp : 1);
  w.eSpd[e] = d.speed * w.hard.speed * (ef ? ef.speed : 1) * w.rng.range(0.92, 1.08);
  w.eDmg[e] = d.dmg * w.hard.dmg * (ef ? ef.dmg : 1) * (1 + w.time / 1800);
  w.eScale[e] = ef ? ef.scale : 1;
  w.eR[e] = d.radius * w.eScale[e];
  w.eXp[e] = d.xp * (ef ? ef.xp : 1);
  if (d.ai === 'orbit') { w.eForm[e] = 1; const dx = x - w.px, dy = y - w.py; w.eT2[e] = Math.atan2(dy, dx); w.eT3[e] = Math.hypot(dx, dy); }
  return e;
}

/** Gegner stirbt: Kristall, Drops, Sonderverhalten (Teilen, Explodieren) */
export function killEnemy(w: World, e: number, slot: number, byPlayer: boolean): void {
  if (!w.eAlive[e]) return;
  const type = w.eType[e], x = w.eX[e], y = w.eY[e];
  w.freeEnemy(e);
  if (type === TYPE_PILLAR) {
    w.pillarCount--;
    w.fx.push(FX.DEATH, x, y, -2, 32, 1.4);
    w.sound('shatter', 1.1);
    const r = w.rng.next();
    const it = r < 0.35 ? ITEM_IDX.heal : r < 0.55 ? ITEM_IDX.gold : r < 0.7 ? ITEM_IDX.magnet : r < 0.78 ? ITEM_IDX.bomb : -1;
    if (it >= 0) w.spawnItem(x, y, it); else for (let i = 0; i < 4; i++) w.spawnGem(x + w.rng.range(-12, 12), y + w.rng.range(-12, 12), 5);
    return;
  }
  if (type >= TYPE_BOSS) {
    const bi = type - TYPE_BOSS, def = BOSSES[bi];
    w.run.bosses++;
    w.fx.push(FX.DEATH, x, y, -1, def.shard, 4);
    w.fx.push(FX.SHAKE, 0, 0, 14);
    w.sound('bossDie');
    w.bosses = w.bosses.filter((b) => b.e !== e);
    for (let i = 0; i < 8; i++) w.spawnGem(x + w.rng.range(-30, 30), y + w.rng.range(-30, 30), 25);
    w.addGold(60 + 40 * w.run.bosses);
    w.spawnItem(x, y, ITEM_IDX.chest);
    if (def.final) { w.won = true; w.wonAt = w.time; w.killAllForVictory(); w.sound('victory'); }
    else callLift(w, x, y);
    return;
  }
  const d = ENEMIES[type];
  if (byPlayer) {
    w.run.kills++;
    for (const wi of w.weapons) if (wi.slot === slot) { /* Kills je Waffe für Kodex */ }
  }
  w.fx.push(FX.DEATH, x, y, type, d.shard, w.eScale[e]);
  if (w.rng.chance(0.35)) w.sound('enemyDie', 0.9 + w.rng.next() * 0.3);
  // Kristall
  if (w.eXp[e] > 0) w.spawnGem(x, y, w.eXp[e]);
  // Elite: garantierter Drop (Truhe bei Elite-Jagd)
  if (w.eElite[e]) {
    w.run.elites++;
    if (w.eChest[e]) w.spawnItem(x, y, ITEM_IDX.chest);
    else w.spawnItem(x, y, w.rng.pick([ITEM_IDX.heal, ITEM_IDX.magnet, ITEM_IDX.bomb, ITEM_IDX.gold, ITEM_IDX.gold]));
  } else if (byPlayer) {
    const luck = w.stats.luck;
    for (let i = 0; i < ITEMS.length; i++) {
      const it = ITEMS[i];
      if (it.chance <= 0) continue;
      if (it.requires && !w.hasRelic(it.requires)) continue;
      if (w.rng.next() < it.chance * luck) { w.spawnItem(x + 4, y, i); break; }
    }
  }
  // Sonderverhalten beim Tod
  if (d.ai === 'split') {
    const child = ENEMY_INDEX[String(d.p?.child)], n = Number(d.p?.n ?? 2);
    for (let i = 0; i < n; i++) spawnEnemy(w, child, x + w.rng.range(-10, 10), y + w.rng.range(-10, 10), false, Math.max(1, w.eMax[e] / d.hp / 4));
  }
  if (d.ai === 'explode') explode(w, x, y, d, e);
  // Waffen-Effekte bei Tod
  for (const wi of w.weapons) {
    const id = wi.def.id;
    if (wi.slot !== slot) continue;
    if (id === 'heat_evo' && w.rng.chance(0.25)) w.heal(1);
    if (id === 'nanite_evo' && w.rng.chance(0.3)) w.heal(1);
    if (id === 'worm_evo' && w.rng.chance(0.5)) spawnAllyBot(w, x, y, 'worm', wi);
  }
  if (w.sVirusN[e] > 0) for (const wi of w.weapons) if (wi.def.id === 'botnet') spawnAllyBot(w, x, y, 'bot', wi);
}

function explode(w: World, x: number, y: number, d: (typeof ENEMIES)[number], e: number): void {
  const r = Number(d.p?.blast ?? 40) * w.eScale[e], dmg = Number(d.p?.blastDmg ?? 12) * w.hard.dmg;
  w.fx.push(FX.EXPLO, x, y, r, 1);
  w.sound('explosion');
  const dx = w.px - x, dy = w.py - y;
  if (dx * dx + dy * dy < (r + PLAYER.radius) ** 2) w.hurt(dmg, x, y);
  // trifft auch andere Gegner (nützlich!)
  const n = w.grid.query(x, y, r);
  for (let k = 0; k < n; k++) {
    const o = w.grid.out[k];
    if (!w.eAlive[o] || w.eType[o] >= TYPE_BOSS) continue;
    const ox = w.eX[o] - x, oy = w.eY[o] - y;
    if (ox * ox + oy * oy < r * r) { w.eHp[o] -= dmg * 2; w.eFlash[o] = 0.1; if (w.eHp[o] <= 0) killEnemy(w, o, SLOT_ALLY, true); }
  }
}

const SPR_CACHE: Record<string, number> = {};
const sprOf = (n: string) => (SPR_CACHE[n] ??= spriteId(n));

/** Verhalten aller normalen Gegner (Bosse: boss.ts) */
export function updateEnemies(w: World, dt: number): void {
  const px = w.px, py = w.py, frozenAll = w.freezeT > 0;
  for (let e = 0; e < w.eHigh; e++) {
    if (!w.eAlive[e]) continue;
    const type = w.eType[e];
    // Rückstoß klingt ab
    const kd = Math.exp(-9 * dt);
    w.eX[e] += w.eKX[e] * dt; w.eY[e] += w.eKY[e] * dt; w.eKX[e] *= kd; w.eKY[e] *= kd;
    if (type >= TYPE_BOSS) continue;
    if (frozenAll || w.sFrozenT[e] > 0) continue;
    const d = ENEMIES[type];
    const dx = px - w.eX[e], dy = py - w.eY[e], dist = Math.sqrt(dx * dx + dy * dy) || 1;
    const nx = dx / dist, ny = dy / dist;
    w.eFace[e] = dx >= 0 ? 1 : -1;
    let slow = 1;
    if (w.sSlowT[e] > 0) slow = Math.max(0.35, 1 - 0.12 * Math.max(1, w.sChill[e]) - 0.2);
    const spd = w.eSpd[e] * slow;
    let vx = nx * spd, vy = ny * spd;
    const p = d.p;
    w.eT1[e] -= dt;
    if (w.eForm[e]) {
      // Formation: kreist um den Spieler und zieht den Ring langsam zu
      const r = Math.max(30, w.eT3[e] - Number(p?.shrink ?? 12) * dt * (w.eElite[e] ? 0.5 : 1));
      w.eT3[e] = r;
      w.eT2[e] += (Math.max(spd, 50) / r) * dt;
      const tx = px + Math.cos(w.eT2[e]) * r, ty = py + Math.sin(w.eT2[e]) * r;
      vx = (tx - w.eX[e]) / dt; vy = (ty - w.eY[e]) / dt;
      const vl = Math.hypot(vx, vy), cap = Math.max(spd, 50) * 3;
      if (vl > cap) { vx *= cap / vl; vy *= cap / vl; }
      if (r <= 32) w.eForm[e] = 0;
    } else switch (d.ai) {
      case 'ranged': case 'mirror': {
        const range = Number(p?.range ?? 150);
        if (dist < range) { const side = (e & 1 ? 1 : -1) * 0.6; vx = -ny * spd * side + nx * spd * (dist < range * 0.6 ? -0.6 : 0); vy = nx * spd * side + ny * spd * (dist < range * 0.6 ? -0.6 : 0); }
        if (w.eT1[e] <= 0 && dist < range + 60) {
          w.eT1[e] = Number(p?.every ?? 2.5) * w.rng.range(0.85, 1.15);
          if (w.sBlindT[e] > 0) break;
          const n = Number(p?.n ?? 1), sp = Number(p?.shotSpeed ?? 120), ang = Math.atan2(dy, dx);
          for (let i = 0; i < n; i++) {
            const a = ang + (i - (n - 1) / 2) * 0.22;
            w.spawnEnemyShot(w.eX[e], w.eY[e], Math.cos(a) * sp, Math.sin(a) * sp, Number(p?.shotDmg ?? 8), sprOf(String(p?.shot ?? 'eproj_orb')), 4, p?.slow ? 2 : p?.burn ? 1 : 0);
          }
          w.sound('enemyShot');
        }
        break;
      }
      case 'explode': {
        if (w.eState[e] === 1) {
          vx = vy = 0;
          if (w.eT1[e] <= 0) { w.eHp[e] = 0; killEnemy(w, e, SLOT_ALLY, false); continue; }
        } else if (dist < Number(p?.range ?? 26) + 6) { w.eState[e] = 1; w.eT1[e] = Number(p?.fuse ?? 0.8); w.sound('telegraph', 1.4); }
        break;
      }
      case 'teleport': {
        if (w.eState[e] === 1) {
          vx = vy = 0;
          if (w.eT1[e] <= 0) {
            w.eX[e] = w.eT2[e]; w.eY[e] = w.eT3[e]; w.eState[e] = 0; w.eT1[e] = Number(p?.every ?? 3) * w.rng.range(0.8, 1.3);
            w.fx.push(FX.TELEPORT, w.eX[e], w.eY[e], 0.6);
          }
        } else if (w.eT1[e] <= 0 && dist < 420) {
          const a = w.rng.range(0, Math.PI * 2), r = Number(p?.near ?? 70) * w.rng.range(0.9, 1.4);
          w.eT2[e] = px + Math.cos(a) * r; w.eT3[e] = py + Math.sin(a) * r; w.eState[e] = 1; w.eT1[e] = 0.5;
          w.fx.push(FX.TELEPORT, w.eT2[e], w.eT3[e], 0.4);
        }
        break;
      }
      case 'heal': {
        const keep = Number(p?.keep ?? 100);
        if (dist < keep) { vx = -nx * spd * 0.7; vy = -ny * spd * 0.7; }
        if (w.eT1[e] <= 0) {
          w.eT1[e] = Number(p?.every ?? 2.5);
          const r = Number(p?.range ?? 90), n = w.grid.query(w.eX[e], w.eY[e], r);
          for (let k = 0; k < n; k++) {
            const o = w.grid.out[k];
            if (!w.eAlive[o] || w.eType[o] >= TYPE_BOSS) continue;
            w.eHp[o] = Math.min(w.eMax[o], w.eHp[o] + w.eMax[o] * Number(p?.amount ?? 0.1));
          }
          w.fx.push(FX.HEAL, w.eX[e], w.eY[e], -r);
        }
        break;
      }
      case 'charge': {
        if (w.eState[e] === 1) { // ausholen
          vx = vy = 0;
          if (w.eT1[e] <= 0) { w.eState[e] = 2; w.eT1[e] = Number(p?.time ?? 0.5); }
        } else if (w.eState[e] === 2) { // sprinten in gemerkte Richtung
          vx = w.eT2[e] * w.eSpd[e] * Number(p?.dash ?? 3.5); vy = w.eT3[e] * w.eSpd[e] * Number(p?.dash ?? 3.5);
          if (w.eT1[e] <= 0) { w.eState[e] = 0; w.eT1[e] = 2.6; }
        } else if (dist < Number(p?.range ?? 150) && w.eT1[e] <= 0) {
          w.eState[e] = 1; w.eT1[e] = Number(p?.wind ?? 0.6); w.eT2[e] = nx; w.eT3[e] = ny;
          w.dashTele.push({ e, x: nx, y: ny, t: Number(p?.wind ?? 0.6) });
        }
        break;
      }
      case 'orbit': break;
      case 'summon': {
        const keep = Number(p?.keep ?? 160);
        if (dist < keep) { vx = -nx * spd * 0.5; vy = -ny * spd * 0.5; }
        if (w.eT1[e] <= 0) {
          w.eT1[e] = Number(p?.every ?? 5);
          const child = ENEMY_INDEX[String(p?.child)], n = Number(p?.n ?? 2);
          for (let i = 0; i < n; i++) spawnEnemy(w, child, w.eX[e] + w.rng.range(-16, 16), w.eY[e] + w.rng.range(-16, 16), false, 1 + w.time / 300);
          w.fx.push(FX.TELEPORT, w.eX[e], w.eY[e], 0.3);
        }
        break;
      }
      case 'thief': {
        if (w.eT1[e] <= 0) {
          w.eT1[e] = 0.6; w.eT2[e] = -1;
          let best = Number(p?.sniff ?? 250) ** 2;
          for (let g = 0; g < w.gHigh; g++) {
            if (!w.gAlive[g] || w.gMag[g]) continue;
            const gx = w.gX[g] - w.eX[e], gy = w.gY[g] - w.eY[e], d2 = gx * gx + gy * gy;
            if (d2 < best) { best = d2; w.eT2[e] = g; }
          }
        }
        const g = w.eT2[e];
        if (g >= 0 && w.gAlive[g] && !w.gMag[g]) {
          const gx = w.gX[g] - w.eX[e], gy = w.gY[g] - w.eY[e], gd = Math.hypot(gx, gy) || 1;
          vx = (gx / gd) * spd; vy = (gy / gd) * spd;
          w.eFace[e] = gx >= 0 ? 1 : -1;
          if (gd < 8) { w.eXp[e] += w.gVal[g]; w.gAlive[g] = 0; w.gCount--; w.eScale[e] = Math.min(1.8, w.eScale[e] + 0.05); w.eT2[e] = -1; }
        }
        break;
      }
      case 'phase': {
        const on = Number(p?.on ?? 2), off = Number(p?.off ?? 1);
        if (w.eT1[e] <= 0) { if (w.eState[e] === 9) { w.eState[e] = 0; w.eT1[e] = on; } else { w.eState[e] = 9; w.eT1[e] = off; } }
        if (w.eState[e] === 9) { vx *= 1.4; vy *= 1.4; }
        break;
      }
      default: break;
    }
    // Abstoßen von Nachbarn (ohne Allokation, wenige Nachbarn genügen)
    if ((e + (w.time * 60 | 0)) & 1) {
      const n = w.grid.query(w.eX[e], w.eY[e], w.eR[e] * 2);
      let sx = 0, sy = 0, cnt = 0;
      for (let k = 0; k < n && cnt < 6; k++) {
        const o = w.grid.out[k];
        if (o === e || !w.eAlive[o]) continue;
        const ox = w.eX[e] - w.eX[o], oy = w.eY[e] - w.eY[o], rr = w.eR[e] + w.eR[o];
        const d2 = ox * ox + oy * oy;
        if (d2 < rr * rr && d2 > 0.01) { const dd = Math.sqrt(d2); sx += (ox / dd) * (rr - dd); sy += (oy / dd) * (rr - dd); cnt++; }
      }
      if (cnt) { w.eX[e] += sx * 0.5; w.eY[e] += sy * 0.5; }
    }
    w.eX[e] += vx * dt; w.eY[e] += vy * dt;
  }
  // Warnlinien der Anstürme altern lassen
  for (let i = w.dashTele.length - 1; i >= 0; i--) { w.dashTele[i].t -= dt; if (w.dashTele[i].t <= 0 || !w.eAlive[w.dashTele[i].e]) w.dashTele.splice(i, 1); }
}
