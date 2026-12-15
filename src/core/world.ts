/**
 * Spielwelt eines Laufs – reine Logik ohne Phaser/DOM. Alle Massen-Objekte liegen in Typed Arrays (SoA)
 * mit Freilisten (Object-Pooling); im Spielablauf wird nichts alloziert. Die Darstellung liest diese Arrays
 * und den Ereignis-Puffer `fx`. Die Balance-Simulation (scripts/sim.ts) nutzt genau diesen Kern.
 */
import { Rng } from './rng';
import { SpatialGrid } from './spatial';
import { FxQueue, FX, soundId } from './fx';
import { spriteId } from './sprites';
import { computeStats, weaponStats, xpNeed, type OwnedPassive } from './stats';
import type { CharacterDef, Stats, StageDef, WeaponDef, WeaponStats } from './types';
import { CHAR_BY_ID } from '../data/characters';
import { STAGE_BY_ID, HARD, BOSS_TIMES } from '../data/stages';
import { WEAPON_BY_ID, MAX_WEAPONS } from '../data/weapons';
import { RELIC_BY_ID, ITEMS, ITEM_VALUES, RELIC_DISTANCE } from '../data/relics';
import { BASE_CHARGES, RELIC_CHARGES } from '../data/shop';
import { updateWeapons, updateProjectiles, refreshWeapon } from './weapons';
import { updateEnemies, spawnEnemy, killEnemy } from './enemies';
import { updateBosses, type BossState } from './boss';
import { updateDirector } from './director';
import { tickStatuses, hitEnemy } from './status';
import { freshFab, fabPick, updateFab, type FabState } from './fab';
import { FAB } from '../data/fab';
import { updateLift, type LiftState } from './lift';
import { inTrench, LOWER } from '../data/lift';

export const E_CAP = 1000, P_CAP = 1600, Q_CAP = 700, G_CAP = 400, K_CAP = 96, H_CAP = 64, B_CAP = 24, SLOTS = 9;
/** eType-Kodierung: 0..999 normale Gegner, 1000+ Bosse, 2000 Datensäule */
export const TYPE_BOSS = 1000, TYPE_PILLAR = 2000;
/** Waffen-Slot für Schaden ohne Waffe (Bombe, Kombos, Explosionen) */
export const SLOT_MISC = 6, SLOT_ALLY = 7, SLOT_FAB = 8;
export const ELEM_IDX: Record<string, number> = { none: 0, fire: 1, ice: 2, volt: 3, virus: 4, light: 5, shadow: 6, wind: 7 };
export const ITEM_IDX: Record<string, number> = Object.fromEntries(ITEMS.map((it, i) => [it.id, i]));
export const PLAYER = { speed: 92, radius: 7, magnet: 46, invuln: 0.45, pickup: 12 };
/** Not-Akku: Unverwundbarkeit (s), Gegner eingefroren (s), Schaden an Bossen (Anteil am Höchstleben) */
export const REVIVE = { invuln: 3.5, freeze: 2.5, boss: 0.1 };

export interface WeaponInst { def: WeaponDef; level: number; timer: number; st: WeaponStats; slot: number; ang: number; alt: number; }
export interface RunConfig {
  char: string; stage: string; hard: boolean; seed: number;
  shop: Record<string, number>;
  /** gefundene Relikte (IDs) */
  relics: string[];
  unlockedWeapons: string[]; unlockedPassives: string[];
  /** auffindbares Relikt in diesem Lauf (oder null) */
  relicToFind: string | null;
}
export interface RunStats {
  kills: number; elites: number; bosses: number; gold: number; level: number; time: number; items: number; chests: number;
  combos: number; evolutions: string[]; fusions: string[]; damage: Record<string, number>; damageTotal: number;
  firstHit: number; maxed: number; revived: number; relic: string | null; enemiesSeen: Set<string>; weaponsSeen: Set<string>;
}

export class World {
  readonly cfg: RunConfig; readonly rng: Rng; readonly stage: StageDef; readonly char: CharacterDef;
  readonly fx = new FxQueue(4096);
  readonly hard: typeof HARD;
  time = 0; over = false; won = false; wonAt = -1;
  /** Bildschirmgröße in Weltpixeln (setzt die Darstellung) */
  viewW = 640; viewH = 360;
  freezeT = 0; targetRange = 420;

  // ---------- Spieler ----------
  px = 0; py = 0; moveX = 0; moveY = 0; faceX = 1; faceY = 0; inX = 0; inY = 0;
  hp = 100; level = 1; xp = 0; need = xpNeed(1); invuln = 0; stats!: Stats; revives = 0;
  weapons: WeaponInst[] = []; passives: OwnedPassive[] = [];
  charges = { reroll: 0, skip: 0, banish: 0 }; banished = new Set<string>();
  pendingLevels = 0; pendingChest = 0; chestBoss = false;
  regenAcc = 0; portalCd = 0; crackAcc = 0; pulseT = 60; healFlash = 0;
  dead = false;
  run: RunStats;
  /** Fertigung: Chips → Superchip → Grafikkarte, Sockel und Rechenknoten (core/fab.ts) */
  fab: FabState = freshFab();
  /** Lift nach dem Boss (core/lift.ts), Etage (0 = oben), Kraft aus Wartungen im Lift */
  lift: LiftState | null = null; floorLevel = 0; pendingLift = false; liftMight = 0; inTrench = false;

