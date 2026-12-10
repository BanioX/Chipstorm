/**
 * Schaden, Statuseffekte und ihre Wechselwirkungen.
 * Elemente: 1 Hitze (Brennen), 2 Kryo (Verlangsamen → Einfrieren), 3 Strom (Ketten, Ladung), 4 Virus (Stapel),
 * 5 Photon (Blenden), 6 Null (Verfall, Hinrichtung), 7 Luftstrom (Rückstoß, verteilt Brand).
 * Kombos: Kryo+Strom = Zerspringen, Hitze+Virus = Detonation, Brand+Luftstrom = Ausbreiten,
 * Kryo↔Hitze = Thermoschock, Photon↔Null = Eklipse, Strom+Virus = Netzwurm.
 */
import { FX } from './fx';
import { TYPE_BOSS, TYPE_PILLAR, SLOT_MISC, type World } from './world';
import { damageFormula } from './stats';
import { killEnemy } from './enemies';
import { ENEMIES } from '../data/enemies';

export const COMBO = { SHATTER: 1, DETONATE: 2, SPREAD: 3, THERMO: 4, ECLIPSE: 5, NETWORM: 6, EXECUTE: 7 } as const;
export const CRIT_MULT = 2;

function combo(w: World, e: number, kind: number): void {
  w.run.combos++;
  w.fx.push(FX.COMBO, w.eX[e], w.eY[e], kind);
}

/**
 * Treffer auf Gegner e. kx/ky = Richtung des Rückstoßes (wird normiert). critBonus addiert Krit-Chance.
 * Gibt den verursachten Schaden zurück (0 = kein Treffer, z. B. Geist durchsichtig).
 */
