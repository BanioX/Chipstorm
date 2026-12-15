/**
 * Die eine Phaser-Szene: führt den Lauf in festen Schritten (1/60 s), verbindet Eingabe, Welt, Darstellung und Lauf-Oberfläche.
 * Unterbrechungen (Level-up, Truhe, Pause, Ende) halten die Simulation an.
 */
import { nav } from '../ui/nav';
import Phaser from 'phaser';
import type { App, RunHost } from '../app';
import { World, type RunConfig } from '../core/world';
import { FX } from '../core/fx';
import { ITEMS } from '../data/relics';
import { BOSSES } from '../data/bosses';
import { applyRun, relicFor } from '../core/save';
import { makeTextures } from './textures';
import { setColorblind } from './colors';
import { View } from './view';
import { FONT_CHARS, FONT_W, FONT_H } from '../art/font';
import { input } from '../input/input';
import { audio } from '../audio/audio';
import type { Track } from '../audio/api';
import { Hud } from '../ui/run/hud';
import { openLevelUp } from '../ui/run/levelup';
import { openChest } from '../ui/run/chest';
import { openLift } from '../ui/run/lift';
import { descend } from '../core/lift';
import { openPause } from '../ui/run/pause';
import { openResults } from '../ui/run/results';
import { Tutorial } from '../ui/run/tutorial';
import { Debug } from '../ui/run/debug';
import { stressFill } from './stress';
import { botSteer, botChoose } from '../core/bot';
import { t } from '../i18n';
import { toast } from '../ui/dom';
import { RUN_LENGTH } from '../data/stages';

const STEP = 1 / 60;

export class RunScene extends Phaser.Scene implements RunHost {
  w: World | null = null;
  view!: View;
  hud!: Hud;
  private acc = 0;
  private navSeq = -1;
  /** offene Unterbrechung (Level-up, Truhe, Pause, Ergebnis) */
  blocked: string | null = null;
  private debug!: Debug;
  private tut: Tutorial | null = null;
  private bossesSeen = new Set<string>();
  private itemsSeen = new Set<string>();
  private overT = 0;
  private lastOpts = { char: 'bit', stage: 'hall', hard: false };
  stress = false;
  /** Testhilfe: ?bot steuert automatisch und wählt Upgrades selbst */
  bot = false;
  stepMs = 0;
  speed = 1;

  constructor(readonly app: App, private atlasJson: object, private progress: (p: number) => void, private ready: () => void) {
    super({ key: 'run' });
  }

  preload(): void {
    this.load.on('progress', (p: number) => this.progress(p));
    this.load.atlas('atlas', 'assets/atlas.png', this.atlasJson);
  }