  // ---------- Gegner (SoA) ----------
  readonly eAlive = new Uint8Array(E_CAP); readonly eType = new Int16Array(E_CAP);
  readonly eX = new Float32Array(E_CAP); readonly eY = new Float32Array(E_CAP);
  readonly eKX = new Float32Array(E_CAP); readonly eKY = new Float32Array(E_CAP);
  readonly eHp = new Float32Array(E_CAP); readonly eMax = new Float32Array(E_CAP);
  readonly eSpd = new Float32Array(E_CAP); readonly eDmg = new Float32Array(E_CAP); readonly eR = new Float32Array(E_CAP);
  readonly eScale = new Float32Array(E_CAP); readonly eElite = new Uint8Array(E_CAP); readonly eFace = new Int8Array(E_CAP);
  readonly eT1 = new Float32Array(E_CAP); readonly eT2 = new Float32Array(E_CAP); readonly eT3 = new Float32Array(E_CAP);
  readonly eState = new Uint8Array(E_CAP); readonly eFlash = new Float32Array(E_CAP); readonly eForm = new Uint8Array(E_CAP);
  readonly eXp = new Float32Array(E_CAP); readonly eChest = new Uint8Array(E_CAP); readonly eSpawnT = new Float32Array(E_CAP);
  readonly eHitCd = new Float32Array(E_CAP * SLOTS);
  // Status
  readonly sBurnT = new Float32Array(E_CAP); readonly sBurnDps = new Float32Array(E_CAP);
  readonly sChill = new Float32Array(E_CAP); readonly sSlowT = new Float32Array(E_CAP); readonly sFrozenT = new Float32Array(E_CAP);
  readonly sVirusN = new Float32Array(E_CAP); readonly sVirusT = new Float32Array(E_CAP); readonly sVirusDps = new Float32Array(E_CAP);
  readonly sBlindT = new Float32Array(E_CAP); readonly sShadowN = new Float32Array(E_CAP); readonly sShadowT = new Float32Array(E_CAP);
  readonly sShockT = new Float32Array(E_CAP); readonly sDotAcc = new Float32Array(E_CAP); readonly sDotT = new Float32Array(E_CAP);
  eHigh = 0; eCount = 0; readonly eFree = new Int32Array(E_CAP); eFreeN = 0;
  readonly grid = new SpatialGrid(E_CAP, 40, 90);

  // ---------- Spieler-Geschosse ----------
  readonly pAlive = new Uint8Array(P_CAP); readonly pSlot = new Int8Array(P_CAP); readonly pMotion = new Uint8Array(P_CAP);
  readonly pX = new Float32Array(P_CAP); readonly pY = new Float32Array(P_CAP); readonly pVX = new Float32Array(P_CAP); readonly pVY = new Float32Array(P_CAP);
  readonly pLife = new Float32Array(P_CAP); readonly pMax = new Float32Array(P_CAP); readonly pDmg = new Float32Array(P_CAP);
  readonly pR = new Float32Array(P_CAP); readonly pPierce = new Int16Array(P_CAP); readonly pElem = new Uint8Array(P_CAP);
  readonly pKnock = new Float32Array(P_CAP); readonly pA = new Float32Array(P_CAP); readonly pB = new Float32Array(P_CAP);
  readonly pC = new Float32Array(P_CAP); readonly pD = new Float32Array(P_CAP); readonly pTick = new Float32Array(P_CAP);
  readonly pEvery = new Float32Array(P_CAP); readonly pLast = new Int32Array(P_CAP * 4); readonly pSprite = new Uint16Array(P_CAP);
  readonly pScale = new Float32Array(P_CAP); readonly pRot = new Float32Array(P_CAP); readonly pCrit = new Float32Array(P_CAP);
  readonly pFlag = new Uint8Array(P_CAP); readonly pE = new Float32Array(P_CAP);
  pHigh = 0; pCount = 0; readonly pFree = new Int32Array(P_CAP); pFreeN = 0;

  // ---------- Gegner-Geschosse ----------
  readonly qAlive = new Uint8Array(Q_CAP); readonly qX = new Float32Array(Q_CAP); readonly qY = new Float32Array(Q_CAP);
  readonly qVX = new Float32Array(Q_CAP); readonly qVY = new Float32Array(Q_CAP); readonly qR = new Float32Array(Q_CAP);
  readonly qDmg = new Float32Array(Q_CAP); readonly qLife = new Float32Array(Q_CAP); readonly qSprite = new Uint16Array(Q_CAP);
  readonly qEff = new Uint8Array(Q_CAP);
  qHigh = 0; qCount = 0;

  // ---------- Kristalle ----------
  readonly gAlive = new Uint8Array(G_CAP); readonly gX = new Float32Array(G_CAP); readonly gY = new Float32Array(G_CAP);
  readonly gVal = new Float32Array(G_CAP); readonly gMag = new Uint8Array(G_CAP); readonly gV = new Float32Array(G_CAP);
  gHigh = 0; gCount = 0; mergeT = 0;

  // ---------- Items ----------
  readonly kAlive = new Uint8Array(K_CAP); readonly kX = new Float32Array(K_CAP); readonly kY = new Float32Array(K_CAP);
  readonly kType = new Uint8Array(K_CAP); readonly kT = new Float32Array(K_CAP); readonly kMag = new Uint8Array(K_CAP);
  kHigh = 0;