export function hitEnemy(w: World, e: number, base: number, elem: number, slot: number, knock: number, kx: number, ky: number, critChance: number): number {
  if (!w.eAlive[e]) return 0;
  if (w.eState[e] === 9) return 0; // durchsichtiger Geist
  const type = w.eType[e];
  const boss = type >= TYPE_BOSS && type < TYPE_PILLAR;
  const status = w.stats.status;
  let vuln = 1 + 0.05 * w.sShadowN[e] + (w.sBlindT[e] > 0 ? 0.1 : 0);
  // Schildträger: von vorn stark gedämpft
  if (type < TYPE_BOSS) {
    const def = ENEMIES[type];
    if (def.ai === 'shield' && w.eState[e] !== 3) {
      const fx = w.px - w.eX[e], fy = w.py - w.eY[e];
      if (fx * -kx + fy * -ky > 0) vuln *= Number(def.p?.front ?? 0.3);
    }
  }
  // Nahe Schildträger schützen Nachbarn ein wenig
  const crit = w.rng.next() < critChance;
  const armor = type < TYPE_BOSS ? ENEMIES[type].armor ?? 0 : 0;
  let dmg = damageFormula(base, crit, CRIT_MULT, vuln, armor);

  // --- Element anwenden + Kombos ---
  switch (elem) {
    case 1: { // Hitze
      if (w.sFrozenT[e] > 0 || w.sChill[e] >= 3) { dmg *= 1.8; w.sFrozenT[e] = 0; w.sChill[e] = 0; combo(w, e, COMBO.THERMO); }
      if (w.sVirusN[e] >= 3) {
        const stacks = w.sVirusN[e]; w.sVirusN[e] = 0;
        const r = 46 + stacks * 3;
        w.fx.push(FX.EXPLO, w.eX[e], w.eY[e], r, 4);
        combo(w, e, COMBO.DETONATE);
        detonate(w, w.eX[e], w.eY[e], r, (8 + base * 0.6 * stacks * 0.25) * status, e);
      }
      w.sBurnT[e] = 3 * status;
      w.sBurnDps[e] = Math.max(w.sBurnDps[e], base * 0.3 * status);
      break;
    }
    case 2: { // Kryo
      if (w.sBurnT[e] > 0) { dmg *= 1.5; w.sBurnT[e] = 0; combo(w, e, COMBO.THERMO); }
      w.sChill[e] += 1 * status; w.sSlowT[e] = 2.5;
      if (w.sChill[e] >= 5 && !boss) { w.sFrozenT[e] = 1.3 * status; w.sChill[e] = 0; }
      break;
    }
    case 3: { // Strom
      if (w.sFrozenT[e] > 0 || w.sChill[e] >= 3) {
        w.sFrozenT[e] = 0; w.sChill[e] = 0;
        combo(w, e, COMBO.SHATTER);
        w.fx.push(FX.SHATTER, w.eX[e], w.eY[e], 56);
        detonate(w, w.eX[e], w.eY[e], 56, (base * 1.5 + 6) * status, e);
      }
      if (w.sVirusN[e] >= 2) {
        // Netzwurm: Virus springt auf Nachbarn über
        const n = w.grid.query(w.eX[e], w.eY[e], 80);
        let spread = 0;
        for (let k = 0; k < n && spread < 3; k++) {
          const o = w.grid.out[k];
          if (o === e || !w.eAlive[o] || w.eType[o] === TYPE_PILLAR) continue;
          w.sVirusN[o] = Math.min(10, w.sVirusN[o] + Math.ceil(w.sVirusN[e] / 2)); w.sVirusT[o] = 4; w.sVirusDps[o] = Math.max(w.sVirusDps[o], w.sVirusDps[e]);
          w.fx.push(FX.LINE, w.eX[e], w.eY[e], w.eX[o], w.eY[o], 4, 0.15);
          spread++;
        }
        if (spread) combo(w, e, COMBO.NETWORM);
      }
      w.sShockT[e] = 2;
      break;
    }
    case 4: { // Virus
      w.sVirusN[e] = Math.min(10, w.sVirusN[e] + 1); w.sVirusT[e] = 4;
      w.sVirusDps[e] = Math.max(w.sVirusDps[e], (1 + base * 0.07) * status);
      break;
    }
    case 5: { // Photon
      if (w.sShadowN[e] >= 2) { dmg *= 1.6; w.sShadowN[e] = 0; if (!boss) w.sFrozenT[e] = Math.max(w.sFrozenT[e], 0.5); combo(w, e, COMBO.ECLIPSE); }
      w.sBlindT[e] = 3 * status;
      break;
    }
    case 6: { // Null
      if (w.sBlindT[e] > 0 && w.sShadowN[e] >= 2) { dmg *= 1.6; w.sBlindT[e] = 0; if (!boss) w.sFrozenT[e] = Math.max(w.sFrozenT[e], 0.5); combo(w, e, COMBO.ECLIPSE); }
      w.sShadowN[e] = Math.min(5, w.sShadowN[e] + 1); w.sShadowT[e] = 4;
      break;
    }
    case 7: { // Luftstrom
      knock *= 1.4;
      if (w.sBurnT[e] > 0) {
        const n = w.grid.query(w.eX[e], w.eY[e], 70);
        let spread = 0;
        for (let k = 0; k < n; k++) {
          const o = w.grid.out[k];
          if (o === e || !w.eAlive[o] || w.eType[o] === TYPE_PILLAR || w.sBurnT[o] > 0) continue;
          w.sBurnT[o] = 3; w.sBurnDps[o] = Math.max(w.sBurnDps[o], w.sBurnDps[e]); spread++;
        }
        if (spread) combo(w, e, COMBO.SPREAD);
      }
      break;
    }
  }

  w.eHp[e] -= dmg;
  w.eFlash[e] = 0.1;
  if (slot >= 0) w.creditDamage(slot, Math.min(dmg, w.eHp[e] + dmg));
  w.fx.push(FX.DMG, w.eX[e], w.eY[e] - w.eR[e], dmg, crit ? 1 : 0, elem);
  // Rückstoß
  if (knock > 0 && !boss && type !== TYPE_PILLAR) {
    const l = Math.hypot(kx, ky) || 1;
    const mass = type < TYPE_BOSS ? ENEMIES[type].mass : 1;
    const k = knock * 60 * (1 - mass) * (w.eElite[e] ? 0.4 : 1);
    w.eKX[e] += (kx / l) * k; w.eKY[e] += (ky / l) * k;
  }
  if (boss) {
    w.fx.push(FX.SOUND, 0, 0, 11, 1); // bossHit wird in der Darstellung gedrosselt
    if (dmg > w.eMax[e] * 0.004) w.fx.push(FX.SHAKE, 0, 0, 0.5, 1);
  }
  // Null: Hinrichtung schwacher Gegner
  if (elem === 6 && !boss && w.eHp[e] > 0 && w.eHp[e] < w.eMax[e] * 0.08) { w.eHp[e] = 0; combo(w, e, COMBO.EXECUTE); }
  if (w.eHp[e] <= 0) killEnemy(w, e, slot, true);
  return dmg;
}

