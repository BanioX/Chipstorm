/**
 * Einfacher Spieler-Bot für Balance-Simulation, Stresstest und Demo-Modus.
 * Steuerung: weicht der Gegnerdichte und Gegnergeschossen aus, sammelt nahe Kristalle, meidet Gefahrenzonen.
 * `skill` 0..1: 0 = Anfänger (reagiert spät, wählt zufällig), 1 = geübt.
 */
import { rollBoons, descend } from './lift';
import type { World } from './world';
import { TYPE_PILLAR, Q_CAP, H_CAP, B_CAP } from './world';
import { rollOptions, applyOption, rollChest, type Option } from './upgrades';
import { WEAPON_BY_ID } from '../data/weapons';

export interface BotOpts { skill: number; }

const DIRS = 16;
const cx = new Float32Array(DIRS + 1), cy = new Float32Array(DIRS + 1), sc = new Float32Array(DIRS + 1);
let lastPick = 0;

/** Richtungen bewerten: Gefahr (Gegner, Geschosse, Zonen) gegen Nutzen (Kristalle, Items) */
export function botSteer(w: World, o: BotOpts): void {
  const px = w.px, py = w.py;
  // Anfänger entscheiden seltener
  const every = o.skill >= 0.8 ? 2 : o.skill >= 0.4 ? 5 : 9;
  if ((Math.round(w.time * 60) % every) !== 0) return;
  const step = 34;
  for (let d = 0; d <= DIRS; d++) {
    if (d === DIRS) { cx[d] = px; cy[d] = py; } else { const a = (d / DIRS) * Math.PI * 2; cx[d] = px + Math.cos(a) * step; cy[d] = py + Math.sin(a) * step; }
    sc[d] = d === DIRS ? -0.3 : 0;
  }
  const look = 110 + 90 * o.skill;
  // Mit Aura (Nahbereich) näher an Gegner heran, sonst Abstand halten
  let comfort = 70;
  for (const inst of w.weapons) {
    if (inst.def.behavior === 'aura') comfort = Math.min(comfort, Math.max(26, 70 - inst.st.extra * inst.st.area * 0.75));
    if (inst.def.behavior === 'slash' && w.weapons.length <= 2) comfort = Math.min(comfort, Math.max(30, inst.st.extra * inst.st.area * 0.7));
  }
  const n = w.grid.query(px, py, look);
  for (let k = 0; k < n; k++) {
    const e = w.grid.out[k];
    if (!w.eAlive[e] || w.eType[e] === TYPE_PILLAR) continue;
    const big = w.eType[e] >= 1000 ? 4 : w.eElite[e] ? 2 : 1, r = w.eR[e] + 9;
    for (let d = 0; d <= DIRS; d++) {
      const dx = cx[d] - w.eX[e], dy = cy[d] - w.eY[e], dd = Math.sqrt(dx * dx + dy * dy);
      const m = comfort + r - dd; if (m > 0) sc[d] -= big * (dd < r + 4 ? 60 : (m * m) / 160);
    }
  }
  if (o.skill > 0.3) {
    for (let i = 0; i < Q_CAP; i++) {
      if (!w.qAlive[i]) continue;
      const qx = w.qX[i] + w.qVX[i] * 0.25, qy = w.qY[i] + w.qVY[i] * 0.25;
      if ((qx - px) ** 2 + (qy - py) ** 2 > 120 * 120) continue;
      for (let d = 0; d <= DIRS; d++) { const dd = Math.hypot(cx[d] - qx, cy[d] - qy); if (dd < 22) sc[d] -= 30 * o.skill; }
    }
    for (let i = 0; i < H_CAP; i++) {
      if (!w.hAlive[i]) continue;
      for (let d = 0; d <= DIRS; d++) if (Math.hypot(cx[d] - w.hX[i], cy[d] - w.hY[i]) < w.hR[i] + 10) sc[d] -= 60 * o.skill;
    }
    for (let i = 0; i < B_CAP; i++) {
      if (!w.bAlive[i]) continue;
      const e = w.bE[i], ax = Math.cos(w.bAng[i]), ay = Math.sin(w.bAng[i]);
      for (let d = 0; d <= DIRS; d++) {
        const rx = cx[d] - w.eX[e], ry = cy[d] - w.eY[e], along = rx * ax + ry * ay;
        if (along > 0 && along < w.bLen[i] && Math.abs(rx * ay - ry * ax) < w.bW[i] + 14) sc[d] -= 60 * o.skill;
      }
    }
  }
  for (const c of w.cracks) for (let d = 0; d <= DIRS; d++) if (Math.abs(cx[d] - c.x) < c.w / 2 + 8 && Math.abs(cy[d] - c.y) < c.h / 2 + 8) sc[d] -= 25;
  // Nutzen: Kristalle und Items
  const lure = 0.6 + o.skill;
  for (let i = 0; i < w.gHigh; i++) {
    if (!w.gAlive[i] || w.gMag[i]) continue;
    const gx = w.gX[i], gy = w.gY[i];
    if ((gx - px) ** 2 + (gy - py) ** 2 > 380 * 380) continue;
    const v = Math.min(8, 1 + w.gVal[i] * 0.3);
    for (let d = 0; d <= DIRS; d++) sc[d] += (lure * v * 30) / (Math.hypot(cx[d] - gx, cy[d] - gy) + 20);
  }
  const lowHp = w.hp < w.stats.maxHp * 0.5;
  for (let i = 0; i < w.kHigh; i++) {
    if (!w.kAlive[i]) continue;
    const v = lowHp ? 40 : 15;
    for (let d = 0; d <= DIRS; d++) sc[d] += v / (Math.hypot(cx[d] - w.kX[i], cy[d] - w.kY[i]) + 30);
  }
  // Lift nach dem Boss: einsteigen, sobald keine Truhe mehr offen ist
  if (w.lift && w.lift.t >= 0 && o.skill > 0.4) for (let d = 0; d <= DIRS; d++) sc[d] += 40 / (Math.hypot(cx[d] - w.lift.x, cy[d] - w.lift.y) / 60 + 1);
  // Superchips und Grafikkarten einbauen: zum nächsten leeren Sockel
  if ((w.fab.chips || w.fab.gpus) && o.skill > 0.4) for (const s of w.fab.sockets) if (!s.node) {
    const dd = Math.hypot(s.x - px, s.y - py);
    if (dd < 600) for (let d = 0; d <= DIRS; d++) sc[d] += 24 / (Math.hypot(cx[d] - s.x, cy[d] - s.y) / 60 + 1);
  }
  if (w.relic && !w.relic.taken && o.skill > 0.6) for (let d = 0; d <= DIRS; d++) sc[d] += 6 / (Math.hypot(cx[d] - w.relic.x, cy[d] - w.relic.y) / 100 + 4);
  // Trägheit: letzte Richtung leicht bevorzugen, Anfänger mit Rauschen
  sc[lastPick] += 0.4;
  let best = DIRS, bs = -1e9;
  for (let d = 0; d <= DIRS; d++) { const v = sc[d] + (o.skill < 0.6 ? (Math.random() - 0.5) * (1 - o.skill) * 3 : 0); if (v > bs) { bs = v; best = d; } }
  lastPick = best;
  if (best === DIRS) { w.inX = 0; w.inY = 0; } else { const a = (best / DIRS) * Math.PI * 2; w.inX = Math.cos(a); w.inY = Math.sin(a); }
}