  // ---------- Gefahrenzonen der Bosse (Einschläge) und Strahlen ----------
  readonly hAlive = new Uint8Array(H_CAP); readonly hX = new Float32Array(H_CAP); readonly hY = new Float32Array(H_CAP);
  readonly hR = new Float32Array(H_CAP); readonly hT = new Float32Array(H_CAP); readonly hDur = new Float32Array(H_CAP); readonly hDmg = new Float32Array(H_CAP);
  readonly bAlive = new Uint8Array(B_CAP); readonly bE = new Int32Array(B_CAP); readonly bAng = new Float32Array(B_CAP);
  readonly bLen = new Float32Array(B_CAP); readonly bW = new Float32Array(B_CAP); readonly bTele = new Float32Array(B_CAP);
  readonly bTeleMax = new Float32Array(B_CAP); readonly bT = new Float32Array(B_CAP); readonly bSweep = new Float32Array(B_CAP); readonly bDmg = new Float32Array(B_CAP);
  /** Anstürme (Hund, Boss): Warnlinie */
  readonly dashTele: { e: number; x: number; y: number; t: number }[] = [];

  bosses: BossState[] = [];
  bossSpawned = [false, false, false];
  bossWarned = [false, false, false];
  nextEvent = 0; spawnAcc = 0;

  // ---------- Stage-Besonderheiten ----------
  relic: { id: string; x: number; y: number; taken: boolean } | null = null;
  readonly cracks: { x: number; y: number; w: number; h: number }[] = [];
  readonly portals: { x: number; y: number; vx: number; vy: number; pair: number }[] = [];
  pillarCount = 0; featureT = 0;

  constructor(cfg: RunConfig) {
    this.cfg = cfg;
    this.rng = new Rng(cfg.seed);
    this.stage = STAGE_BY_ID[cfg.stage] ?? STAGE_BY_ID.hall;
    this.char = CHAR_BY_ID[cfg.char] ?? CHAR_BY_ID.bit;
    this.hard = cfg.hard ? HARD : { hp: 1, dmg: 1, speed: 1, rate: 1, gold: 1, xp: 1 };
    this.run = { kills: 0, elites: 0, bosses: 0, gold: 0, level: 1, time: 0, items: 0, chests: 0, combos: 0, evolutions: [], fusions: [],
      damage: {}, damageTotal: 0, firstHit: -1, maxed: 0, revived: 0, relic: null, enemiesSeen: new Set(), weaponsSeen: new Set() };
    for (let i = E_CAP - 1; i >= 0; i--) this.eFree[this.eFreeN++] = i;
    for (let i = P_CAP - 1; i >= 0; i--) this.pFree[this.pFreeN++] = i;
    this.recalc();
    this.hp = this.stats.maxHp;
    this.revives = Math.round(this.stats.revive) + (this.hasRelic('revive') ? 1 : 0);
    const sh = cfg.shop;
    this.charges.skip = BASE_CHARGES.skip + (sh.s_skip ?? 0);
    this.charges.reroll = (this.hasRelic('reroll') ? RELIC_CHARGES.reroll : BASE_CHARGES.reroll) + (this.hasRelic('reroll') ? sh.s_reroll ?? 0 : 0);
    this.charges.banish = (this.hasRelic('banish') ? RELIC_CHARGES.banish : BASE_CHARGES.banish) + (this.hasRelic('banish') ? sh.s_banish ?? 0 : 0);
    this.addWeapon(this.char.weapon);
    if (this.stage.feature === 'fog') this.targetRange = 230;
    if (cfg.relicToFind) {
      const a = this.rng.range(0, Math.PI * 2), d = this.rng.range(RELIC_DISTANCE[0], RELIC_DISTANCE[1]);
      this.relic = { id: cfg.relicToFind, x: Math.cos(a) * d, y: Math.sin(a) * d, taken: false };
    }
  }

  /** Besitzt der Spieler ein Relikt mit diesem Effekt? */
  hasRelic(effect: string): boolean {
    for (const id of this.cfg.relics) if (RELIC_BY_ID[id]?.effect === effect) return true;
    return false;
  }

  recalc(): void {
    const oldMax = this.stats?.maxHp ?? 0;
    this.stats = computeStats(this.char, this.level, this.passives, this.cfg.shop);
    this.stats.might += (this.fab?.gpuInstalled ?? 0) * FAB.gpu.might + (this.liftMight ?? 0);
    if (oldMax && this.stats.maxHp > oldMax) this.hp += this.stats.maxHp - oldMax;
    this.hp = Math.min(this.hp, this.stats.maxHp);
    for (const w of this.weapons) { w.st = weaponStats(w.def, w.level, this.stats); refreshWeapon(this, w); }
  }

  addWeapon(id: string): WeaponInst | null {
    const def = WEAPON_BY_ID[id];
    if (!def || this.weapons.length >= MAX_WEAPONS) return null;
    const used = new Set(this.weapons.map((w) => w.slot));
    let slot = 0; while (used.has(slot)) slot++;
    const inst: WeaponInst = { def, level: 1, timer: 0.4, st: weaponStats(def, 1, this.stats), slot, ang: 0, alt: 0 };
    this.weapons.push(inst);
    this.run.weaponsSeen.add(id);
    refreshWeapon(this, inst);
    return inst;
  }

  /** Waffe ersetzen (Evolution/Fusion): gleicher Slot, Stufe 1 der neuen Waffe */
  replaceWeapon(inst: WeaponInst, into: string): void {
    const def = WEAPON_BY_ID[into];
    this.killSlotProjectiles(inst.slot);
    inst.def = def; inst.level = 1; inst.timer = 0.2; inst.st = weaponStats(def, 1, this.stats);
    this.run.weaponsSeen.add(into);
    refreshWeapon(this, inst);
  }