/** Flächenschaden der Kombos (ohne neue Kombos auszulösen) */
function detonate(w: World, x: number, y: number, r: number, dmg: number, skip: number): void {
  const n = w.grid.query(x, y, r + 20);
  for (let k = 0; k < n; k++) {
    const o = w.grid.out[k];
    if (o === skip || !w.eAlive[o]) continue;
    const dx = w.eX[o] - x, dy = w.eY[o] - y;
    if (dx * dx + dy * dy > (r + w.eR[o]) ** 2) continue;
    hitEnemy(w, o, dmg, 0, SLOT_MISC, 1, dx, dy, 0);
  }
}

/** Statuseffekte über die Zeit: Brand- und Virusschaden, Abklingen */
export function tickStatuses(w: World, dt: number): void {
  for (let e = 0; e < w.eHigh; e++) {
    if (!w.eAlive[e]) continue;
    let dot = 0;
    if (w.sBurnT[e] > 0) { w.sBurnT[e] -= dt; dot += w.sBurnDps[e]; if (w.sBurnT[e] <= 0) w.sBurnDps[e] = 0; }
    if (w.sVirusT[e] > 0) { w.sVirusT[e] -= dt; dot += w.sVirusDps[e] * w.sVirusN[e]; if (w.sVirusT[e] <= 0) { w.sVirusN[e] = 0; w.sVirusDps[e] = 0; } }
    if (w.sSlowT[e] > 0) { w.sSlowT[e] -= dt; if (w.sSlowT[e] <= 0) w.sChill[e] = 0; }
    if (w.sFrozenT[e] > 0) w.sFrozenT[e] -= dt;
    if (w.sBlindT[e] > 0) w.sBlindT[e] -= dt;
    if (w.sShadowT[e] > 0) { w.sShadowT[e] -= dt; if (w.sShadowT[e] <= 0) w.sShadowN[e] = 0; }
    if (w.sShockT[e] > 0) w.sShockT[e] -= dt;
    if (w.eFlash[e] > 0) w.eFlash[e] -= dt;
    if (dot > 0) {
      const d = dot * dt;
      w.eHp[e] -= d;
      w.sDotAcc[e] += d;
      w.creditDamage(SLOT_MISC, d);
      w.sDotT[e] -= dt;
      if (w.sDotT[e] <= 0) {
        w.sDotT[e] = 0.5;
        if (w.sDotAcc[e] >= 1) w.fx.push(FX.DMG, w.eX[e], w.eY[e] - w.eR[e], w.sDotAcc[e], 2, w.sBurnT[e] > 0 ? 1 : 4);
        w.sDotAcc[e] = 0;
      }
      if (w.eHp[e] <= 0) killEnemy(w, e, SLOT_MISC, true);
    }
  }
}
