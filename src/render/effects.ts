/**
 * Effekte der Darstellung: Partikel (Splitter, Funken, Rauch), Schadenszahlen, Blitzlinien, Explosionsringe.
 * Alles in festen Pools; Werte in Typed Arrays.
 */
import Phaser from 'phaser';
import { ImagePool } from './pool';

const P_MAX = 900;
export class Particles {
  private x = new Float32Array(P_MAX); private y = new Float32Array(P_MAX); private vx = new Float32Array(P_MAX); private vy = new Float32Array(P_MAX);
  private life = new Float32Array(P_MAX); private max = new Float32Array(P_MAX); private drag = new Float32Array(P_MAX); private grav = new Float32Array(P_MAX);
  private s0 = new Float32Array(P_MAX); private s1 = new Float32Array(P_MAX); private rot = new Float32Array(P_MAX); private vr = new Float32Array(P_MAX);
  private tint = new Uint32Array(P_MAX); private a0 = new Float32Array(P_MAX); private fade = new Uint8Array(P_MAX);
  private frame: (Phaser.Textures.Frame | null)[] = new Array(P_MAX).fill(null);
  private anim: (Phaser.Textures.Frame[] | null)[] = new Array(P_MAX).fill(null);
  private n = 0;
  constructor(private pool: ImagePool) {}
  get count(): number { return this.n; }
  spawn(frame: Phaser.Textures.Frame | Phaser.Textures.Frame[], x: number, y: number, vx: number, vy: number, life: number, s0: number, s1: number, tint = 0xffffff, opts?: { drag?: number; grav?: number; rot?: number; vr?: number; alpha?: number; fade?: boolean; flip?: boolean }): void {
    if (this.n >= P_MAX) return;
    const i = this.n++;
    this.x[i] = x; this.y[i] = y; this.vx[i] = vx; this.vy[i] = vy; this.life[i] = life; this.max[i] = life;
    this.s0[i] = s0; this.s1[i] = s1; this.tint[i] = tint;
    this.drag[i] = opts?.drag ?? 0; this.grav[i] = opts?.grav ?? 0; this.rot[i] = opts?.rot ?? 0; this.vr[i] = opts?.vr ?? 0; this.a0[i] = opts?.alpha ?? 1; this.fade[i] = (opts?.fade ? 1 : 0) | (opts?.flip ? 2 : 0);
    if (Array.isArray(frame)) { this.anim[i] = frame; this.frame[i] = frame[0]; } else { this.anim[i] = null; this.frame[i] = frame; }
  }
  update(dt: number): void {
    const pool = this.pool;
    pool.begin();
    for (let i = 0; i < this.n; i++) {
      this.life[i] -= dt;
      if (this.life[i] <= 0) { this.n--; this.copy(this.n, i); i--; continue; }
      const d = 1 - Math.min(1, this.drag[i] * dt);
      this.vx[i] *= d; this.vy[i] = this.vy[i] * d + this.grav[i] * dt;
      this.x[i] += this.vx[i] * dt; this.y[i] += this.vy[i] * dt; this.rot[i] += this.vr[i] * dt;
      const f = 1 - this.life[i] / this.max[i];
      const img = pool.get();
      const an = this.anim[i];
      img.setFrame(an ? an[Math.min(an.length - 1, Math.floor(f * an.length))] : this.frame[i]!);
      img.setPosition(this.x[i], this.y[i]);
      img.setScale(this.s0[i] + (this.s1[i] - this.s0[i]) * f);
      img.setRotation(this.rot[i]);
      img.setTint(this.tint[i]);
      img.setFlipX((this.fade[i] & 2) !== 0);
      img.setAlpha(this.a0[i] * (this.fade[i] & 1 ? 1 - f : f > 0.6 ? (1 - f) / 0.4 : 1));
    }
    pool.end();
  }
  private copy(from: number, to: number): void {
    this.x[to] = this.x[from]; this.y[to] = this.y[from]; this.vx[to] = this.vx[from]; this.vy[to] = this.vy[from];
    this.life[to] = this.life[from]; this.max[to] = this.max[from]; this.drag[to] = this.drag[from]; this.grav[to] = this.grav[from];
    this.s0[to] = this.s0[from]; this.s1[to] = this.s1[from]; this.rot[to] = this.rot[from]; this.vr[to] = this.vr[from];
    this.tint[to] = this.tint[from]; this.a0[to] = this.a0[from]; this.fade[to] = this.fade[from]; this.frame[to] = this.frame[from]; this.anim[to] = this.anim[from];
  }
  clear(): void { this.n = 0; this.pool.clear(); }
}