  removeWeapon(inst: WeaponInst): void {
    this.killSlotProjectiles(inst.slot);
    this.weapons = this.weapons.filter((w) => w !== inst);
  }

  killSlotProjectiles(slot: number): void {
    for (let i = 0; i < this.pHigh; i++) if (this.pAlive[i] && this.pSlot[i] === slot) this.freeProj(i);
  }

  // ---------- Pools ----------
  allocEnemy(): number {
    if (this.eFreeN === 0) return -1;
    const i = this.eFree[--this.eFreeN];
    if (i >= this.eHigh) this.eHigh = i + 1;
    this.eCount++;
    return i;
  }
  freeEnemy(i: number): void {
    if (!this.eAlive[i]) return;
    this.eAlive[i] = 0; this.eCount--; this.eFree[this.eFreeN++] = i;
  }
  allocProj(): number {
    if (this.pFreeN === 0) return -1;
    const i = this.pFree[--this.pFreeN];
    if (i >= this.pHigh) this.pHigh = i + 1;
    this.pCount++;
    this.pAlive[i] = 1;
    this.pLast[i * 4] = this.pLast[i * 4 + 1] = this.pLast[i * 4 + 2] = this.pLast[i * 4 + 3] = -1;
    this.pFlag[i] = 0; this.pTick[i] = 0; this.pA[i] = this.pB[i] = this.pC[i] = this.pD[i] = this.pE[i] = 0; this.pScale[i] = 1; this.pRot[i] = 0;
    return i;
  }
  freeProj(i: number): void {
    if (!this.pAlive[i]) return;
    this.pAlive[i] = 0; this.pCount--; this.pFree[this.pFreeN++] = i;
  }
  spawnEnemyShot(x: number, y: number, vx: number, vy: number, dmg: number, sprite: number, r = 4, eff = 0, life = 5): void {
    for (let k = 0; k < Q_CAP; k++) {
      const i = (this.qHigh + k) % Q_CAP;
      if (this.qAlive[i]) continue;
      this.qAlive[i] = 1; this.qX[i] = x; this.qY[i] = y; this.qVX[i] = vx; this.qVY[i] = vy; this.qR[i] = r;
      this.qDmg[i] = dmg * this.hard.dmg; this.qLife[i] = life; this.qSprite[i] = sprite; this.qEff[i] = eff;
      this.qHigh = (i + 1) % Q_CAP; this.qCount++;
      return;
    }
  }
  spawnGem(x: number, y: number, val: number): void {
    val *= this.hard.xp;
    if (this.gCount >= G_CAP - 4) {
      // Pool voll: Wert auf den nächstgelegenen Kristall addieren statt neu anlegen
      let best = -1, bd = 1e12;
      for (let i = 0; i < this.gHigh; i++) if (this.gAlive[i]) { const d = (this.gX[i] - x) ** 2 + (this.gY[i] - y) ** 2; if (d < bd) { bd = d; best = i; } }
      if (best >= 0) this.gVal[best] += val;
      return;
    }
    for (let i = 0; i < G_CAP; i++) {
      if (this.gAlive[i]) continue;
      this.gAlive[i] = 1; this.gX[i] = x; this.gY[i] = y; this.gVal[i] = val; this.gMag[i] = 0; this.gV[i] = 0;
      if (i >= this.gHigh) this.gHigh = i + 1;
      this.gCount++;
      return;
    }
  }
  spawnItem(x: number, y: number, type: number): void {
    for (let i = 0; i < K_CAP; i++) {
      if (this.kAlive[i]) continue;
      this.kAlive[i] = 1; this.kX[i] = x; this.kY[i] = y; this.kType[i] = type; this.kT[i] = 0; this.kMag[i] = 0;
      if (i >= this.kHigh) this.kHigh = i + 1;
      return;
    }
  }
  addHazard(x: number, y: number, r: number, delay: number, dmg: number): void {
    for (let i = 0; i < H_CAP; i++) {
      if (this.hAlive[i]) continue;
      this.hAlive[i] = 1; this.hX[i] = x; this.hY[i] = y; this.hR[i] = r; this.hT[i] = delay; this.hDur[i] = delay; this.hDmg[i] = dmg * this.hard.dmg;
      return;
    }
  }
  addBeam(e: number, ang: number, len: number, width: number, tele: number, time: number, sweep: number, dmg: number): void {
    for (let i = 0; i < B_CAP; i++) {
      if (this.bAlive[i]) continue;
      this.bAlive[i] = 1; this.bE[i] = e; this.bAng[i] = ang; this.bLen[i] = len; this.bW[i] = width; this.bTele[i] = tele; this.bTeleMax[i] = tele;
      this.bT[i] = time; this.bSweep[i] = sweep; this.bDmg[i] = dmg * this.hard.dmg;
      return;
    }
  }
  sound(name: string, pitch = 1): void { this.fx.push(FX.SOUND, 0, 0, soundId(name), pitch); }

