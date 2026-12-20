/**
 * Darstellung eines Laufs: liest die Arrays der Welt und setzt gepoolte Sprites. Verarbeitet den Ereignis-Puffer (Effekte, Töne).
 * Ebenen (unten → oben): Boden, Bodenobjekte, Beute, Gegner, Spieler, Geschosse, Leuchten (additiv), Gegner-Geschosse,
 * Partikel, Linien/Warnungen, Zahlen, Überlagerungen (Nebel, Vignette, Blitz).
 */
import Phaser from 'phaser';
import { World, TYPE_BOSS, TYPE_PILLAR, PLAYER } from '../core/world';
import { FX, SOUNDS } from '../core/fx';
import { spriteName } from '../core/sprites';
import { M, moebiusPoint, moebiusRot, moebiusSpin } from '../core/weapons';
import { ENEMIES } from '../data/enemies';
import { BOSSES } from '../data/bosses';
import { ITEMS } from '../data/relics';
import { ImagePool } from './pool';
import { Particles, Numbers, Lines } from './effects';
import { COL, pal, soft, mix } from './colors';
import { makeFloor } from './textures';
import { floorArt, along, FLOOR, type FloorArt } from '../art/floors';
import { FAB } from '../data/fab';
import { LIFT } from '../data/lift';
import { nearestSocket } from '../core/fab';
import { audio } from '../audio/audio';
import type { Sfx } from '../audio/api';
import type { Settings } from '../core/save';

type F = Phaser.Textures.Frame;
const TAU = Math.PI * 2;
/** Richtungen der Figuren vom Kunst-Brett, nach Winkel ab rechts im Uhrzeigersinn (Namen aus src/art/ai.ts) */
const DIRS = ['e', 'se', 's', 'sw', 'w', 'nw', 'n', 'ne'];

