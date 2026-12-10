/**
 * Trailer: Steuerung im laufenden Spiel (nur über den Dev-Server eingebunden, nie im Spiel-Bundle).
 * Das Aufnahme-Skript (make.mjs) lädt diese Datei in die Spielseite und ruft window.trailer.* auf.
 *
 * - Szenen aufbauen: Figur, Sektor, Waffen, Gegnermenge, Boss
 * - Soundeffekte mitschreiben (Zeitpunkt + Name), damit sie später offline gerendert werden
 * - CSS-Animationen an die virtuelle Zeit koppeln, damit jedes Bild deterministisch ist
 */
import { audio } from '../../src/audio/audio';
import type { Sfx, SfxOpts } from '../../src/audio/api';
import { spawnEnemy } from '../../src/core/enemies';
import { spawnBoss, type BossState } from '../../src/core/boss';
import { ENEMY_INDEX } from '../../src/data/enemies';
import { STAGES } from '../../src/data/stages';
import { WEAPONS } from '../../src/data/weapons';
import type { World } from '../../src/core/world';

/* eslint-disable @typescript-eslint/no-explicit-any */
const sn = (window as any).sn;

let vt = 0;
let rec = false;
const log: [number, string, number, number][] = [];
audio.sfx = (name: Sfx, o?: SfxOpts) => { if (rec) log.push([vt, name, o?.pitch ?? 1, o?.vol ?? 1]); };
audio.music = () => undefined;

let keep = 0;
let keepTypes: string[] = [];
let boss: BossState | null = null;

const css = document.createElement('style');
css.textContent = `
  .banner, .toasts, .debug, .combo, .bossbar, .pausebtn, .xpbar .lv, #splash { display: none !important; }
  body.tr-title .t-menu, body.tr-title .t-head, body.tr-title .t-foot, body.tr-title .t-tag { visibility: hidden !important; }
  body.tr-title .t-main { position: absolute !important; left: 0; right: 0; top: var(--tr-top, 49%); align-items: center !important; justify-content: flex-start !important; padding: 0 !important; }
  body.tr-title .t-logo { will-change: transform, opacity; }
`;
document.head.appendChild(css);

function w(): World { return sn.scene.w as World; }

/** Gegnerarten eines Sektors (aus allen Wellen) */
function stageTypes(stage: string): string[] {
  const st = STAGES.find((s) => s.id === stage)!;
  const set = new Set<string>();
  for (const seg of st.waves) for (const [id] of seg.mix) set.add(id);
  return [...set].filter((id) => ENEMY_INDEX[id] !== undefined);
}

function spawnAround(n: number, rMin: number, rMax: number): void {
  const W = w();
  for (let k = 0; k < n && W.eCount < 900; k++) {
    const a = Math.random() * Math.PI * 2, d = rMin + Math.random() * (rMax - rMin);
    const type = keepTypes[(Math.random() * keepTypes.length) | 0];
    spawnEnemy(W, ENEMY_INDEX[type], W.px + Math.cos(a) * d, W.py + Math.sin(a) * d, Math.random() < 0.03, 1.4);
  }
}

export interface RunOpts {
  char: string; stage: string;
  /** Sekunden vorspulen (Bot spielt, wählt Upgrades) */
  fast?: number;
  /** nur diese Waffen (ersetzt alles) */
  weapons?: string[];
  /** Gegner ständig auf diese Zahl auffüllen */
  keep?: number;
  /** am Start schon so viele in der Nähe */
  crowd?: number;
  zoom?: number;
}

const trailer = {
  /** Neuen Lauf aufbauen */
  run(o: RunOpts): void {
    const sc = sn.scene, app = sn.app;
    document.body.classList.remove('tr-title');
    document.querySelectorAll('#ui > .overlay').forEach((el) => el.remove());
    app.save.tutorialDone = true;
    app.save.settings.showFps = false;
    app.save.settings.dmgNumbers = true;
    app.hideMenu();
    if (sc.w) sc.hud.hide();
    sc.bot = true;
    sc.start({ char: o.char, stage: o.stage, hard: false });
    const W = w();
    W.hurt = () => undefined;
    if (o.fast) sc.fast(o.fast);
    W.hp = W.stats.maxHp;
    W.gainXp = () => undefined;
    Object.defineProperty(W, 'pendingLevels', { get: () => 0, set: () => undefined, configurable: true });
    Object.defineProperty(W, 'pendingChest', { get: () => 0, set: () => undefined, configurable: true });
    if (o.weapons) {
      for (const inst of [...W.weapons]) W.removeWeapon(inst);
      for (const id of o.weapons) W.addWeapon(id);
    }
    keepTypes = stageTypes(o.stage);
    keep = o.keep ?? 0;
    if (o.crowd) spawnAround(o.crowd, 70, 260);
    const z = o.zoom ?? 3;
    sc.cameras.main.setZoom(z); sc.view.zoom = z;
    boss = null;
  },

  /** Boss in die Nähe setzen; hpMul hält ihn die Szene über am Leben */
  boss(id: string, hpMul = 40): void {
    const W = w();
    boss = spawnBoss(W, id, hpMul);
    if (!boss) throw new Error('Boss fehlt: ' + id);
    const e = boss.e;
    W.eX[e] = W.px + 120; W.eY[e] = W.py - 30;
    boss.timer = 0.6;
  },

  /** Titelbild ohne Menü (für Anfang und Ende) */
  title(top = 49): void {
    const sc = sn.scene;
    if (sc.w) sc.leave('title'); else sn.app.show('title');
    document.body.classList.add('tr-title');
    document.body.style.setProperty('--tr-top', top + '%');
  },
  /** Logo einblenden: k = Sekunden seit Szenenbeginn (ganzzahlige Pixel, damit es scharf bleibt) */
  logo(k: number): void {
    const el = document.querySelector<HTMLElement>('.t-logo');
    if (!el) return;
    const x = Math.min(1, Math.max(0, (k - 0.7) / 0.8)), e = 1 - (1 - x) ** 3;
    el.style.opacity = String(x);
    el.style.transform = `translateY(${Math.round((1 - e) * 36)}px)`;
  },

  /** Vor jedem Bild: Zeit setzen, Gegner auffüllen, Boss wach halten */
  tick(t: number): void {
    vt = t;
    const W = sn.scene.w as World | null;
    if (!W) return;
    if (keep > 0 && W.eCount < keep) spawnAround(Math.min(40, keep - W.eCount), 210, 340);
    if (boss && W.eAlive[boss.e]) {
      // Boss nicht zu weit weglaufen lassen: Spieler bleibt in seiner Nähe
      const dx = W.eX[boss.e] - W.px, dy = W.eY[boss.e] - W.py, d = Math.hypot(dx, dy);
      if (d > 190) { W.eX[boss.e] = W.px + dx / d * 190; W.eY[boss.e] = W.py + dy / d * 190; }
      if (W.eHp[boss.e] < W.eMax[boss.e] * 0.25) W.eHp[boss.e] = W.eMax[boss.e] * 0.6;
    }
  },

  /** CSS-Animationen auf virtuelle Zeit stellen */
  anim(t: number): void {
    for (const a of document.getAnimations()) {
      const x = a as Animation & { _t0?: number };
      if (x._t0 === undefined) x._t0 = t;
      x.pause();
      x.currentTime = (t - x._t0) * 1000;
    }
  },

  record(on: boolean): void { rec = on; },
  takeLog(): [number, string, number, number][] { return log.splice(0, log.length); },

  specials(): string[] { return WEAPONS.filter((x) => x.special).map((x) => x.id); },
};

(window as any).trailer = trailer;