  // ---------- Spieler ----------
  hurt(amount: number, srcX = this.px, srcY = this.py): void {
    if (this.invuln > 0 || this.dead || this.won) return;
    const dmg = Math.max(1, amount - this.stats.armor);
    this.hp -= dmg;
    this.invuln = PLAYER.invuln;
    if (this.run.firstHit < 0) this.run.firstHit = this.time;
    this.fx.push(FX.HURT, this.px, this.py, dmg, srcX, srcY);
    this.sound('hurt');
    if (this.hp <= 0) {
      if (this.revives > 0) {
        this.revive();
      } else { this.hp = 0; this.dead = true; this.over = true; this.sound('death'); }
    }
  }
  /**
   * Not-Akku: volles Leben, kurze Unverwundbarkeit, alles auf dem Bildschirm wird gelöscht (Bosse nehmen 10 %),
   * gegnerische Schüsse verschwinden, Gegner frieren kurz ein. So bleibt nach der Rettung wirklich Luft.
   */
  revive(): void {
    this.revives--; this.run.revived++;
    this.hp = this.stats.maxHp; this.invuln = REVIVE.invuln;
    this.freezeT = Math.max(this.freezeT, REVIVE.freeze);
    const hw = this.viewW / 2 + 40, hh = this.viewH / 2 + 40;
    for (let e = 0; e < this.eHigh; e++) {
      if (!this.eAlive[e] || this.eType[e] === TYPE_PILLAR) continue;
      if (Math.abs(this.eX[e] - this.px) > hw || Math.abs(this.eY[e] - this.py) > hh) continue;
      if (this.eType[e] >= TYPE_BOSS) hitEnemy(this, e, this.eMax[e] * REVIVE.boss, 0, SLOT_MISC, 0, 0, 0, 0);
      else hitEnemy(this, e, this.eHp[e] + 1, 0, SLOT_MISC, 0, 0, 0, 0);
    }
    for (let i = 0; i < Q_CAP; i++) if (this.qAlive[i]) { this.qAlive[i] = 0; this.qCount--; }
    for (let i = 0; i < B_CAP; i++) this.bAlive[i] = 0;
    this.fx.push(FX.BOMB, this.px, this.py, 2);
    this.fx.push(FX.SHAKE, 0, 0, 12);
    this.sound('relic'); this.sound('bomb');
  }
  heal(v: number): void {
    const before = this.hp;
    this.hp = Math.min(this.stats.maxHp, this.hp + v);
    if (this.hp - before >= 1) this.fx.push(FX.HEAL, this.px, this.py, this.hp - before);
  }
  gainXp(v: number): void {
    this.xp += v * this.stats.growth;
    while (this.xp >= this.need) {
      this.xp -= this.need; this.level++; this.need = xpNeed(this.level); this.pendingLevels++;
      this.run.level = this.level;
      this.recalc();
    }
  }
  addGold(v: number): void { this.run.gold += v * this.stats.greed * this.hard.gold; }

  /** Flächenschaden um einen Punkt (Explosionen, Bombe, Kombos) */
  blast(x: number, y: number, r: number, dmg: number, elem: number, slot = SLOT_MISC): void {
    const n = this.grid.query(x, y, r + 30);
    for (let k = 0; k < n; k++) {
      const e = this.grid.out[k];
      if (!this.eAlive[e]) continue;
      const dx = this.eX[e] - x, dy = this.eY[e] - y;
      if (dx * dx + dy * dy > (r + this.eR[e]) ** 2) continue;
      hitEnemy(this, e, dmg, elem, slot, 1.5, dx, dy, 0);
    }
    this.fx.push(FX.EXPLO, x, y, r, elem);
  }

  /** Ein Simulationsschritt */
  update(dt: number): void {
    if (this.over) return;
    this.time += dt;
    this.run.time = this.time;
    if (this.won) { if (this.time - this.wonAt > 2.5) this.over = true; return; }
    const st = this.stats;
    // --- Bewegung ---
    let mx = this.inX, my = this.inY;
    const ml = Math.hypot(mx, my);
    if (ml > 1) { mx /= ml; my /= ml; }
    this.inTrench = inTrench(this.floorLevel, this.px, this.py);
    const spd = PLAYER.speed * st.move * (this.slowT > 0 ? 0.7 : 1) * (this.inTrench ? LOWER.slow : 1);
    this.moveX = mx * spd; this.moveY = my * spd;
    this.px += this.moveX * dt; this.py += this.moveY * dt;
    if (ml > 0.15) { this.faceX = mx / Math.max(ml, 1e-6); this.faceY = my / Math.max(ml, 1e-6); const l = Math.hypot(this.faceX, this.faceY); this.faceX /= l; this.faceY /= l; }
    if (this.invuln > 0) this.invuln -= dt;
    if (this.freezeT > 0) this.freezeT -= dt;
    // Regeneration
    if (st.regen > 0) { this.regenAcc += st.regen * dt; if (this.regenAcc >= 1) { this.heal(Math.floor(this.regenAcc)); this.regenAcc -= Math.floor(this.regenAcc); } }
    // Magnetkern-Relikt: alle 60 s Sog
    if (this.hasRelicCached) { this.pulseT -= dt; if (this.pulseT <= 0) { this.pulseT = 60; this.magnetAll(); } }

    updateDirector(this, dt);
    updateEnemies(this, dt);
    this.grid.build(this.px, this.py, this.eAlive, this.eX, this.eY, this.eHigh);
    updateBosses(this, dt);
    updateWeapons(this, dt);
    updateProjectiles(this, dt);
    this.updateEnemyShots(dt);
    this.updateHazards(dt);
    this.contactDamage();
    tickStatuses(this, dt);
    this.updateGems(dt);
    updateFab(this, dt);
    updateLift(this, dt);
    this.updateItems(dt);
    this.updateFeature(dt);
    this.recycle();
  }
  private hasRelicCachedV: boolean | null = null;
  get hasRelicCached(): boolean { if (this.hasRelicCachedV === null) this.hasRelicCachedV = this.hasRelic('pulse'); return this.hasRelicCachedV; }