export class View {
  readonly scene: Phaser.Scene;
  w!: World;
  settings!: Settings;
  private atlas: Phaser.Textures.Texture;
  private fr = new Map<string, F>();
  // Ebenen
  private floor: Phaser.GameObjects.TileSprite;
  private Lground: Phaser.GameObjects.Layer; private Lpick: Phaser.GameObjects.Layer; private Lenemy: Phaser.GameObjects.Layer;
  private Lplayer: Phaser.GameObjects.Layer; private Lproj: Phaser.GameObjects.Layer; private Lglow: Phaser.GameObjects.Layer;
  private Lshot: Phaser.GameObjects.Layer; private Lpart: Phaser.GameObjects.Layer; private Lnum: Phaser.GameObjects.Layer; private Lover: Phaser.GameObjects.Layer;
  private ground: ImagePool; private pick: ImagePool; private enemy: ImagePool; private proj: ImagePool; private glow: ImagePool; private shot: ImagePool;
  private top: ImagePool; private bars!: ImagePool;
  parts: Particles; partsAdd: Particles; nums: Numbers; lines: Lines;
  private gfx: Phaser.GameObjects.Graphics;
  private player: Phaser.GameObjects.Image; private pShadow: Phaser.GameObjects.Image; private outline: Phaser.GameObjects.Image[] = []; private mp = new Float32Array(3); private mq = new Float32Array(3);
  /** Schrittspuren: der Boden leuchtet kurz unter den Füßen (x, y, Zeit) */
  private steps = new Float32Array(16 * 3); private stepI = 0; private stepT = 0;
  private hpBack: Phaser.GameObjects.Image; private hpFill: Phaser.GameObjects.Image;
  private fog: Phaser.GameObjects.Image | null = null; private mist: Phaser.GameObjects.TileSprite | null = null;
  private vign: Phaser.GameObjects.Image; private vignRed: Phaser.GameObjects.Image; private flash: Phaser.GameObjects.Image;
  // Frames
  private fEnemy: F[][] = []; private fBoss: F[][] = []; private fChar: F[] = []; private fDir: F[] = []; private fBlink: F[] = []; private fGem: F[] = []; private fItem: F[] = [];
  private fShard: F[] = []; private fExplo: F[] = []; private fSmoke: F[] = []; private fPortal: F[] = []; private fChest: F[] = [];
  private fDecor: F[] = [];
  private floorKeys: string[] = []; private floorF = -1; private fa!: FloorArt; private pt = { x: 0, y: 0 };
  // Zustand
  shake = 0; hitStop = 0; private hitStopCd = 0; private flashA = 0; private flashCol = 0xffffff; private freezeA = 0;
  private walk = 0; private soundSeen = new Uint8Array(64); private lastBossHitSnd = 0;
  zoom = 2;
  /** Rückmeldung wichtiger Ereignisse an HUD und Lauf */
  onEvent: ((type: number, a: number, b: number) => void) | null = null;
  stageId = 'hall';

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.atlas = scene.textures.get('atlas');
    const L = () => scene.add.layer();
    this.floor = scene.add.tileSprite(0, 0, 16, 16, '__WHITE').setOrigin(0, 0).setAlpha(0.42);
    this.Lground = L(); this.Lpick = L(); this.Lenemy = L(); this.Lplayer = L(); this.Lproj = L(); this.Lglow = L(); this.Lshot = L(); this.Lpart = L();
    this.gfx = scene.add.graphics();
    this.Lnum = L(); this.Lover = L();
    this.ground = new ImagePool(scene, this.Lground); this.pick = new ImagePool(scene, this.Lpick); this.enemy = new ImagePool(scene, this.Lenemy);
    this.proj = new ImagePool(scene, this.Lproj); this.glow = new ImagePool(scene, this.Lglow, 'glow', Phaser.BlendModes.ADD); this.shot = new ImagePool(scene, this.Lshot);
    this.top = new ImagePool(scene, this.Lpart);
    this.bars = new ImagePool(scene, this.Lplayer);
    this.parts = new Particles(new ImagePool(scene, this.Lpart));
    this.partsAdd = new Particles(new ImagePool(scene, this.Lpart, 'atlas', Phaser.BlendModes.ADD));
    this.nums = new Numbers(scene, this.Lnum);
    this.lines = new Lines(this.gfx);
    this.pShadow = scene.make.image({ key: 'atlas', frame: 'fx_shadow', add: false }); this.Lplayer.add(this.pShadow);
    // Outline der Spielfigur: vier helle Kopien, je 1 Pixel versetzt, hinter der Figur
    for (let k = 0; k < 4; k++) { const o = scene.make.image({ key: 'atlas', frame: 'char_bit_0', add: false }).setTintFill(0xeae4cc); this.outline.push(o); this.Lplayer.add(o); }
    this.player = scene.make.image({ key: 'atlas', frame: 'char_bit_0', add: false }); this.Lplayer.add(this.player);
    this.hpBack = scene.make.image({ key: 'atlas', frame: 'fx_white', add: false }).setTint(0x1c1a2b).setOrigin(0, 0.5); this.Lplayer.add(this.hpBack);
    this.hpFill = scene.make.image({ key: 'atlas', frame: 'fx_white', add: false }).setTint(0x3fd17a).setOrigin(0, 0.5); this.Lplayer.add(this.hpFill);
    this.vign = scene.make.image({ key: 'vignette', add: false }).setAlpha(0.55); this.Lover.add(this.vign);
    this.vignRed = scene.make.image({ key: 'vignette_w', add: false }).setTint(0xff2040).setAlpha(0); this.Lover.add(this.vignRed);
    this.flash = scene.make.image({ key: 'atlas', frame: 'fx_white', add: false }).setAlpha(0); this.Lover.add(this.flash);
    // Frames vorab auflösen
    for (const e of ENEMIES) this.fEnemy.push([0, 1, 2, 3].map((k) => this.f(`enemy_${e.id}_${k}`)));
    for (const b of BOSSES) this.fBoss.push([0, 1, 2, 3].map((k) => this.f(`boss_${b.id}_${k}`)));
    this.fGem = [this.f('gem_1'), this.f('gem_2'), this.f('gem_3')];
    this.fItem = ITEMS.map((it) => this.f(it.id === 'chest' ? 'chest_0' : it.id === 'coin' ? 'coin' : 'item_' + it.id));
    this.fShard = [0, 1, 2].map((k) => this.f('fx_shard_' + k));
    // Explosion aus Code (4 Bilder) oder vom Kunst-Brett (bis 8 Bilder, src/art/ai.ts)
    this.fExplo = [0, 1, 2, 3, 4, 5, 6, 7].filter((k) => this.atlas.has('fx_explo_' + k)).map((k) => this.f('fx_explo_' + k));
    this.fSmoke = [this.f('fx_smoke_0'), this.f('fx_smoke_1')];
    this.fPortal = [0, 1, 2, 3].map((k) => this.f('portal_' + k));
    this.fChest = [0, 1, 2, 3].map((k) => this.f('chest_' + k));
  }
  /** Boden der Etage wechseln (Lift): Etage 0 ist der normale Boden, tiefer kommen Kabelschächte mit Brücken */
  setFloor(level: number): void {
    const id = this.w.stage.id;
    this.floorKeys = makeFloor(this.scene, id, level);
    this.fa = floorArt(id, level);
    this.floorF = -1;
    this.floor.setAlpha(this.fa.alpha);
  }
  f(name: string): F { let fr = this.fr.get(name); if (!fr) { fr = this.atlas.get(name); this.fr.set(name, fr); } return fr; }
  frames(names: string[]): F[] { return names.map((n) => this.f(n)); }

  /** Neuer Lauf */
  begin(w: World, settings: Settings): void {
    this.w = w; this.settings = settings;
    this.stageId = w.stage.id;
    this.fChar = [0, 1, 2, 3].map((k) => this.f(`char_${w.char.id}_${k}`));
    // Figuren vom Kunst-Brett haben 8 Richtungen (_e, _se, _s, … im Uhrzeigersinn ab rechts)
    this.fDir = DIRS.every((d) => this.atlas.has(`char_${w.char.id}_${d}`)) ? DIRS.map((d) => this.f(`char_${w.char.id}_${d}`)) : [];
    this.fBlink = this.fDir.length ? DIRS.map((d) => this.f(`char_${w.char.id}_${d}_blink`)) : [];
    this.fDecor = [0, 1, 2, 3, 4, 5].map((k) => this.f(`decor_${w.stage.id}_${k}`));
    this.floorKeys = makeFloor(this.scene, w.stage.id);
    this.fa = floorArt(w.stage.id);
    this.floorF = -1;
    this.floor.setAlpha(this.fa.alpha);
    this.parts.clear(); this.partsAdd.clear(); this.nums.clear(); this.lines.clear(); this.steps.fill(0);
    this.shake = 0; this.hitStop = 0; this.flashA = 0; this.freezeA = 0;
    this.fog?.destroy(); this.mist?.destroy(); this.fog = null; this.mist = null;
    if (w.stage.feature === 'fog') {
      this.mist = this.scene.make.tileSprite({ x: 0, y: 0, width: 16, height: 16, key: 'mist', add: false }).setAlpha(0.5);
      this.fog = this.scene.make.image({ key: 'fog', add: false });
      this.Lover.addAt(this.mist, 0); this.Lover.addAt(this.fog, 1);
    }
    for (let i = 0; i < SOUNDS.length; i++) this.soundSeen[i] = 0;
  }

  // ---------------- Ereignisse ----------------
  processFx(): void {
    const q = this.w.fx, s = this.settings, w = this.w;
    let numsThisFrame = 0;
    this.soundSeen.fill(0);
    for (let i = 0; i < q.n; i++) {
      const x = q.x[i], y = q.y[i], a = q.a[i], b = q.b[i], c = q.c[i], d = q.d[i], ty = q.type[i];
      if (this.onEvent && (ty === FX.WARN || ty === FX.BOSS || ty === FX.PICKUP || ty === FX.RELIC || ty === FX.COMBO || ty === FX.HURT || ty === FX.BOMB || ty === FX.FAB || ty === FX.LIFT)) this.onEvent(ty, a, b);
      switch (ty) {
        case FX.DMG: {
          if (!s.dmgNumbers) break;
          const crit = b === 1, dot = b === 2;
          if (!crit && (numsThisFrame > 8 || this.nums.count > 60)) break;
          if (dot && this.nums.count > 40) break;
          const txt = a >= 10 ? String(Math.round(a)) : a >= 1 ? String(Math.round(a)) : '1';
          if (this.nums.spawn(x, y, crit ? txt + '!' : txt, crit ? COL.crit : dot ? COL.dot : c ? COL.elem[c] : 0xffffff, crit ? 1.35 : dot ? 0.75 : 1, crit ? 0.85 : 0.6)) numsThisFrame++;
          break;
        }
        case FX.HIT: if (this.partsAdd.count < 700) this.partsAdd.spawn(this.f('fx_hit'), x, y, 0, 0, 0.1, 0.8, 1.1, soft(COL.elem[a] ?? 0xffffff, 0.3), { rot: Math.random() * TAU, alpha: 0.6 }); break;
        case FX.DEATH: this.death(x, y, a, b, c); break;
        case FX.EXPLO: this.explo(x, y, a, b); break;
        case FX.LINE: this.lines.add(x, y, a, b, COL.elem[c] ?? 0xffffff, d, c === 4 ? 1.5 : 2); break;
        case FX.PICKUP: this.pickup(x, y, a, b); break;
        case FX.SOUND: {
          const id = a | 0;
          if (this.soundSeen[id] >= 2) break;
          this.soundSeen[id]++;
          if (id === 11) { if (w.time - this.lastBossHitSnd < 0.09) break; this.lastBossHitSnd = w.time; }
          audio.sfx(SOUNDS[id] as Sfx, { pitch: (b || 1) * (0.94 + Math.random() * 0.12) });
          break;
        }
        case FX.SHAKE: this.addShake(a); if (b === 1) this.stop(0.03, 0.2); break;
        case FX.HEAL:
          if (a > 0) { if (s.dmgNumbers) this.nums.spawn(x, y - 14, '+' + Math.round(a), COL.heal, 1, 0.8); this.burst(x, y, 8, COL.heal, 40, this.f('fx_spark'), true); }
          else this.ring(x, y, -a, COL.heal, 0.4);
          break;
        case FX.LEVEL: this.ring(x, y, 90, a === 2 ? COL.elem[6] : 0xffc847, 0.6); this.ring(x, y, 60, 0xffffff, 0.45); this.flashScreen(0xffffff, 0.45); this.addShake(4); this.burst(x, y, 30, 0xffc847, 160, this.f('fx_spark'), true); break;
        case FX.BOSS: this.ring(x, y, 140, COL.danger, 0.9); this.addShake(10); this.burst(x, y, 40, COL.elem[6], 180, this.f('fx_spark'), true); break;
        case FX.WARN:
          if (a === 0) { for (let k = 0; k < 2; k++) this.nums.spawn(x, y - 40, '!', COL.danger, 2.4, Math.max(0.3, b)); }
          else if (a === 1) { this.flashScreen(COL.danger, 0.35); this.ring(x, y, 120, COL.danger, 0.6); }
          break;
        case FX.COMBO: this.combo(x, y, a); break;
        case FX.SHATTER: this.burst(x, y, 16, COL.elem[2], a * 2.4, this.fShard, false); this.ring(x, y, a, COL.elem[2], 0.3); break;
        case FX.HURT:
          this.addShake(4); this.stop(0.04, 0.3); this.flashScreen(0xb04050, 0.1);
          if (s.dmgNumbers) this.nums.spawn(x, y - 16, String(Math.round(a)), COL.hurt, 1.1, 0.7);
          this.burst(x, y, 4, COL.hurt, 60, this.f('fx_spark'), false);
          break;
        case FX.BOMB:
          if (a === 2) { // Not-Akku
            this.flashScreen(0xffffff, 1); this.stop(0.12, 0.5);
            this.ring(x, y, 80, COL.heal, 0.5); this.ring(x, y, 200, COL.heal, 0.8); this.ring(x, y, 380, 0xffffff, 1.0);
            this.burst(x, y, 50, COL.heal, 240, this.f('fx_spark'), true);
          } else { this.flashScreen(0xffffff, 0.9); this.ring(x, y, 260, 0xffffff, 0.7); }
          this.addShake(10);
          break;
        case FX.TELEPORT: this.burst(x, y, Math.round(10 * (a || 1)), COL.elem[6], 70 * (a || 1), this.f('fx_spark'), true); this.ring(x, y, 20 * (a || 1), 0xa35cff, 0.3); break;
        case FX.RELIC: this.ring(x, y, 120, 0xffd23f, 0.8); this.burst(x, y, 40, 0xffd23f, 150, this.f('fx_spark'), true); this.flashScreen(0xffd23f, 0.4); break;
        case FX.LIFT:
          if (a > 0) { this.flashScreen(0x000000, 1); this.setFloor(a | 0); this.ring(x, y, 50, 0xe9c160, 0.5); }
          else this.ring(x, y, 40, 0xe9c160, 0.4);
          break;
        case FX.FAB:
          if (a === 1) { this.burst(x, y, 10, 0x3fd3b5, 90, this.f('fx_spark'), false); this.ring(x, y, 34, 0x3fd3b5, 0.35); }
          else if (a === 2) { this.burst(x, y, 18, 0x97d6e8, 130, this.f('fx_spark'), false); this.ring(x, y, 60, 0x3fd3b5, 0.5); this.addShake(3); }
          else if (a === 3 || a === 4) { this.ring(x, y - 12, a === 4 ? 70 : 44, 0x3fd3b5, 0.45); this.burst(x, y - 12, a === 4 ? 16 : 9, 0x97d6e8, 100, this.f('fx_spark'), false); if (a === 4) this.addShake(4); }
          else if (a === 5) this.ring(x, y, 30, 0xe9c160, 0.5);
          else if (a === 6 && this.partsAdd.count < 500) this.partsAdd.spawn(this.f('fx_hit'), x, y, 0, 0, 0.08, 0.5, 0.8, 0x3fd3b5, { alpha: 0.5 });
          break;
        case FX.FREEZE: this.freezeA = 1; this.ring(x, y, 300, COL.elem[2], 0.7); break;
      }
    }
    q.clear();
  }

  private stop(t: number, cd: number): void {
    if (this.hitStopCd > 0) return;
    this.hitStop = Math.max(this.hitStop, t); this.hitStopCd = cd;
  }
  addShake(v: number): void { if (this.settings.shake) this.shake = Math.min(14, this.shake + v); }
  flashScreen(col: number, a: number): void {
    if (this.settings.reduceFlash) a *= 0.25;
    if (a > this.flashA) { this.flashA = a; this.flashCol = col; }
  }
  ring(x: number, y: number, r: number, col: number, life: number): void {
    this.partsAdd.spawn(this.f('fx_ring'), x, y, 0, 0, life, 0.2, (r * 2) / 32, col);
  }
  burst(x: number, y: number, n: number, col: number, speed: number, frame: F | F[], add: boolean): void {
    const p = add ? this.partsAdd : this.parts;
    if (p.count > 760) n = Math.min(n, 3);
    for (let k = 0; k < n; k++) {
      const a = Math.random() * TAU, v = speed * (0.35 + Math.random() * 0.65);
      const fr = Array.isArray(frame) ? frame[k % frame.length] : frame;
      p.spawn(fr, x, y, Math.cos(a) * v, Math.sin(a) * v, 0.35 + Math.random() * 0.35, 1, 0.4, col, { drag: 4, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 12 });
    }
  }
  private death(x: number, y: number, type: number, shard: number, scale: number): void {
    const col = soft(pal(shard | 0), 0.45);
    if (type === -1) { // Boss
      this.flashScreen(0xffffff, 0.8); this.addShake(14); this.stop(0.16, 0.5);
      for (let k = 0; k < 6; k++) this.explo(x + (Math.random() - 0.5) * 70, y + (Math.random() - 0.5) * 60, 30 + Math.random() * 30, 1);
      this.burst(x, y, 60, col, 260, this.fShard, false);
      this.ring(x, y, 220, 0xffffff, 0.8);
      return;
    }
    if (type === -2) { this.burst(x, y, 14, col, 120, this.fShard, false); this.smoke(x, y, 4, 1.5); return; }
    // Zerfall zu Staub: der Gegner verblasst als graue Hülle, ein paar Staubkörner steigen auf. Kein Leuchten.
    const fr = this.fEnemy[type];
    if (fr) this.parts.spawn(fr[0], x, y - 2, 0, -10, 0.32, scale, scale * 0.92, 0x8a8698, { alpha: 0.75, fade: true });
    const n = this.parts.count > 600 ? 1 : Math.min(5, Math.round(2 + scale * 1.2));
    const dot = this.f('fx_dot');
    for (let k = 0; k < n; k++) {
      const ox = (Math.random() - 0.5) * 10 * scale, oy = (Math.random() - 0.5) * 8 * scale;
      this.parts.spawn(dot, x + ox, y - 2 + oy, ox * 2 + (Math.random() - 0.5) * 12, -14 - Math.random() * 22, 0.45 + Math.random() * 0.35, 1, 0.5, k & 1 ? col : 0x7c788a, { drag: 2.5, alpha: 0.8, fade: true });
    }
  }
  private smoke(x: number, y: number, n: number, s: number): void {
    for (let k = 0; k < n; k++) this.parts.spawn(this.fSmoke[k % 2], x + (Math.random() - 0.5) * 16, y + (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 20, -15 - Math.random() * 20, 0.6 + Math.random() * 0.4, s, s * 1.8, 0x6b6791, { alpha: 0.7 });
  }
  /**
   * Figur vom Kunst-Brett lebendig machen, ohne weitere Bilder: im Stand atmen (Strecken und
   * Stauchen über den Füssen), beim Laufen hüpfen und schwanken, ab und zu blinzeln.
   */
  private alive(w: World, time: number, moving: boolean): void {
    const dir = ((Math.round(Math.atan2(w.faceY, w.faceX) / (Math.PI / 4)) % 8) + 8) % 8;
    const blink = !w.dead && time % 3.7 < 0.13;
    const feet = Math.round(w.py) + 8 + (w.inTrench ? 3 : 0);
    let sx = 1, sy = 1, rot = 0, lift = 0;
    if (moving) {
      const step = Math.sin(this.walk * Math.PI * 0.5);
      lift = Math.round(Math.abs(step) * 2);
      rot = step * 0.07 + w.faceX * 0.06;
      sy = 1 - 0.05 * (1 - Math.abs(step)); sx = 2 - sy;
    } else {
      const breath = Math.sin(time * 2.6);
      sy = 1 + 0.035 * breath; sx = 1 - 0.025 * breath;
    }
    // Blätter in ihrem eigenen Pixelraster: höchstens 32 Weltpixel hoch, verkleinert um ganze Teiler
    // (1/2, 1/3), damit jedes Bildpixel auf dem Handy gleich viele Gerätepixel bekommt
    const base = 1 / Math.ceil(this.fDir[dir].height / 32);
    this.player.setFrame((blink ? this.fBlink : this.fDir)[dir]).setOrigin(0.5, 1).setScale(sx * base, sy * base).setRotation(rot)
      .setPosition(Math.round(w.px), feet - lift).setFlipX(false);
  }
  private explo(x: number, y: number, r: number, elem: number): void {
    const col = elem === 8 ? COL.danger : elem === 0 ? 0xffc080 : COL.elem[elem] ?? 0xffffff;
    const s = Math.max(0.5, (r * 2) / this.fExplo[0].width);
    this.partsAdd.spawn(this.fExplo, x, y, 0, 0, 0.32, s * 0.8, s * 1.1, col);
    if (this.partsAdd.count < 600) this.ring(x, y, r, col, 0.3);
    if (r > 40) this.smoke(x, y, 3, 1.4);
  }
  private pickup(x: number, y: number, type: number, val: number): void {
    if (type < 0) { if (this.partsAdd.count < 500) this.partsAdd.spawn(this.f('fx_spark'), x, y, 0, -20, 0.18, 1.1, 0.3, val >= 15 ? COL.gem[2] : val >= 3 ? COL.gem[1] : COL.gem[0], { alpha: 0.6 }); return; }
    const id = ITEMS[type]?.id;
    const col = soft(id === 'heal' ? COL.heal : id === 'freeze' ? COL.elem[2] : id === 'bomb' ? 0xe27b4f : id === 'magnet' ? 0x4a97d6 : 0xe9c160, 0.25);
    this.ring(x, y, 40, col, 0.3);
    this.burst(x, y, 6, col, 80, this.f('fx_spark'), false);
  }
  private combo(x: number, y: number, kind: number): void {
    switch (kind) {
      case 1: this.burst(x, y, 12, COL.elem[2], 140, this.fShard, false); break;
      case 2: this.explo(x, y, 40, 4); this.explo(x, y, 30, 1); break;
      case 3: this.burst(x, y, 10, COL.elem[1], 90, this.f('fx_spark'), true); break;
      case 4: this.smoke(x, y, 4, 1.2); this.burst(x, y, 8, 0xffffff, 60, this.f('fx_spark'), true); break;
      case 5: this.ring(x, y, 46, COL.elem[6], 0.4); this.ring(x, y, 30, COL.elem[5], 0.3); break;
      case 6: this.burst(x, y, 8, COL.elem[4], 80, this.f('fx_spark'), true); break;
      case 7: this.partsAdd.spawn(this.f('slash'), x, y, 0, 0, 0.25, 1, 1.4, COL.elem[6], { rot: 0.7 }); this.partsAdd.spawn(this.f('slash'), x, y, 0, 0, 0.25, 1, 1.4, COL.elem[6], { rot: -0.7 }); break;
    }
  }

  // ---------------- Bild ----------------
  /** Pro Bild: Welt → Sprites. dt in Sekunden (echte Zeit, für Effekte) */
  render(dt: number, paused: boolean): void {
    const w = this.w, cam = this.scene.cameras.main;
    const time = w.time;
    // Kamera + Wackeln
    if (this.hitStopCd > 0) this.hitStopCd -= dt;
    let sx = 0, sy = 0;
    if (this.shake > 0.05 && !paused) { sx = (Math.random() - 0.5) * this.shake; sy = (Math.random() - 0.5) * this.shake; this.shake *= Math.pow(0.002, dt); } else if (!paused) this.shake = 0;
    cam.centerOn(Math.round(w.px + sx), Math.round(w.py + sy));
    const view = cam.worldView, vx = view.x, vy = view.y, vw = view.width, vh = view.height;
    w.viewW = vw; w.viewH = vh;
    const x0 = vx - 48, x1 = vx + vw + 48, y0 = vy - 48, y1 = vy + vh + 48;
    // Boden
    this.floor.setPosition(Math.floor(vx) - 1, Math.floor(vy) - 1).setSize(Math.ceil(vw) + 2, Math.ceil(vh) + 2);
    this.floor.setTilePosition(Math.floor(vx) - 1, Math.floor(vy) - 1);
    // LEDs blinken: Bild des Bodens alle 0,3 s wechseln
    const ff = Math.floor(time / 0.3) & 3;
    if (ff !== this.floorF) { this.floorF = ff; this.floor.setTexture(this.floorKeys[ff]); }

    this.ground.begin(); this.pick.begin(); this.enemy.begin(); this.proj.begin(); this.glow.begin(); this.shot.begin(); this.top.begin(); this.bars.begin();
    this.gfx.clear();
    this.drawDecor(x0, y0, x1, y1, time);
    this.drawFab(x0, y0, x1, y1, time);
    this.drawLift(time);
    this.drawFeature(x0, y0, x1, y1, time);
    this.drawHazards(time);
    this.drawPickups(x0, y0, x1, y1, time);
    this.drawEnemies(x0, y0, x1, y1, time);
    this.drawPlayer(dt, time, paused);
    this.drawProjectiles(x0, y0, x1, y1, time);
    this.drawShots(x0, y0, x1, y1, time);
    this.drawRelicArrow(vx, vy, vw, vh, time);
    this.drawSocketArrow(vx, vy, vw, vh, time);
    this.ground.end(); this.pick.end(); this.enemy.end(); this.proj.end(); this.glow.end(); this.shot.end(); this.top.end(); this.bars.end();

    if (!paused) { this.parts.update(dt); this.partsAdd.update(dt); this.nums.update(dt); }
    this.lines.update(paused ? 0 : dt, time);

    // Überlagerungen (bildschirmfest)
    const cx = vx + vw / 2, cy = vy + vh / 2, big = Math.max(vw, vh);
    this.vign.setPosition(cx, cy).setDisplaySize(vw * 1.15, vh * 1.15);
    const low = w.hp / w.stats.maxHp;
    const pulse = low < 0.3 ? (0.3 - low) / 0.3 * (0.55 + 0.25 * Math.sin(time * 6)) : 0;
    this.vignRed.setPosition(cx, cy).setDisplaySize(vw * 1.1, vh * 1.1).setAlpha(this.settings.reduceFlash ? pulse * 0.5 : pulse);
    if (this.freezeA > 0 || w.freezeT > 0) { this.freezeA = w.freezeT > 0 ? Math.min(1, w.freezeT) : Math.max(0, this.freezeA - dt * 2); }
    const fa = Math.max(this.flashA, this.freezeA * 0.18);
    this.flash.setPosition(cx, cy).setDisplaySize(vw + 4, vh + 4).setTint(this.flashA >= this.freezeA * 0.18 ? this.flashCol : COL.elem[2]).setAlpha(fa);
    if (!paused) this.flashA = Math.max(0, this.flashA - dt * 3.2);
    if (this.fog && this.mist) {
      // Sichtloch ≈ Zielreichweite; Textur: klar bis ~45 px vom Mittelpunkt (von 128)
      const size = Math.max((256 * w.targetRange) / 45, big * 1.7);
      this.fog.setPosition(w.px, w.py).setDisplaySize(size, size);
      this.mist.setPosition(vx, vy).setOrigin(0, 0).setSize(vw, vh).setTilePosition(vx * 0.6 + time * 9, vy * 0.6 + time * 4);
    }
  }

  private drawDecor(x0: number, y0: number, x1: number, y1: number, time: number): void {
    // Lebendiger Boden: Datenpulse auf Leitungen, drehende Lüfter
    const fa = this.fa, T = FLOOR, pt = this.pt, dot = this.f('fx_dot');
    const tx0 = Math.floor(x0 / T), tx1 = Math.floor(x1 / T), ty0 = Math.floor(y0 / T), ty1 = Math.floor(y1 / T);
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const bx = tx * T, by = ty * T;
      for (const fan of fa.fans) {
        const x = bx + fan.x, y = by + fan.y;
        if (x + fan.r < x0 || x - fan.r > x1 || y + fan.r < y0 || y - fan.r > y1) continue;
        this.ground.get().setFrame(this.f('fan_rotor')).setPosition(x, y).setScale((fan.r * 2 - 4) / 48).setRotation(time * 5 * fan.dir).setAlpha(0.55).setTint(0x9ab4c4).setFlipX(false);
      }
      for (let pi = 0; pi < fa.paths.length; pi++) {
        // waagerechte Pfade laufen über Kachelgrenzen weiter: Versatz nur je Zeile, senkrechte nur je Spalte
        const p = fa.paths[pi];
        for (let k = 0; k < p.n; k++) {
          const d = time * p.speed + (k / p.n) * p.len + pi * 37 + (p.pts[1] === p.pts[3] ? ty * 53 : tx * 91);
          for (let tr = 0; tr < 3; tr++) {
            along(p, d - tr * 3, pt);
            const x = bx + pt.x, y = by + pt.y;
            if (x < x0 || x > x1 || y < y0 || y > y1) continue;
            this.ground.get().setFrame(dot).setPosition(x, y).setScale(tr ? 0.5 : 1).setRotation(0).setAlpha(tr ? 0.45 / tr : 0.9).setTint(p.col).setFlipX(false);
          }
        }
      }
    }
    // Deko: selten, damit der Boden für sich spricht
    const C = 128;
    const cx0 = Math.floor(x0 / C), cx1 = Math.floor(x1 / C), cy0 = Math.floor(y0 / C), cy1 = Math.floor(y1 / C);
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      let h = (cx * 374761393 + cy * 668265263) ^ 0x5bd1e995; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
      const r = (h >>> 0) / 4294967296;
      if (r > 0.16) continue;
      const k = (h >>> 8) % 6, ox = ((h >>> 12) & 63) + 32, oy = ((h >>> 18) & 63) + 32;
      const img = this.ground.get();
      img.setFrame(this.fDecor[k]).setPosition(cx * C + ox, cy * C + oy).setScale(1).setRotation(0).setAlpha(0.85).setTint(0xffffff).setFlipX(((h >>> 24) & 1) === 1);
    }
  }
  private accent(): number { return this.w.stage.accent || 0x00ffd0; }

  private drawFeature(x0: number, y0: number, x1: number, y1: number, time: number): void {
    const w = this.w;
    for (const c of w.cracks) {
      if (c.x + c.w / 2 < x0 || c.x - c.w / 2 > x1 || c.y + c.h / 2 < y0 || c.y - c.h / 2 > y1) continue;
      const img = this.ground.get();
      const horiz = c.w > c.h;
      img.setFrame(this.f('crack')).setPosition(c.x, c.y).setRotation(horiz ? 0 : Math.PI / 2).setScale((horiz ? c.w : c.h) / 32, (horiz ? c.h : c.w) / 16).setAlpha(1).setTint(0xffffff).setFlipX(false);
      const g = this.glow.get(); g.setPosition(c.x, c.y).setRotation(horiz ? 0 : Math.PI / 2).setScale((horiz ? c.w : c.h) / 40, (horiz ? c.h : c.w) / 40).setTint(0xffc847).setAlpha(0.35 + 0.25 * Math.sin(time * 9 + c.x));
    }
    for (const p of w.portals) {
      if (p.x < x0 || p.x > x1 || p.y < y0 || p.y > y1) continue;
      const img = this.ground.get();
      img.setFrame(this.fPortal[Math.floor(time * 8) % 4]).setPosition(p.x, p.y).setScale(1.3).setRotation(0).setAlpha(w.portalCd > 0 ? 0.5 : 1).setTint(0xffffff).setFlipX(false);
      const g = this.glow.get(); g.setPosition(p.x, p.y).setScale(1.3).setRotation(0).setTint(0xa35cff).setAlpha(0.6);
    }
    if (w.relic && !w.relic.taken) {
      const r = w.relic;
      if (r.x > x0 && r.x < x1 && r.y > y0 && r.y < y1) {
        const bob = Math.sin(time * 3) * 2;
        this.ground.get().setFrame(this.f('relic_base')).setPosition(r.x, r.y + 4).setScale(1.5).setRotation(0).setAlpha(1).setTint(0xffffff).setFlipX(false);
        this.pick.get().setFrame(this.f('icon_r_' + r.id)).setPosition(r.x, r.y - 10 + bob).setScale(1).setRotation(0).setAlpha(1).setTint(0xffffff).setFlipX(false);
        this.glow.get().setPosition(r.x, r.y - 8).setScale(1.6 + 0.2 * Math.sin(time * 4)).setRotation(0).setTint(0xffd23f).setAlpha(0.7);
      }
    }
  }

  private drawHazards(time: number): void {
    const w = this.w, g = this.gfx;
    for (let i = 0; i < w.hAlive.length; i++) {
      if (!w.hAlive[i]) continue;
      const f = 1 - w.hT[i] / Math.max(0.01, w.hDur[i]), r = w.hR[i];
      g.fillStyle(COL.tele, 0.12 + 0.2 * f); g.fillCircle(w.hX[i], w.hY[i], r);
      g.lineStyle(1.5, COL.tele, 0.6 + 0.4 * Math.sin(time * 20)); g.strokeCircle(w.hX[i], w.hY[i], r);
      g.fillStyle(COL.tele, 0.35); g.fillCircle(w.hX[i], w.hY[i], r * f);
    }
    for (let i = 0; i < w.bAlive.length; i++) {
      if (!w.bAlive[i]) continue;
      const e = w.bE[i]; if (e < 0 || !w.eAlive[e]) continue;
      const ox = w.eX[e], oy = w.eY[e], a = w.bAng[i], len = w.bLen[i];
      if (w.bTele[i] > 0) {
        const f = 1 - w.bTele[i] / Math.max(0.01, w.bTeleMax[i]);
        g.lineStyle(1 + f * 2, COL.tele, 0.35 + 0.5 * f);
        g.lineBetween(ox, oy, ox + Math.cos(a) * len, oy + Math.sin(a) * len);
      } else {
        const img = this.proj.get();
        img.setFrame(this.f('fx_white')).setOrigin(0, 0.5).setPosition(ox, oy).setRotation(a).setScale(len / 4, w.bW[i] / 4).setTint(0xff6b8a).setAlpha(0.85).setFlipX(false);
        const core = this.proj.get();
        core.setFrame(this.f('fx_white')).setOrigin(0, 0.5).setPosition(ox, oy).setRotation(a).setScale(len / 4, w.bW[i] / 10).setTint(0xffffff).setAlpha(1).setFlipX(false);
        for (let k = 0; k < 5; k++) { const gl = this.glow.get(); const d = (k + 0.5) / 5 * len; gl.setPosition(ox + Math.cos(a) * d, oy + Math.sin(a) * d).setScale(w.bW[i] / 22).setRotation(0).setTint(COL.danger).setAlpha(0.6); }
      }
    }
    for (const d of w.dashTele) {
      const e = d.e; if (!w.eAlive[e]) continue;
      g.lineStyle(2, COL.tele, 0.5 + 0.3 * Math.sin(time * 25));
      g.lineBetween(w.eX[e], w.eY[e], d.x, d.y);
    }
  }

  private drawPickups(x0: number, y0: number, x1: number, y1: number, time: number): void {
    const w = this.w;
    for (let i = 0; i < w.gHigh; i++) {
      if (!w.gAlive[i]) continue;
      const x = w.gX[i], y = w.gY[i];
      if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      const v = w.gVal[i], k = v >= 15 ? 2 : v >= 3 ? 1 : 0;
      const bob = Math.sin(time * 4 + i) * 1.2;
      this.pick.get().setFrame(this.fGem[k]).setPosition(x, y + bob).setScale(v >= 60 ? 1.5 : 1).setRotation(0).setAlpha(1).setTint(0xffffff).setFlipX(false);
      if (k > 0) this.glow.get().setPosition(x, y + bob).setScale(k === 2 ? 0.6 : 0.35).setRotation(0).setTint(COL.gem[k]).setAlpha(0.3);
    }
    for (let i = 0; i < w.kHigh; i++) {
      if (!w.kAlive[i]) continue;
      const x = w.kX[i], y = w.kY[i];
      if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      const id = ITEMS[w.kType[i]].id;
      const bob = Math.sin(time * 3 + i) * 2;
      const img = this.pick.get();
      if (id === 'chest') img.setFrame(this.fChest[0]).setScale(1.2);
      else img.setFrame(this.fItem[w.kType[i]]).setScale(1);
      img.setPosition(x, y + bob - 2).setRotation(0).setAlpha(1).setTint(0xffffff).setFlipX(false);
      this.glow.get().setPosition(x, y + bob).setScale(id === 'chest' ? 1.2 : 0.7).setRotation(0).setTint(id === 'chest' ? 0xe9c160 : id === 'heal' ? COL.heal : 0xffffff).setAlpha(0.28 + 0.08 * Math.sin(time * 3 + i));
    }
  }

  private drawEnemies(x0: number, y0: number, x1: number, y1: number, time: number): void {
    const w = this.w;
    const bars = this.settings.enemyBars, batt = this.f('hp_batt'), white = this.f('fx_white');
    let nBars = 0;
    for (let e = 0; e < w.eHigh; e++) {
      if (!w.eAlive[e]) continue;
      const x = w.eX[e], y = w.eY[e];
      if (x < x0 - 60 || x > x1 + 60 || y < y0 - 60 || y > y1 + 60) continue;
      const type = w.eType[e];
      const img = this.enemy.get();
      let tint = 0xffffff, alpha = 1, scale = w.eScale[e] || 1, rot = 0;
      if (type === TYPE_PILLAR) {
        img.setFrame(this.f('pillar')).setPosition(x, y - 8);
        const gl = this.glow.get(); gl.setPosition(x, y - 14).setScale(0.8).setRotation(0).setTint(this.accent()).setAlpha(0.5 + 0.2 * Math.sin(time * 3 + e));
      } else if (type >= TYPE_BOSS) {
        const bi = type - TYPE_BOSS;
        img.setFrame(this.fBoss[bi][Math.floor(time * 5 + e) & 3]).setPosition(x, y - 6);
        const sh = this.ground.get(); sh.setFrame(this.f('fx_shadow')).setPosition(x, y + w.eR[e] * 0.7).setScale(w.eR[e] / 6, w.eR[e] / 10).setRotation(0).setAlpha(0.5).setTint(0xffffff).setFlipX(false);
        scale = 1;
      } else {
        const fr = this.fEnemy[type];
        img.setFrame(fr[(Math.floor(time * 7 + e * 0.37)) & 3]).setPosition(x, y - 2);
        const age = time - w.eSpawnT[e];
        if (age < 0.25) { scale *= 0.4 + age * 2.4; alpha = age * 4; }
        if (w.eElite[e]) { const gl = this.glow.get(); gl.setPosition(x, y).setScale(1.0 * scale).setRotation(0).setTint(0xe9c160).setAlpha(0.3 + 0.08 * Math.sin(time * 4 + e)); }
        if (w.eState[e] === 9) alpha = 0.3;
        const ai = ENEMIES[type].ai;
        if (ai === 'explode' && w.eState[e] === 1) tint = (Math.floor(time * 16) & 1) ? 0xff5050 : 0xffffff;
        if (ai === 'charge' && w.eState[e] === 1) rot = Math.sin(time * 50) * 0.12;
        if (ai === 'teleport' && w.eState[e] === 1) { const m = this.ground.get(); m.setFrame(this.f('fx_target')).setPosition(w.eT2[e], w.eT3[e]).setScale(1).setRotation(time * 4).setAlpha(0.6).setTint(0xa35cff).setFlipX(false); }
      }
      // Status-Färbung
      if (w.sFrozenT[e] > 0) tint = 0x9fe8ff;
      else if (w.sBurnT[e] > 0 && (Math.floor(time * 10 + e) & 1)) tint = 0xffa070;
      else if (w.sVirusN[e] >= 1) tint = 0xc8ff9a;
      else if (w.sShadowN[e] >= 1) tint = 0xc8a0ff;
      else if (w.sChill[e] > 0 || w.sSlowT[e] > 0) tint = 0xc0f0ff;
      img.setScale(scale).setRotation(rot).setAlpha(alpha).setFlipX(w.eFace[e] < 0);
      if (w.eFlash[e] > 0.075) img.setTintFill(0xd6d2e0); else img.setTint(tint);
      // Lebensbalken als kleine Batterie über dem Kopf, sobald der Gegner Schaden hat
      // (Eliten zeigen ihn immer, sie halten viel aus)
      if (bars && type !== TYPE_PILLAR && type < TYPE_BOSS && (w.eHp[e] < w.eMax[e] || w.eElite[e]) && nBars < 500) {
        const f = Math.max(0, w.eHp[e] / w.eMax[e]);
        const by = Math.round(y - 2 - (img.frame.height * scale) / 2 - 6), bx = Math.round(x) - 7;
        this.bars.get().setFrame(batt).setOrigin(0, 0).setPosition(bx, by).setScale(1).setRotation(0).setAlpha(0.9 * alpha).setTint(0xffffff).setFlipX(false);
        const fill = this.bars.get();
        fill.setFrame(white).setOrigin(0, 0).setPosition(bx + 1, by + 1).setScale(Math.max(0.25, (11 * f) / 4), 0.75).setRotation(0).setAlpha(alpha)
          .setTint(w.eElite[e] ? 0xe0b860 : f > 0.5 ? 0x6cc48a : f > 0.2 ? 0xd9b95a : 0xc95a5a).setFlipX(false);
        nBars++;
      }
    }
  }

  private drawPlayer(dt: number, time: number, paused: boolean): void {
    const w = this.w;
    // Schrittspuren
    if (!paused && Math.abs(w.moveX) + Math.abs(w.moveY) > 1) {
      this.stepT -= dt;
      if (this.stepT <= 0) { this.stepT = 0.16; const k = this.stepI++ & 15, side = this.stepI & 1 ? 3 : -3; this.steps[k * 3] = w.px + side * -w.faceY; this.steps[k * 3 + 1] = w.py + 6 + side * w.faceX * 0.5; this.steps[k * 3 + 2] = time; }
    }
    const acc = this.accent(), dot = this.f('fx_dot');
    for (let k = 0; k < 16; k++) {
      const age = time - this.steps[k * 3 + 2];
      if (age < 0 || age > 1.4 || this.steps[k * 3 + 2] === 0) continue;
      this.ground.get().setFrame(dot).setOrigin(0.5).setPosition(this.steps[k * 3], this.steps[k * 3 + 1]).setScale(1.5 - age * 0.5).setRotation(0).setAlpha(0.4 * (1 - age / 1.4)).setTint(acc).setFlipX(false);
    }
    const moving = Math.abs(w.moveX) + Math.abs(w.moveY) > 1;
    if (moving && !paused) this.walk += dt * 9; else if (!moving) this.walk = 0;
    const frame = moving ? Math.floor(this.walk) & 3 : 0;
    const bob = moving ? 0 : Math.round(Math.sin(time * 3) * 0.6);
    const py = Math.round(w.py) - 4 + bob + (w.inTrench ? 3 : 0);
    if (this.fDir.length) this.alive(w, time, moving);
    else this.player.setFrame(this.fChar[frame]).setPosition(Math.round(w.px), py).setOrigin(0.5).setScale(1).setRotation(0).setFlipX(w.faceX < -0.1);
    this.player.setAlpha(w.invuln > 0 && (Math.floor(time * 20) & 1) ? 0.45 : 1);
    if (w.invuln > PLAYER.invuln - 0.1 && w.invuln <= PLAYER.invuln) this.player.setTintFill(0xffffff); else this.player.setTint(w.slowT > 0 ? 0xb0e8ff : w.inTrench ? 0xa8a8b8 : 0xffffff);
    this.pShadow.setPosition(Math.round(w.px), Math.round(w.py) + 7).setAlpha(0.55);
    const hp = Math.max(0, w.hp / w.stats.maxHp);
    const bw = 18;
    this.hpBack.setPosition(Math.round(w.px - bw / 2) - 1, Math.round(w.py) + 12).setScale((bw + 2) / 4, 4 / 4);
    this.hpFill.setPosition(Math.round(w.px - bw / 2), Math.round(w.py) + 12).setScale((bw * hp) / 4, 2 / 4).setTint(hp < 0.3 ? 0xff4a4a : hp < 0.6 ? 0xffc847 : 0x3fd17a);
    const OX = [1, -1, 0, 0], OY = [0, 0, 1, -1];
    for (let k = 0; k < 4; k++) this.outline[k].setFrame(this.player.frame).setOrigin(this.player.originX, this.player.originY).setScale(this.player.scaleX, this.player.scaleY).setRotation(this.player.rotation).setPosition(this.player.x + OX[k], this.player.y + OY[k]).setFlipX(this.player.flipX).setAlpha(w.dead ? 0 : this.player.alpha * 0.85);
    if (w.dead) this.player.setAlpha(0);
  }

  private drawProjectiles(x0: number, y0: number, x1: number, y1: number, time: number): void {
    const w = this.w;
    let glows = 0, band = false;
    for (let i = 0; i < w.pHigh; i++) {
      if (!w.pAlive[i]) continue;
      const m = w.pMotion[i];
      let x = w.pX[i], y = w.pY[i];
      const big = m === M.BEAM || m === M.AURA || m === M.RING || m === M.ZONE || m === M.SLASH;
      if (!big && (x < x0 || x > x1 || y < y0 || y > y1)) continue;
      const fr = this.f(spriteName(w.pSprite[i]));
      const elemCol = COL.elem[w.pElem[i]] ?? 0xffffff;
      const life = w.pLife[i], max = w.pMax[i];
      const L = m === M.AURA || m === M.BEAM || m === M.NODE || m === M.DRONE || m === M.MOEBIUS ? 1 : Math.min(1, life / 0.18);
      let img: Phaser.GameObjects.Image;
      switch (m) {
        case M.AURA: {
          img = this.ground.get();
          const s = (w.pR[i] * 2) / fr.width;
          img.setFrame(fr).setOrigin(0.5).setPosition(w.px, w.py).setScale(s * (1 + 0.03 * Math.sin(time * 5))).setRotation(time * 0.6).setAlpha(0.38).setTint(0xffffff).setFlipX(false);
          continue;
        }
        case M.ZONE: {
          img = this.ground.get();
          const s = (w.pR[i] * 2) / fr.width;
          img.setFrame(fr).setOrigin(0.5).setPosition(x, y).setScale(s, s * 0.85).setRotation(0).setAlpha(Math.min(0.85, life * 2, (max - life) * 6)).setTint(0xffffff).setFlipX(false);
          continue;
        }
        case M.BEAM: {
          const a = w.pA[i], len = w.pC[i];
          img = this.proj.get();
          img.setFrame(fr).setOrigin(0, 0.5).setPosition(w.px, w.py).setRotation(a).setScale(len / fr.width, (w.pR[i] * 2) / fr.height).setAlpha(0.55 + 0.05 * Math.sin(time * 9 + i)).setTint(w.pElem[i] === 6 ? 0xa890d0 : 0xd8d2b8).setFlipX(false);
          if (glows < 260) { const g = this.glow.get(); glows++; g.setPosition(w.px + Math.cos(a) * len * 0.5, w.py + Math.sin(a) * len * 0.5).setScale(w.pR[i] / 10).setRotation(0).setTint(elemCol).setAlpha(0.1); }
          continue;
        }
        case M.RING: {
          if (w.pB[i] > 0) continue;
          img = this.proj.get();
          img.setFrame(fr).setOrigin(0.5).setPosition(x, y).setScale(w.pScale[i]).setRotation(0).setAlpha(Math.max(0, 1 - w.pA[i] / Math.max(1, w.pC[i])) * 0.9 + 0.1).setTint(w.pElem[i] === 2 ? 0x9fe8ff : 0xffffff).setFlipX(false);
          continue;
        }
        case M.SLASH: {
          const a = w.pA[i], f = 1 - life / max;
          img = this.proj.get();
          const s = (w.pR[i] * 1.15) / fr.width;
          img.setFrame(fr).setOrigin(0.5).setPosition(w.px + Math.cos(a) * w.pR[i] * 0.55, w.py + Math.sin(a) * w.pR[i] * 0.55).setRotation(a).setScale(s * (0.85 + f * 0.3)).setAlpha(Math.min(0.85, life * 8)).setTint(0xffffff).setFlipX(false);
          continue;
        }
        case M.STRIKE: {
          // Zielmarke, kurz vor Einschlag fällt der Strahl
          const g = this.ground.get();
          g.setFrame(this.f('fx_target')).setOrigin(0.5).setPosition(x, y).setScale(Math.max(0.6, w.pR[i] / 10)).setRotation(time * 3).setAlpha(0.7).setTint(elemCol).setFlipX(false);
          if (life < 0.18) { img = this.proj.get(); img.setFrame(fr).setOrigin(0.5, 1).setPosition(x, y - life * 400).setScale(w.pScale[i] || 1).setRotation(0).setAlpha(1).setTint(0xffffff).setFlipX(false); }
          continue;
        }
        case M.LOB: {
          const f = 1 - life / max, h = Math.sin(f * Math.PI) * 46;
          const sh = this.ground.get(); sh.setFrame(this.f('fx_shadow')).setOrigin(0.5).setPosition(x, y + 3).setScale(0.6 + f * 0.4).setRotation(0).setAlpha(0.5).setTint(0xffffff).setFlipX(false);
          y -= h;
          break;
        }
        case M.HELIX: {
          // Sprossen der Doppelhelix zur Partner-Perle
          const j = w.pTick[i] | 0;
          if (j > i && w.pAlive[j] && w.pMotion[j] === M.HELIX) {
            const dot = this.f('fx_dot'), bx = w.pX[j], by = w.pY[j];
            for (let k = 1; k <= 3; k++) { const t = k / 4; this.proj.get().setFrame(dot).setOrigin(0.5).setPosition(x + (bx - x) * t, y + (by - y) * t).setScale(1).setRotation(0).setAlpha(0.45 * L).setTint(0x9aa6b4).setFlipX(false); }
          }
          break;
        }
        case M.MOEBIUS: {
          if (!band) { band = true; this.drawMoebius(w.pB[i]); }
          break;
        }
        case M.MINE: {
          img = this.ground.get();
          const armed = w.pA[i] <= 0;
          img.setFrame(fr).setOrigin(0.5).setPosition(x, y).setScale(w.pScale[i] || 1).setRotation(0).setAlpha(Math.min(1, life * 3)).setTint(armed && (Math.floor(time * 6 + i) & 1) ? 0xffa070 : 0xffffff).setFlipX(false);
          if (armed && glows < 300) { const g = this.glow.get(); glows++; g.setPosition(x, y).setScale(0.35).setRotation(0).setTint(elemCol).setAlpha(0.35); }
          continue;
        }
      }
      img = this.proj.get();
      let rot = w.pRot[i];
      if (m === M.STRAIGHT || m === M.HOMING) rot = Math.atan2(w.pVY[i], w.pVX[i]);
      else if (m === M.BOOM || m === M.ORBIT || m === M.NODE) rot = time * 14 + i;
      else if (m === M.MINION || m === M.DRONE) rot = 0;
      img.setFrame(fr).setOrigin(0.5).setPosition(x, y).setScale(w.pScale[i] || 1).setRotation(rot).setAlpha(L).setTint(0xffffff).setFlipX(m === M.MINION && w.pVX[i] < 0);
      if (glows < 200 && (i & 3) === 0) { const g = this.glow.get(); glows++; g.setPosition(x, y).setScale(0.45 * (w.pScale[i] || 1)).setRotation(0).setTint(elemCol).setAlpha(0.3 * L); }
    }
  }

  /** Das Band der Möbiusschleife: ein einziger Strang, der zweimal um die Figur läuft, silbern in blau, mit Sprossen */
  private drawMoebius(R: number): void {
    const w = this.w, rot = moebiusRot(w.time), spin = moebiusSpin(w.time), dot = this.f('fx_dot');
    const N = 72, p = this.mp, q = this.mq;
    for (let k = 0; k < N * 2; k++) {
      const u = k / N;
      moebiusPoint(u, R, rot, spin, p);
      const t = (1 - Math.cos(Math.PI * u)) / 2;
      this.proj.get().setFrame(dot).setOrigin(0.5).setPosition(w.px + p[0], w.py + p[1]).setScale(1.2 + 0.4 * p[2]).setRotation(0)
        .setAlpha(0.45 + 0.27 * (p[2] + 1)).setTint(mix(0xe6e8f0, 0x4a97d6, t)).setFlipX(false);
      if (k < N && k % 4 === 0) {
        moebiusPoint(u + 1, R, rot, spin, q);
        for (let r = 1; r <= 3; r++) { const f = r / 4; this.proj.get().setFrame(dot).setOrigin(0.5).setPosition(w.px + p[0] + (q[0] - p[0]) * f, w.py + p[1] + (q[1] - p[1]) * f).setScale(0.6).setRotation(0).setAlpha(0.4).setTint(0x8aa3ad).setFlipX(false); }
      }
    }
  }

  /** Lift nach dem Boss: Landemarke beim Anflug, dann die Plattform mit Einstiegs-Fortschritt */
  private drawLift(time: number): void {
    const L = this.w.lift;
    if (!L) return;
    if (L.t < 0) {
      const f = 1 + L.t / 2.5;
      this.ground.get().setFrame(this.f('fx_target')).setOrigin(0.5).setPosition(L.x, L.y).setScale(1.5 + f).setRotation(time * 2).setAlpha(0.3 + 0.4 * f).setTint(0xe9c160).setFlipX(false);
      return;
    }
    const pop = Math.min(1, L.t * 3);
    this.ground.get().setFrame(this.f('lift')).setOrigin(0.5).setPosition(L.x, L.y).setScale(0.6 + 0.4 * pop).setRotation(0).setAlpha(pop).setTint(0xffffff).setFlipX(false);
    const g = this.gfx;
    g.lineStyle(1, 0xe9c160, 0.25 + 0.15 * Math.sin(time * 4)); g.strokeRect(L.x - 22, L.y - 17, 44, 34);
    if (L.prog > 0) { g.lineStyle(2, 0xf3ecba, 0.9); g.beginPath(); g.arc(L.x, L.y, 24, -Math.PI / 2, -Math.PI / 2 + (L.prog / LIFT.enterTime) * Math.PI * 2); g.strokePath(); }
  }

  /** Fertigung: Sockel (Rack oder PC), eingebaute Superchips und Grafikkarten, Einbau-Fortschritt, Wegweiser */
  private drawFab(x0: number, y0: number, x1: number, y1: number, time: number): void {
    const w = this.w, f = w.fab, g = this.gfx, has = f.chips > 0 || f.gpus > 0;
    const dot = this.f('fx_dot');
    for (let i = 0; i < f.sockets.length; i++) {
      const s = f.sockets[i];
      if (s.x < x0 - 30 || s.x > x1 + 30 || s.y < y0 - 40 || s.y > y1 + 30) continue;
      const by = s.y - 12, pop = Math.min(1, s.t * 4);
      this.ground.get().setFrame(this.f('fx_shadow')).setOrigin(0.5).setPosition(s.x, s.y + 2).setScale(1.6, 1).setRotation(0).setAlpha(0.5).setTint(0xffffff).setFlipX(false);
      this.ground.get().setFrame(this.f(s.pc ? 'socket_pc' : 'socket_rack')).setOrigin(0.5).setPosition(s.x, by).setScale(pop).setRotation(0).setAlpha(1).setTint(0xffffff).setFlipX(false);
      if (s.node) {
        const gpu = s.node === 2;
        const part = this.f(gpu ? 'part_gpu' : 'part_chip');
        const ox = s.pc && !gpu ? -3 : 0, oy = s.pc ? (gpu ? 1 : -5) : 1;
        this.ground.get().setFrame(part).setOrigin(0.5).setPosition(s.x + ox, by + oy).setScale(gpu ? (s.pc ? 0.75 : 0.62) : 0.75).setRotation(0).setAlpha(1).setTint(0xffffff).setFlipX(false);
        // Status-LEDs blinken im Takt der Rechnung
        for (let k = 0; k < (gpu ? 3 : 2); k++) {
          const on = (Math.floor(time * (gpu ? 7 : 4) + k * 1.7 + i) % 3) !== 0;
          this.ground.get().setFrame(dot).setOrigin(0.5).setPosition(s.x - 6 + k * 3, by - 11).setScale(0.5).setRotation(0).setAlpha(on ? 0.95 : 0.25).setTint(gpu ? 0x3fd3b5 : 0x6cc48a).setFlipX(false);
        }
        if (gpu) this.glow.get().setPosition(s.x, by).setScale(0.6).setRotation(0).setTint(0x3fd3b5).setAlpha(0.18 + 0.06 * Math.sin(time * 5 + i));
      } else if (has) {
        // leerer Sockel lockt: das Teil schwebt darüber, Ring am Boden, Fortschritt beim Einbau
        this.top.get().setFrame(this.f(f.gpus ? 'part_gpu' : 'part_chip')).setOrigin(0.5).setPosition(s.x, by - 22 + Math.sin(time * 3 + i) * 2).setScale(f.gpus ? 0.6 : 0.8).setRotation(0).setAlpha(0.75).setTint(0xffffff).setFlipX(false);
        const r = 16 + 2 * Math.sin(time * 4);
        g.lineStyle(1, 0x3fd3b5, 0.35); g.strokeEllipse(s.x, s.y + 2, r * 2, r);
        if (s.prog > 0) { g.lineStyle(2, 0x97d6e8, 0.9); g.beginPath(); g.arc(s.x, by, 16, -Math.PI / 2, -Math.PI / 2 + (s.prog / FAB.installTime) * Math.PI * 2); g.strokePath(); }
      }
    }
  }

  private drawShots(x0: number, y0: number, x1: number, y1: number, time: number): void {
    const w = this.w;
    for (let i = 0; i < w.qAlive.length; i++) {
      if (!w.qAlive[i]) continue;
      const x = w.qX[i], y = w.qY[i];
      if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      const img = this.shot.get();
      img.setFrame(this.f(spriteName(w.qSprite[i]))).setOrigin(0.5).setPosition(x, y).setRotation(Math.atan2(w.qVY[i], w.qVX[i])).setScale(1).setAlpha(1).setTint(0xffffff).setFlipX(false);
      const g = this.glow.get(); g.setPosition(x, y).setScale(w.qR[i] / 10 + 0.06 * Math.sin(time * 8 + i)).setRotation(0).setTint(COL.danger).setAlpha(0.5);
    }
  }

  /** Wegweiser zum nächsten leeren Sockel (solange Teile bereitliegen) und zum Lift */
  private drawSocketArrow(vx: number, vy: number, vw: number, vh: number, time: number): void {
    const w = this.w;
    if (w.lift && w.lift.t >= 0) this.edgeArrow(vx, vy, vw, vh, time, w.lift.x, w.lift.y, 0xe9c160, 'icon_ui_level', 1);
    if (!w.fab.chips && !w.fab.gpus) return;
    const s = nearestSocket(w);
    if (s) this.edgeArrow(vx, vy, vw, vh, time, s.x, s.y, 0x3fd3b5, w.fab.gpus ? 'part_gpu' : 'part_chip', w.fab.gpus ? 0.6 : 0.8);
  }
  private edgeArrow(vx: number, vy: number, vw: number, vh: number, time: number, tx: number, ty: number, tint: number, frame: string, fs: number): void {
    const cx = vx + vw / 2, cy = vy + vh / 2, dx = tx - cx, dy = ty - cy;
    if (Math.abs(dx) < vw / 2 - 10 && Math.abs(dy) < vh / 2 - 10) return;
    const a = Math.atan2(dy, dx), m = 22, hx = vw / 2 - m, hy = vh / 2 - m;
    const k = Math.min(hx / Math.abs(Math.cos(a) || 1e-6), hy / Math.abs(Math.sin(a) || 1e-6));
    const x = cx + Math.cos(a) * k, y = cy + Math.sin(a) * k;
    this.top.get().setFrame(this.f('fx_arrow')).setOrigin(0.5).setPosition(x, y).setRotation(a).setScale(1.2 + 0.12 * Math.sin(time * 6)).setAlpha(0.9).setTint(tint).setFlipX(false);
    this.top.get().setFrame(this.f(frame)).setOrigin(0.5).setPosition(x - Math.cos(a) * 16, y - Math.sin(a) * 16).setRotation(0).setScale(fs).setAlpha(0.95).setTint(0xffffff).setFlipX(false);
  }

  private drawRelicArrow(vx: number, vy: number, vw: number, vh: number, time: number): void {
    const w = this.w, r = w.relic;
    if (!r || r.taken) return;
    const cx = vx + vw / 2, cy = vy + vh / 2, dx = r.x - cx, dy = r.y - cy;
    if (Math.abs(dx) < vw / 2 - 10 && Math.abs(dy) < vh / 2 - 10) return;
    const a = Math.atan2(dy, dx);
    const m = 22, hx = vw / 2 - m, hy = vh / 2 - m;
    const k = Math.min(hx / Math.abs(Math.cos(a) || 1e-6), hy / Math.abs(Math.sin(a) || 1e-6));
    const x = cx + Math.cos(a) * k, y = cy + Math.sin(a) * k;
    const img = this.top.get();
    img.setFrame(this.f('fx_arrow')).setOrigin(0.5).setPosition(x, y).setRotation(a).setScale(1.4 + 0.15 * Math.sin(time * 6)).setAlpha(1).setTint(0xffd23f).setFlipX(false);
    const ic = this.top.get();
    ic.setFrame(this.f('icon_r_' + r.id)).setOrigin(0.5).setPosition(x - Math.cos(a) * 16, y - Math.sin(a) * 16).setRotation(0).setScale(0.75).setAlpha(0.9).setTint(0xffffff).setFlipX(false);
  }
}
