/**
 * Ereignis-Puffer vom Kern an die Darstellung (Schadenszahlen, Treffer, Zerfall, Linien, Töne).
 * Fester Ringpuffer aus Typed Arrays: keine Allokation im Spielablauf. Die Darstellung liest und leert ihn.
 */
export const FX = {
  DMG: 1, HIT: 2, DEATH: 3, EXPLO: 4, LINE: 5, PICKUP: 6, SOUND: 7, SHAKE: 8, HEAL: 9, LEVEL: 10, BOSS: 11,
  WARN: 12, COMBO: 13, SHATTER: 14, HURT: 15, BOMB: 16, TELEPORT: 17, RELIC: 18, FREEZE: 19, TEXT: 20, CHEST: 21, FAB: 22, LIFT: 23,
} as const;

export class FxQueue {
  readonly cap: number;
  readonly type: Uint8Array; readonly x: Float32Array; readonly y: Float32Array;
  readonly a: Float32Array; readonly b: Float32Array; readonly c: Float32Array; readonly d: Float32Array;
  n = 0;
  constructor(cap = 4096) {
    this.cap = cap;
    this.type = new Uint8Array(cap); this.x = new Float32Array(cap); this.y = new Float32Array(cap);
    this.a = new Float32Array(cap); this.b = new Float32Array(cap); this.c = new Float32Array(cap); this.d = new Float32Array(cap);
  }
  push(t: number, x: number, y: number, a = 0, b = 0, c = 0, d = 0): void {
    if (this.n >= this.cap) return;
    const i = this.n++;
    this.type[i] = t; this.x[i] = x; this.y[i] = y; this.a[i] = a; this.b[i] = b; this.c[i] = c; this.d[i] = d;
  }
  clear(): void { this.n = 0; }
}

/** Ton-Namen als Index (der Kern kennt die Audio-Schicht nicht) */
export const SOUNDS = [
  'hit', 'crit', 'enemyDie', 'gem', 'coin', 'pickup', 'levelup', 'chest', 'chestOpen', 'evolve', 'boss', 'bossHit',
  'bossDie', 'death', 'hurt', 'explosion', 'shatter', 'freeze', 'heal', 'magnet', 'bomb', 'relic', 'warn', 'victory',
  'unlock', 'shotPulse', 'shotLaser', 'shotZap', 'shotThrow', 'shotFire', 'shotIce', 'shotShadow', 'shotWind',
  'shotVirus', 'shotStrike', 'enemyShot', 'teleport', 'telegraph',
] as const;
export type SoundName = (typeof SOUNDS)[number];
export const soundId = (s: string): number => Math.max(0, (SOUNDS as readonly string[]).indexOf(s));