  magnetAll(): void {
    for (let i = 0; i < this.gHigh; i++) if (this.gAlive[i]) this.gMag[i] = 1;
    this.fx.push(FX.PICKUP, this.px, this.py, ITEM_IDX.magnet);
    this.sound('magnet');
  }

  private contactDamage(): void {
    if (this.invuln > 0) return;
    const n = this.grid.query(this.px, this.py, 60);
    let worst = 0, sx = 0, sy = 0;
    for (let k = 0; k < n; k++) {
      const e = this.grid.out[k];
      if (!this.eAlive[e] || this.eType[e] === TYPE_PILLAR) continue;
      if (this.eState[e] === 9) continue; // durchsichtiger Geist
      const dx = this.eX[e] - this.px, dy = this.eY[e] - this.py, r = this.eR[e] + PLAYER.radius;
      if (dx * dx + dy * dy < r * r) {
        let d = this.eDmg[e] * (this.sBlindT[e] > 0 ? 0.7 : 1);
        if (this.freezeT > 0 || this.sFrozenT[e] > 0) d = 0;
        if (d > worst) { worst = d; sx = this.eX[e]; sy = this.eY[e]; }
      }
    }
    if (worst > 0) this.hurt(worst, sx, sy);
  }

  clearEnemyShots(): void { for (let i = 0; i < Q_CAP; i++) if (this.qAlive[i]) { this.qAlive[i] = 0; this.qCount--; } for (let i = 0; i < B_CAP; i++) this.bAlive[i] = 0; for (let i = 0; i < H_CAP; i++) this.hAlive[i] = 0; }
  private updateEnemyShots(dt: number): void {
    const frozen = this.freezeT > 0;
    for (let i = 0; i < Q_CAP; i++) {
      if (!this.qAlive[i]) continue;
      if (!frozen) { this.qX[i] += this.qVX[i] * dt; this.qY[i] += this.qVY[i] * dt; this.qLife[i] -= dt; }
      if (this.qLife[i] <= 0) { this.qAlive[i] = 0; this.qCount--; continue; }
      const dx = this.qX[i] - this.px, dy = this.qY[i] - this.py, r = this.qR[i] + PLAYER.radius - 2;
      if (dx * dx + dy * dy < r * r) {
        this.hurt(this.qDmg[i], this.qX[i], this.qY[i]);
        if (this.qEff[i] === 2) this.slowT = 1.5;
        this.qAlive[i] = 0; this.qCount--;
      }
    }
    if (this.slowT > 0) this.slowT -= dt;
  }
  slowT = 0;

  private updateHazards(dt: number): void {
    for (let i = 0; i < H_CAP; i++) {
      if (!this.hAlive[i]) continue;
      this.hT[i] -= dt;
      if (this.hT[i] <= 0) {
        const dx = this.hX[i] - this.px, dy = this.hY[i] - this.py;
        if (dx * dx + dy * dy < (this.hR[i] + PLAYER.radius) ** 2) this.hurt(this.hDmg[i], this.hX[i], this.hY[i]);
        this.fx.push(FX.EXPLO, this.hX[i], this.hY[i], this.hR[i], 8);
        this.sound('explosion', 0.8);
        this.hAlive[i] = 0;
      }
    }
    for (let i = 0; i < B_CAP; i++) {
      if (!this.bAlive[i]) continue;
      const e = this.bE[i];
      if (e < 0 || !this.eAlive[e]) { this.bAlive[i] = 0; continue; }
      if (this.bTele[i] > 0) { this.bTele[i] -= dt; continue; }
      this.bAng[i] += this.bSweep[i] * dt;
      this.bT[i] -= dt;
      if (this.bT[i] <= 0) { this.bAlive[i] = 0; continue; }
      const ox = this.eX[e], oy = this.eY[e], ex = ox + Math.cos(this.bAng[i]) * this.bLen[i], ey = oy + Math.sin(this.bAng[i]) * this.bLen[i];
      if (distToSeg(this.px, this.py, ox, oy, ex, ey) < this.bW[i] / 2 + PLAYER.radius - 2) this.hurt(this.bDmg[i], ox, oy);
    }
  }

  private updateGems(dt: number): void {
    const mr = PLAYER.magnet * this.stats.magnet, mr2 = mr * mr;
    this.mergeT -= dt;
    const doMerge = this.mergeT <= 0;
    if (doMerge) this.mergeT = 0.75;
    let anchor = -1, merged = 0;
    const far2 = 620 * 620;
    for (let i = 0; i < this.gHigh; i++) {
      if (!this.gAlive[i]) continue;
      const dx = this.px - this.gX[i], dy = this.py - this.gY[i], d2 = dx * dx + dy * dy;
      if (this.gMag[i] || d2 < mr2) {
        this.gMag[i] = 1;
        this.gV[i] = Math.min(600, this.gV[i] + 900 * dt);
        const d = Math.sqrt(d2) || 1, step = Math.min(d, this.gV[i] * dt);
        this.gX[i] += (dx / d) * step; this.gY[i] += (dy / d) * step;
        if (d < PLAYER.pickup) {
          this.gainXp(this.gVal[i]);
          fabPick(this, this.gVal[i]);
          this.fx.push(FX.PICKUP, this.gX[i], this.gY[i], -1, this.gVal[i]);
          this.sound('gem', 1 + Math.min(0.6, this.gVal[i] / 60));
          this.gAlive[i] = 0; this.gCount--;
        }
      } else if (doMerge && d2 > far2) {
        // Weit entfernte Kristalle zu einem großen zusammenfassen
        if (anchor < 0) anchor = i;
        else { this.gVal[anchor] += this.gVal[i]; this.gAlive[i] = 0; this.gCount--; merged++; }
      }
    }
    // Sammelkristall in Sichtweite legen (in seiner alten Richtung), damit er erreichbar bleibt
    if (anchor >= 0 && merged > 0) {
      const dx = this.gX[anchor] - this.px, dy = this.gY[anchor] - this.py, d = Math.hypot(dx, dy) || 1;
      const r = Math.min(this.viewW, this.viewH) * 0.42;
      this.gX[anchor] = this.px + (dx / d) * r; this.gY[anchor] = this.py + (dy / d) * r;
    }
  }