  create(): void {
    makeTextures(this);
    const fr = this.textures.getFrame('atlas', 'font');
    this.cache.bitmapFont.add('dmg', Phaser.GameObjects.RetroFont.Parse(this, {
      image: 'atlas', width: FONT_W, height: FONT_H, chars: FONT_CHARS, charsPerRow: FONT_CHARS.length,
      'offset.x': fr.cutX, 'offset.y': fr.cutY, 'spacing.x': 0, 'spacing.y': 0, lineSpacing: 0,
    }));
    this.view = new View(this);
    this.view.onEvent = (ty, a, b) => this.onEvent(ty, a, b);
    this.hud = new Hud(this.app, this);
    this.debug = new Debug(this);
    this.app.run = this;
    this.scale.on('resize', () => this.fitZoom());
    this.fitZoom();
    input.onNav((e) => {
      if (!this.w) return;
      if (e === 'debug' && this.w) { this.setFps(!this.app.save.settings.showFps); this.app.save.settings.showFps = !this.app.save.settings.showFps; this.app.persist(); }
      if (e === 'pause' && input.seq !== this.navSeq && !this.blocked && !this.w.over) this.pause();
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.w && !this.blocked && !this.w.over) this.pause(); });
    window.addEventListener('blur', () => { if (this.w && !this.blocked && !this.w.over && input.device !== 'touch') this.pause(); });
    const qs = new URLSearchParams(location.search);
    this.stress = qs.has('stress');
    this.bot = qs.has('bot');
    (window as unknown as { sn: Record<string, unknown> }).sn = Object.assign((window as unknown as { sn?: object }).sn ?? {}, { scene: this, fast: (sec: number) => this.fast(sec) });
    this.cameras.main.setVisible(false);
    this.ready();
  }

  /** Zoom: ganzzahlig in Gerätepixeln, die kurze Bildschirmseite zeigt etwa 260–400 Weltpixel */
  fitZoom(): void {
    const w = this.scale.width, h = this.scale.height;
    const z = Math.max(1, Math.round(Math.min(w, h) / 320));
    this.cameras.main.setZoom(z);
    if (this.view) this.view.zoom = z;
  }

  active(): boolean { return !!this.w; }

  /** FPS-Anzeige zeigen oder verbergen (Pause-Schalter, F3); im Stresstest bleibt sie an */
  setFps(on: boolean): void { this.debug.setVisible(on || this.stress); }

  start(opts: { char: string; stage: string; hard: boolean }): void {
    const s = this.app.save;
    this.lastOpts = { ...opts };
    setColorblind(s.settings.colorblind);
    const cfg: RunConfig = {
      char: opts.char, stage: opts.stage, hard: opts.hard, seed: (Math.random() * 2 ** 31) | 0, shop: { ...s.shop },
      relics: [...s.relics], unlockedWeapons: [...s.weapons], unlockedPassives: [...s.passives], relicToFind: relicFor(s, opts.stage),
    };
    this.w = new World(cfg);
    this.view.begin(this.w, s.settings);
    this.cameras.main.setVisible(true);
    this.cameras.main.setBackgroundColor(this.w.stage.bg);
    this.bossesSeen.clear(); this.itemsSeen.clear();
    this.acc = 0; this.blocked = null; this.overT = 0; this.speed = 1;
    this.hud.show(this.w);
    input.touchEnabled = true;
    document.body.classList.add('in-run');
    audio.music(this.w.stage.music as Track);
    audio.setIntensity(0);
    this.tut = s.tutorialDone ? null : new Tutorial(this.app, this);
    this.debug.setVisible(s.settings.showFps || this.stress);
  }

  /** Lauf beenden und zurück ins Menü */
  leave(to: 'title' | 'chars' | 'again'): void {
    this.hud.hide();
    this.tut?.destroy(); this.tut = null;
    // offene Lauf-Fenster (Level-up, Truhe, Pause, Ergebnis) gehören zum Lauf und gehen mit
    document.querySelectorAll('#ui > .overlay').forEach((el) => el.remove());
    nav.clear();
    this.w = null; this.blocked = null;
    this.cameras.main.setVisible(false);
    input.touchEnabled = false; input.hideStick();
    document.body.classList.remove('in-run');
    audio.setPaused(false); audio.setDucked(false);
    if (to === 'again') this.start(this.lastOpts);
    else this.app.show(to);
  }

  pause(): void {
    const w = this.w;
    if (!w || this.blocked) return;
    this.block('pause');
    this.navSeq = input.seq;
    audio.setPaused(true);
    openPause(this.app, this, w, () => { audio.setPaused(false); this.unblock(); }, () => this.finish(true));
  }
  block(kind: string): void { this.blocked = kind; input.touchEnabled = false; input.hideStick(); this.hud.setBlocked(true); }
  unblock(): void { this.navSeq = input.seq; this.blocked = null; input.touchEnabled = true; this.acc = 0; this.hud.setBlocked(false); }

  private onEvent(ty: number, a: number, b: number): void {
    const w = this.w; if (!w) return;
    if (ty === FX.BOSS) { const id = BOSSES[a | 0]?.id; if (id) this.bossesSeen.add(id); audio.music('boss'); this.hud.banner(t('b.' + id + '.name'), 'boss'); }
    else if (ty === FX.PICKUP && a >= 0) { const id = ITEMS[a | 0]?.id; if (id) this.itemsSeen.add(id); }
    else if (ty === FX.RELIC && w.run.relic) toast(t('relic.found', { n: t('r.' + w.run.relic + '.name') }), 'icon_r_' + w.run.relic, 3400);
    else if (ty === FX.WARN) {
      if (a === 2) this.hud.banner(t('warn.boss'), 'warn');
      else if (a === 1) this.hud.banner(t('warn.phase'), 'warn');
      else if (a === 3) this.hud.banner(t('event.' + ['encircle', 'rush', 'elitehunt', 'formation'][b | 0]), 'event');
    } else if (ty === FX.COMBO) this.hud.combo(a);
    else if (ty === FX.BOMB && a === 2) this.hud.banner(t('run.revive'), 'revive');
    else if (ty === FX.LIFT) this.hud.banner(a > 0 ? t('lift.floor', { n: a | 0 }) : t('lift.gone'), 'fab');
    else if (ty === FX.FAB && a >= 1 && a <= 4) this.hud.banner(t(['', 'fab.chip', 'fab.gpu', 'fab.installed', 'fab.installedGpu'][a | 0]), 'fab');
    this.tut?.event(ty);
  }

  update(_time: number, delta: number): void {
    input.poll(performance.now());
    const w = this.w;
    if (!w) return;
    let dt = Math.min(delta / 1000, 0.1);
    const t0 = performance.now();
    if (!this.blocked) {
      w.inX = input.move.x; w.inY = input.move.y;
      if (this.view.hitStop > 0) { this.view.hitStop -= dt; }
      else {
        this.acc += dt * this.speed;
        let steps = 0;
        while (this.acc >= STEP && steps < 5) {
          if (this.stress) stressFill(w);
          if (this.bot) { botSteer(w, { skill: 1 }); botChoose(w, { skill: 1 }); }
          w.update(STEP);
          if (this.stress) { w.pendingLevels = 0; w.pendingChest = 0; w.pendingLift = false; }
          this.acc -= STEP; steps++;
          if (w.pendingLevels > 0 || w.pendingChest > 0 || w.pendingLift || w.over) break;
        }
        if (steps >= 5) this.acc = 0;
        if (w.pendingLevels > 0 || w.pendingChest > 0 || w.pendingLift) this.acc = 0;
      }
    } else dt = 0;
    this.stepMs = this.stepMs * 0.9 + (performance.now() - t0) * 0.1;
    this.view.processFx();
    this.view.render(this.blocked ? 0 : Math.min(delta / 1000, 0.1), !!this.blocked);
    // Musik-Intensität: wächst mit der Zeit und Gegnerzahl
    audio.setIntensity(Math.min(1, w.time / RUN_LENGTH * 0.7 + w.eCount / 900));
    this.hud.update(w);
    this.tut?.update(w, delta / 1000);
    this.debug.update(w, delta);
    if (this.blocked || !this.w) return;
    // Unterbrechungen
    if (w.over) {
      this.overT += delta / 1000;
      if (this.overT > (w.won ? 0.2 : 1.1)) this.finish(false);
      return;
    }
    if (w.pendingChest > 0) {
      w.pendingChest--;
      this.block('chest');
      audio.setDucked(true);
      openChest(this.app, w, () => { audio.setDucked(false); this.unblock(); });
    } else if (w.pendingLevels > 0) {
      w.pendingLevels--;
      this.block('level');
      audio.sfx('levelup');
      audio.setDucked(true);
      this.tut?.event(-1);
      openLevelUp(this.app, w, () => { audio.setDucked(false); this.unblock(); });
    } else if (w.pendingLift) {
      w.pendingLift = false;
      this.block('lift');
      audio.setDucked(true);
      openLift(this.app, w, (boon) => { descend(w, boon); audio.setDucked(false); this.unblock(); });
    }
  }

  /** Testhilfe: Simulation ohne Bild vorspulen (Bot steuert) */
  fast(sec: number): void {
    const w = this.w; if (!w) return;
    const end = w.time + sec;
    while (w.time < end && !w.over) { botSteer(w, { skill: 1 }); botChoose(w, { skill: 1 }); w.update(STEP); w.fx.clear(); }
  }

  /** Lauf werten und Ergebnis zeigen (quit = aufgegeben) */
  finish(quit: boolean): void {
    const w = this.w;
    if (!w) return;
    this.block('results');
    const s = this.app.save;
    const res = applyRun(s, w.run, w.stage.id, w.cfg.hard, w.won && !quit, [...this.bossesSeen], w.passives.map((p) => p.id), [...this.itemsSeen]);
    if (this.tut && w.time > 60) { s.tutorialDone = true; }
    this.app.persist();
    audio.setPaused(false); audio.setDucked(false);
    audio.music(w.won && !quit ? 'victory' : 'gameover');
    openResults(this.app, w, res, w.won && !quit, (to) => this.leave(to));
  }
}
