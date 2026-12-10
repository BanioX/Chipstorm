/**
 * Wellen-Direktor: liest die Zeitachsen der Stage (data/stages.ts) und erzeugt Gegner, Sonderereignisse und Bosse.
 */
import { FX } from './fx';
import type { World } from './world';
import { spawnEnemy } from './enemies';
import { spawnBoss } from './boss';
import { ENEMY_INDEX, ENEMY_BY_ID } from '../data/enemies';
import { BOSS_TIMES, DIRECTOR } from '../data/stages';
import type { WaveSeg } from './types';

export function currentSeg(w: World): WaveSeg {
  const m = w.time / 60;
  const segs = w.stage.waves;
  for (const s of segs) if (m >= s.from && m < s.to) return s;
  return segs[segs.length - 1];
}

/** Leben-Faktor innerhalb des Abschnitts weich zum nächsten übergehen lassen */
function hpAt(w: World, s: WaveSeg): number {
  const segs = w.stage.waves, i = segs.indexOf(s), next = segs[i + 1];
  if (!next) return s.hp;
  const t = Math.min(1, Math.max(0, (w.time / 60 - s.from) / (s.to - s.from)));
  return s.hp + (next.hp - s.hp) * t;
}

export function updateDirector(w: World, dt: number): void {
  // Bosse
  for (let i = 0; i < 3; i++) {
    if (!w.bossWarned[i] && w.time >= BOSS_TIMES[i] - 4) { w.bossWarned[i] = true; w.fx.push(FX.WARN, w.px, w.py, 2); w.sound('warn'); }
    if (!w.bossSpawned[i] && w.time >= BOSS_TIMES[i]) { w.bossSpawned[i] = true; spawnBoss(w, w.stage.bosses[i]); }
  }
  const seg = currentSeg(w);
  const hp = hpAt(w, seg) * DIRECTOR.hp(w.time);
  const t = Math.min(1, Math.max(0, (w.time / 60 - seg.from) / (seg.to - seg.from)));
  let rate = (seg.rate[0] + (seg.rate[1] - seg.rate[0]) * t) * w.hard.rate * DIRECTOR.rate(w.time);
  if (w.bossActive()) rate *= 0.55;
  if (w.freezeT > 0) rate = 0;
  w.spawnAcc += rate * dt;
  const max = Math.min(DIRECTOR.cap, Math.round(seg.max * DIRECTOR.max));
  let normal = w.eCount - w.pillarCount - w.bosses.length;
  while (w.spawnAcc >= 1) {
    w.spawnAcc -= 1;
    if (normal >= max) { w.spawnAcc = 0; break; }
    const id = w.rng.weighted(seg.mix);
    const p = w.spawnPoint(true);
    const elite = w.rng.chance(seg.elite);
    if (spawnEnemy(w, ENEMY_INDEX[id], p.x, p.y, elite, hp) >= 0) normal++;
    // Schwärme: schnelle Kleine kommen in Gruppen
    const d = ENEMY_BY_ID[id];
    if (d.hp <= 9 && w.rng.chance(0.35)) for (let k = 0; k < 3 && normal < max; k++) { if (spawnEnemy(w, ENEMY_INDEX[id], p.x + w.rng.range(-14, 14), p.y + w.rng.range(-14, 14), false, hp) >= 0) normal++; }
  }
  // Sonderereignisse
  const evs = w.stage.events;
  while (w.nextEvent < evs.length && w.time >= evs[w.nextEvent].at) {
    const ev = evs[w.nextEvent++];
    const idx = ENEMY_INDEX[ev.enemy], n = Math.round(ev.n * w.hard.rate);
    w.fx.push(FX.WARN, w.px, w.py, 3, ['encircle', 'rush', 'elitehunt', 'formation'].indexOf(ev.type));
    w.sound('warn', 1.3);
    if (ev.type === 'encircle') {
      const r = Math.hypot(w.viewW, w.viewH) / 2 + 10;
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; spawnEnemy(w, idx, w.px + Math.cos(a) * r, w.py + Math.sin(a) * r, false, hp); }
    } else if (ev.type === 'rush') {
      const a = w.rng.range(0, Math.PI * 2), r = Math.hypot(w.viewW, w.viewH) / 2 + 60;
      const cx = w.px + Math.cos(a) * r, cy = w.py + Math.sin(a) * r, tx = -Math.sin(a), ty = Math.cos(a);
      for (let i = 0; i < n; i++) {
        const along = w.rng.range(-160, 160), back = w.rng.range(0, 220);
        const e = spawnEnemy(w, idx, cx + tx * along + Math.cos(a) * back, cy + ty * along + Math.sin(a) * back, false, hp * 0.8);
        if (e >= 0) w.eSpd[e] *= 1.35;
      }
    } else if (ev.type === 'elitehunt') {
      for (let i = 0; i < n; i++) { const p = w.spawnPoint(false); const e = spawnEnemy(w, idx, p.x, p.y, true, hp); if (e >= 0) w.eChest[e] = 1; }
    } else if (ev.type === 'formation') {
      const r = Math.hypot(w.viewW, w.viewH) / 2;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const e = spawnEnemy(w, idx, w.px + Math.cos(a) * r, w.py + Math.sin(a) * r, false, hp);
        if (e >= 0) { w.eForm[e] = 1; w.eT2[e] = a; w.eT3[e] = r; }
      }
    }
  }
}