  private updateItems(dt: number): void {
    for (let i = 0; i < this.kHigh; i++) {
      if (!this.kAlive[i]) continue;
      this.kT[i] += dt;
      const dx = this.px - this.kX[i], dy = this.py - this.kY[i], d = Math.hypot(dx, dy);
      const type = ITEMS[this.kType[i]].id;
      if (type !== 'chest' && (d < 26 * this.stats.magnet || this.kMag[i])) { this.kMag[i] = 1; const s = Math.min(d, 320 * dt); this.kX[i] += (dx / (d || 1)) * s; this.kY[i] += (dy / (d || 1)) * s; }
      if (d < PLAYER.pickup + 6) { this.kAlive[i] = 0; this.pickItem(this.kType[i], this.kX[i], this.kY[i]); }
    }
    if (this.relic && !this.relic.taken) {
      const dx = this.px - this.relic.x, dy = this.py - this.relic.y;
      if (dx * dx + dy * dy < 20 * 20) {
        this.relic.taken = true; this.run.relic = this.relic.id;
        this.fx.push(FX.RELIC, this.relic.x, this.relic.y);
        this.sound('relic');
      }
    }
  }

  pickItem(type: number, x: number, y: number): void {
    const id = ITEMS[type].id;
    this.run.items++;
    this.fx.push(FX.PICKUP, x, y, type);
    switch (id) {
      case 'heal': this.heal(ITEM_VALUES.heal); this.sound('heal'); break;
      case 'magnet': this.magnetAll(); break;
      case 'bomb': this.bomb(); break;
      case 'freeze': this.freezeT = ITEM_VALUES.freeze; this.fx.push(FX.FREEZE, x, y); this.sound('freeze'); break;
      case 'gold': this.addGold(ITEM_VALUES.gold); this.sound('coin'); break;
      case 'coin': this.addGold(ITEM_VALUES.coin); this.sound('coin', 1.2); break;
      case 'chest': this.pendingChest++; this.run.chests++; this.sound('chest'); break;
    }
  }

  /** Formatierung: alles auf dem Bildschirm zerstören, Bosse nehmen 6 % */
  bomb(): void {
    const hw = this.viewW / 2 + 20, hh = this.viewH / 2 + 20;
    for (let e = 0; e < this.eHigh; e++) {
      if (!this.eAlive[e] || this.eType[e] === TYPE_PILLAR) continue;
      if (Math.abs(this.eX[e] - this.px) > hw || Math.abs(this.eY[e] - this.py) > hh) continue;
      if (this.eType[e] >= TYPE_BOSS) hitEnemy(this, e, this.eMax[e] * 0.06, 0, SLOT_MISC, 0, 0, 0, 0);
      else hitEnemy(this, e, ITEM_VALUES.bombDmg * this.stats.might + this.eHp[e], 0, SLOT_MISC, 0, 0, 0, 0);
    }
    for (let i = 0; i < Q_CAP; i++) if (this.qAlive[i]) { this.qAlive[i] = 0; this.qCount--; }
    this.fx.push(FX.BOMB, this.px, this.py, 0);
    this.fx.push(FX.SHAKE, 0, 0, 10);
    this.sound('bomb');
  }