/** Bewertung einer Karte für den geübten Bot (Evolutionen und Fusionen anstreben) */
function score(w: World, o: Option, skill: number): number {
  if (skill < 0.5) return Math.random();
  switch (o.kind) {
    case 'fusion': return 100;
    case 'evo': return 90;
    case 'weapon': {
      const def = WEAPON_BY_ID[o.id];
      if (o.isNew) return w.weapons.length < 4 ? 40 : 15;
      return 30 + o.level * 2 + (def.evo && w.passives.some((p) => p.id === def.evo!.passive) ? 8 : 0);
    }
    case 'passive': {
      const wantsEvo = w.weapons.some((x) => x.def.evo?.passive === o.id);
      const base = ['overclock', 'pipeline', 'threads', 'broadband', 'psu', 'firewall'].includes(o.id) ? 28 : 18;
      return base + (wantsEvo ? 14 : 0) + (o.isNew ? 0 : 4);
    }
    default: return 1;
  }
}

export function botChoose(w: World, o: BotOpts): void {
  while (w.pendingLevels > 0) {
    w.pendingLevels--;
    const opts = rollOptions(w);
    let best = opts[0], bs = -1;
    for (const op of opts) { const s = score(w, op, o.skill); if (s > bs) { bs = s; best = op; } }
    applyOption(w, best);
  }
  while (w.pendingChest > 0) {
    w.pendingChest--;
    for (const op of rollChest(w)) applyOption(w, op);
  }
  if (w.pendingLift) {
    const b = rollBoons(w);
    descend(w, w.hp < w.stats.maxHp * 0.5 && b.includes('repair') ? 'repair' : b.includes('overclock') ? 'overclock' : b[0]);
  }
}