/** Schadenszahlen als Bitmap-Text (Pixel-Schrift aus dem Atlas) */
const N_MAX = 90;
interface Num { t: Phaser.GameObjects.BitmapText; life: number; max: number; x: number; y: number; vy: number; scale: number; }
export class Numbers {
  private list: Num[] = [];
  private free: Num[] = [];
  constructor(private scene: Phaser.Scene, private layer: Phaser.GameObjects.Layer) {}
  get count(): number { return this.list.length; }
  spawn(x: number, y: number, text: string, tint: number, scale: number, life = 0.7): boolean {
    let n = this.free.pop();
    if (!n) {
      if (this.list.length >= N_MAX) return false;
      const t = this.scene.make.bitmapText({ font: 'dmg', text: '', size: 9 }, false);
      t.setOrigin(0.5, 1);
      this.layer.add(t);
      n = { t, life: 0, max: 0, x: 0, y: 0, vy: 0, scale: 1 };
    }
    n.t.setText(text); n.t.setTint(tint); n.t.setVisible(true);
    n.life = n.max = life; n.x = x + (Math.random() - 0.5) * 8; n.y = y; n.vy = -38 - Math.random() * 14; n.scale = scale;
    this.list.push(n);
    return true;
  }
  update(dt: number): void {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const n = this.list[i];
      n.life -= dt;
      if (n.life <= 0) { n.t.setVisible(false); this.list[i] = this.list[this.list.length - 1]; this.list.pop(); this.free.push(n); continue; }
      n.vy += 70 * dt; n.y += n.vy * dt;
      const f = 1 - n.life / n.max;
      const pop = f < 0.15 ? 1 + (0.15 - f) * 4 : 1;
      n.t.setPosition(Math.round(n.x), Math.round(n.y)).setScale(n.scale * pop).setAlpha(f > 0.65 ? (1 - f) / 0.35 : 1);
    }
  }
  clear(): void { for (const n of this.list) { n.t.setVisible(false); this.free.push(n); } this.list = []; }
}

/** Kurzlebige Linien (Blitze, Kettenblitze, Netzwurm) als gezackte Polylinien */
interface Line { x1: number; y1: number; x2: number; y2: number; col: number; life: number; max: number; seed: number; w: number; }
export class Lines {
  private list: Line[] = [];
  constructor(private g: Phaser.GameObjects.Graphics) {}
  add(x1: number, y1: number, x2: number, y2: number, col: number, life: number, w = 2): void {
    if (this.list.length > 160) return;
    this.list.push({ x1, y1, x2, y2, col, life, max: life, seed: Math.random() * 1000, w });
  }
  /** zeichnet Linien; weitere Formen (Telegraphen) zeichnet der Aufrufer in dieselbe Grafik */
  update(dt: number, time: number): void {
    const g = this.g;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const l = this.list[i];
      l.life -= dt;
      if (l.life <= 0) { this.list[i] = this.list[this.list.length - 1]; this.list.pop(); continue; }
      const a = Math.min(1, (l.life / l.max) * 1.6);
      const dx = l.x2 - l.x1, dy = l.y2 - l.y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
      const seg = Math.max(2, Math.min(9, Math.round(len / 14)));
      const jitter = Math.floor(time * 30);
      for (const pass of [0, 1]) {
        g.lineStyle(pass ? l.w * 0.5 : l.w + 2, pass ? 0xffffff : l.col, pass ? a : a * 0.55);
        g.beginPath(); g.moveTo(l.x1, l.y1);
        for (let k = 1; k < seg; k++) {
          const f = k / seg, r = Math.sin(l.seed + k * 12.9898 + jitter * 7.1) * 43758.5453, off = ((r - Math.floor(r)) - 0.5) * 12;
          g.lineTo(l.x1 + dx * f + nx * off, l.y1 + dy * f + ny * off);
        }
        g.lineTo(l.x2, l.y2); g.strokePath();
      }
    }
  }
  clear(): void { this.list = []; }
}