  /** Stage-Besonderheiten: Datensäulen, Risse, Portale */
  private updateFeature(dt: number): void {
    this.featureT -= dt;
    const f = this.stage.feature;
    if (this.featureT <= 0) {
      this.featureT = 1;
      if (f === 'pillars' && this.pillarCount < 7) {
        const a = this.rng.range(0, Math.PI * 2), d = this.rng.range(420, 780);
        const e = spawnEnemy(this, TYPE_PILLAR, this.px + Math.cos(a) * d, this.py + Math.sin(a) * d, false, 1);
        if (e >= 0) this.pillarCount++;
      }
      if (f === 'cracks') {
        for (let i = this.cracks.length - 1; i >= 0; i--) { const c = this.cracks[i]; if (Math.hypot(c.x - this.px, c.y - this.py) > 1100) this.cracks.splice(i, 1); }
        while (this.cracks.length < 14) {
          const a = this.rng.range(0, Math.PI * 2), d = this.cracks.length < 4 && this.time < 2 ? this.rng.range(160, 700) : this.rng.range(450, 1000);
          const horiz = this.rng.chance(0.5);
          this.cracks.push({ x: this.px + Math.cos(a) * d, y: this.py + Math.sin(a) * d, w: horiz ? 96 : 22, h: horiz ? 22 : 96 });
        }
      }
      if (f === 'portals' && this.portals.length === 0) {
        for (let p = 0; p < 4; p++) {
          const a = this.rng.range(0, Math.PI * 2), d = this.rng.range(180, 500);
          this.portals.push({ x: this.px + Math.cos(a) * d, y: this.py + Math.sin(a) * d, vx: this.rng.range(-14, 14), vy: this.rng.range(-14, 14), pair: p ^ 1 });
        }
      }
    }
    if (f === 'cracks') {
      let inside = false;
      for (const c of this.cracks) if (Math.abs(this.px - c.x) < c.w / 2 && Math.abs(this.py - c.y) < c.h / 2) inside = true;
      if (inside) { this.crackAcc += dt; if (this.crackAcc > 0.5) { this.crackAcc = 0; this.invuln = 0; this.hurt(6 * this.hard.dmg + this.stats.armor * 0.5); } }
      // Risse verletzen auch Gegner
      if (Math.floor(this.time * 2) !== Math.floor((this.time - dt) * 2)) {
        for (const c of this.cracks) {
          const n = this.grid.query(c.x, c.y, Math.max(c.w, c.h) / 2);
          for (let k = 0; k < n; k++) {
            const e = this.grid.out[k];
            if (!this.eAlive[e] || this.eType[e] >= TYPE_BOSS) continue;
            if (Math.abs(this.eX[e] - c.x) < c.w / 2 && Math.abs(this.eY[e] - c.y) < c.h / 2) hitEnemy(this, e, 8 + this.time / 30, 1, SLOT_MISC, 0, 0, 0, 0);
          }
        }
      }
    }
    if (f === 'portals') {
      if (this.portalCd > 0) this.portalCd -= dt;
      for (const p of this.portals) {
        p.x += p.vx * dt; p.y += p.vy * dt;
        const dx = p.x - this.px, dy = p.y - this.py, d = Math.hypot(dx, dy);
        if (d > 650) { const a = this.rng.range(0, Math.PI * 2), r = this.rng.range(220, 480); p.x = this.px + Math.cos(a) * r; p.y = this.py + Math.sin(a) * r; }
        if (d < 14 && this.portalCd <= 0) {
          const q = this.portals[p.pair];
          this.fx.push(FX.TELEPORT, this.px, this.py); this.px = q.x; this.py = q.y; this.fx.push(FX.TELEPORT, this.px, this.py);
          this.portalCd = 2; this.invuln = Math.max(this.invuln, 0.6); this.sound('teleport');
        }
      }
    }
  }

  /** Zu weit entfernte Gegner wieder vor den Spieler setzen (hält den Druck hoch) */
  private recycle(): void {
    const lim = Math.max(this.viewW, this.viewH) * 0.5 + 520, lim2 = lim * lim;
    for (let e = 0; e < this.eHigh; e++) {
      if (!this.eAlive[e]) continue;
      const dx = this.eX[e] - this.px, dy = this.eY[e] - this.py;
      if (dx * dx + dy * dy < lim2) continue;
      if (this.eType[e] === TYPE_PILLAR) { this.freeEnemy(e); this.pillarCount--; continue; }
      const p = this.spawnPoint(true);
      this.eX[e] = p.x; this.eY[e] = p.y; this.eForm[e] = 0;
    }
  }

  private sp = { x: 0, y: 0 };
  /** Punkt knapp außerhalb des Bildes; mit ahead bevorzugt in Laufrichtung */
  spawnPoint(ahead = false): { x: number; y: number } {
    const r = Math.hypot(this.viewW, this.viewH) / 2 + 40 + this.rng.range(0, 60);
    let a = this.rng.range(0, Math.PI * 2);
    if (ahead && (this.moveX || this.moveY) && this.rng.chance(0.7)) a = Math.atan2(this.moveY, this.moveX) + this.rng.range(-1.1, 1.1);
    this.sp.x = this.px + Math.cos(a) * r; this.sp.y = this.py + Math.sin(a) * r;
    return this.sp;
  }

  /** Waffen-Wert zur Ergebnis-Statistik */
  creditDamage(slot: number, dmg: number): void {
    this.run.damageTotal += dmg;
    let id = 'misc';
    if (slot === SLOT_ALLY) id = 'botnet';
    else if (slot === SLOT_FAB) id = 'fab';
    else if (slot < SLOT_MISC) for (const w of this.weapons) if (w.slot === slot) { id = w.def.id; break; }
    this.run.damage[id] = (this.run.damage[id] ?? 0) + dmg;
  }

  bossActive(): boolean { return this.bosses.length > 0; }
  /** Nächster Bosszeitpunkt (s) oder -1 */
  nextBossTime(): number { for (let i = 0; i < 3; i++) if (!this.bossSpawned[i]) return BOSS_TIMES[i]; return -1; }
  killAllForVictory(): void { for (let e = 0; e < this.eHigh; e++) if (this.eAlive[e] && this.eType[e] < TYPE_BOSS) killEnemy(this, e, SLOT_MISC, false); }
}

export function distToSeg(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const vx = bx - ax, vy = by - ay, wx = px - ax, wy = py - ay;
  const l2 = vx * vx + vy * vy;
  let t = l2 > 0 ? (wx * vx + wy * vy) / l2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const dx = ax + vx * t - px, dy = ay + vy * t - py;
  return Math.sqrt(dx * dx + dy * dy);
}

export const SPR = {
  paper: spriteId('eproj_paper'), toast: spriteId('eproj_toast'), ice: spriteId('eproj_ice'), orb: spriteId('eproj_orb'),
  big: spriteId('eproj_big'), zap: spriteId('eproj_zap'),
};
