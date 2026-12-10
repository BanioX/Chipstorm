/**
 * Trailer-Studio (nur Dev-Server): Bildtexte, Kapitel-Tafeln und Ton.
 * make.mjs öffnet scripts/trailer/studio.html, ruft window.studio.* auf und macht Screenshots.
 *
 * - caption(): Bauchbinde zu einer Szene, transparenter Hintergrund (DE oder EN)
 * - card(): Kapitel-Tafel mit Animation (Zeit über anim(t) gesteuert)
 * - renderAudio(): Musik und Soundeffekte des Spiels offline rendern, als WAV
 */
import '../../src/ui/style.css';
import { h, icon, iconFit, setAtlas } from '../../src/ui/dom';
import { setLang, t, type Lang } from '../../src/i18n';
import { WEAPONS, WEAPON_BY_ID, FUSIONS } from '../../src/data/weapons';
import { weaponIcon } from '../../src/ui/run/describe';
import { Synth } from '../../src/audio/synth';
import { SfxBank } from '../../src/audio/sfx';
import { scheduleTrack } from '../../src/audio/music';
import type { Sfx, Track } from '../../src/audio/api';

/* eslint-disable @typescript-eslint/no-explicit-any */

// ---------------------------------------------------------------- Pixelschrift für Titel (5×7)

const PF: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'], B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.####', '#....', '#....', '#....', '#....', '#....', '.####'], D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'], F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.####', '#....', '#....', '#.###', '#...#', '#...#', '.####'], H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['###', '.#.', '.#.', '.#.', '.#.', '.#.', '###'], J: ['..###', '...#.', '...#.', '...#.', '#..#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'], L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'], N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'], P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'], R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'], T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'], V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'], X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'], Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  0: ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'], 1: ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  2: ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'], 3: ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  4: ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'], 5: ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  6: ['..##.', '.#...', '#....', '####.', '#...#', '#...#', '.###.'], 7: ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  8: ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'], 9: ['.###.', '#...#', '#...#', '.####', '....#', '...#.', '.##..'],
  ' ': ['..', '..', '..', '..', '..', '..', '..'], '!': ['#', '#', '#', '#', '#', '.', '#'], '.': ['.', '.', '.', '.', '.', '.', '#'],
  ':': ['.', '#', '.', '.', '.', '#', '.'], '-': ['....', '....', '....', '####', '....', '....', '....'],
};
/** Verlauf je Glyphenzeile wie im Logo */
const GRAD = ['#ffffff', '#c6f6ff', '#7fe3ff', '#00ffd0', '#00e0e0', '#36a3ff', '#9b5cff'];

/** Titel in Pixelschrift als Canvas: Verlauf, violetter Schatten, dunkle Kontur (wie das Logo: Glyphenpixel = 2×2 Zellen) */
function pixelTitle(text: string, s: number, grad = GRAD): HTMLCanvasElement {
  const chars = [...text.toUpperCase()].map((c) => PF[c] ?? PF[' ']);
  const CELL = 2;
  const gw = chars.reduce((n, g) => n + (g[0].length + 1) * CELL, -CELL) + 1;
  const W = gw + 6, H = 7 * CELL + 7;
  const grid: (string | null)[][] = Array.from({ length: H }, () => Array(W).fill(null));
  const put = (dx: number, dy: number, col: (row: number) => string) => {
    let x = 2;
    for (const g of chars) {
      g.forEach((r, y) => {
        for (let i = 0; i < r.length; i++) if (r[i] === '#')
          for (let v = 0; v < CELL; v++) for (let u = 0; u < CELL; u++) grid[2 + y * CELL + v + dy][x + i * CELL + u + dx] = col(y * CELL + v);
      });
      x += (g[0].length + 1) * CELL;
    }
  };
  put(1, 2, () => '#2a1748');
  put(0, 1, () => '#3a1f5c');
  put(0, 0, (row) => grad[Math.min(grad.length - 1, Math.floor(row * grad.length / (7 * CELL)))]);
  const out = grid.map((r) => r.slice());
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (grid[y][x]) continue;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (grid[y + dy]?.[x + dx]) out[y][x] = '#07060c';
  }
  const c = document.createElement('canvas');
  c.width = W * s; c.height = H * s;
  const g = c.getContext('2d')!;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (out[y][x]) { g.fillStyle = out[y][x]!; g.fillRect(x * s, y * s, s, s); }
  return c;
}

// ---------------------------------------------------------------- Seite

const css = document.createElement('style');
css.textContent = `
  html, body { margin: 0; border: 0; outline: 0; width: 1920px; height: 1080px; overflow: hidden; background: transparent !important; }
  body { font-family: var(--font); color: var(--text); }
  #stage { position: absolute; inset: 0; }
  .cap { position: absolute; left: 84px; bottom: 84px; display: flex; gap: 28px; align-items: center; padding: 26px 200px 28px 34px;
    background: linear-gradient(90deg, #07060cf2 0, #0b0a12e6 calc(100% - 200px), #0b0a1200 100%); border-left: 8px solid var(--neon); min-width: 760px; }
  .cap .ic { display: grid; place-items: center; width: 128px; height: 128px; background: #120f22; border: 3px solid #2a2440; box-shadow: inset 0 0 0 3px #07060c; }
  .cap .tx { display: flex; flex-direction: column; gap: 8px; }
  .cap .tag { font-size: 26px; font-weight: 800; letter-spacing: 6px; color: var(--neon); text-transform: uppercase; }
  .cap .tag b { color: #fff; margin-left: 18px; letter-spacing: 3px; font-weight: 700; opacity: .55; }
  .cap .nm { font-size: 66px; font-weight: 900; line-height: 1; color: #fff; text-shadow: 4px 4px 0 #3a1f5c; letter-spacing: 1px; }
  .cap .ds { font-size: 29px; color: #c9c1dd; max-width: 1100px; }
  .cap .rc { display: flex; align-items: center; gap: 14px; margin-top: 6px; font-size: 38px; font-weight: 900; color: #c9c1dd; }
  .cap .rc .box { display: grid; place-items: center; width: 64px; height: 64px; background: #120f22; border: 2px solid #2a2440; }
  .cap.evo { border-left-color: var(--gold); } .cap.evo .tag { color: var(--gold); }
  .cap.fusion { border-left-color: var(--pink); } .cap.fusion .tag { color: var(--pink); }
  .cap.boss { border-left-color: var(--red); } .cap.boss .tag { color: var(--red); }
  .center { position: absolute; left: 0; right: 0; display: flex; flex-direction: column; align-items: center; gap: 22px; text-align: center; }
  .line { font-size: 44px; font-weight: 800; color: #fff; text-shadow: 0 0 18px #000, 3px 3px 0 #3a1f5c; letter-spacing: 1px; }
  .small { font-size: 32px; color: #c9c1dd; letter-spacing: 4px; text-shadow: 0 0 12px #000; }
  .url { font-size: 46px; font-weight: 800; color: var(--neon); letter-spacing: 2px; text-shadow: 0 0 20px #00ffd066, 3px 3px 0 #07060c; }
  /* Kapitel-Tafel */
  .card { position: absolute; inset: -2px; background: #07060c; overflow: hidden; }
  .card .bg { position: absolute; inset: 0; opacity: .30; filter: saturate(1.2); }
  .card .shade { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 50%, #07060c55 0%, #07060cdd 62%, #07060c 100%); }
  .card .scan { position: absolute; inset: 0; background: repeating-linear-gradient(0deg, #0000 0 3px, #00000040 3px 4px); }
  .card .mid { position: absolute; left: 0; right: 0; top: 50%; transform: translateY(-50%); display: flex; flex-direction: column; align-items: center; gap: 34px; }
  .card .kap { display: flex; align-items: center; gap: 26px; font-size: 34px; font-weight: 800; letter-spacing: 14px; color: var(--neon); }
  .card .kap i { display: block; width: 160px; height: 4px; background: linear-gradient(90deg, #00ffd000, var(--neon)); }
  .card .kap i:last-child { transform: scaleX(-1); }
  .card .sub { font-size: 36px; color: #d9d2ec; letter-spacing: 3px; }
  .card .ttl { animation: glitch 0.55s steps(1) both; }
  .card .kap, .card .sub { animation: up .5s ease-out both; }
  .card .sub { animation-delay: .35s; }
  .card .bg { animation: zoom 3s linear both; }
  .card .fade { position: absolute; inset: 0; background: #000; animation: fadein .25s linear both; pointer-events: none; }
  @keyframes fadein { from { opacity: 1 } to { opacity: 0 } }
  @keyframes zoom { from { transform: scale(1.0) } to { transform: scale(1.08) } }
  @keyframes up { from { opacity: 0; transform: translateY(18px) } to { opacity: 1; transform: none } }
  @keyframes glitch {
    0% { opacity: 0; transform: translateX(-40px); clip-path: inset(0 0 60% 0) }
    15% { opacity: 1; transform: translateX(26px); clip-path: inset(40% 0 0 0) }
    30% { transform: translateX(-12px); clip-path: inset(0 0 30% 0); filter: hue-rotate(90deg) }
    45% { transform: translateX(6px); clip-path: inset(20% 0 10% 0) }
    60% { transform: none; clip-path: inset(0); filter: none }
    100% { opacity: 1; transform: none; clip-path: inset(0) }
  }
`;
document.head.appendChild(css);
const stage = h('div#stage');
document.body.appendChild(stage);

let ready = false;
fetch('/assets/atlas.json').then((r) => r.json()).then((j) => { setAtlas(j, '/assets/atlas.png'); ready = true; });

// ---------------------------------------------------------------- Bauchbinden

export type Cap =
  | { kind: 'char'; id: string; n: number; of: number }
  | { kind: 'stage'; id: string; n: number }
  | { kind: 'special'; id: string; n: number; of: number }
  | { kind: 'boss'; id: string; stage: string; n: number; of: number }
  | { kind: 'intro' } | { kind: 'swarm' } | { kind: 'outro'; url: string };

const L = (de: string, en: string, lang: Lang) => (lang === 'de' ? de : en);
const pad = (n: number) => String(n).padStart(2, '0');

function recipe(id: string): Node {
  const box = (ic: string) => h('span.box', iconFit(ic, 56));
  const d = WEAPON_BY_ID[id];
  if (d.special === 'fusion') {
    const f = FUSIONS.find((x) => x.into === id)!;
    return h('div.rc', box(weaponIcon(f.a)), '+', box(weaponIcon(f.b)), '→', box(weaponIcon(id)));
  }
  const base = WEAPONS.find((x) => x.evo?.into === id)!;
  return h('div.rc', box(weaponIcon(base.id)), '+', box('icon_p_' + base.evo!.passive), '→', box(weaponIcon(id)));
}

function caption(c: Cap, lang: Lang): void {
  setLang(lang);
  stage.replaceChildren();
  if (c.kind === 'char') {
    stage.appendChild(h('div.cap', h('div.ic', iconFit(`char_${c.id}_0`, 116)),
      h('div.tx', h('div.tag', t(`c.${c.id}.style`), h('b', `${pad(c.n)} / ${pad(c.of)}`)), h('div.nm', t(`c.${c.id}.name`)))));
  } else if (c.kind === 'stage') {
    stage.appendChild(h('div.cap', h('div.tx',
      h('div.tag', L('Sektor', 'Sector', lang) + ' ' + c.n), h('div.nm', t(`s.${c.id}.name`)), h('div.ds', t(`s.${c.id}.desc`) + ' ' + t(`s.${c.id}.feature`)))));
  } else if (c.kind === 'special') {
    const sp = WEAPON_BY_ID[c.id].special!;
    stage.appendChild(h('div.cap.' + sp, h('div.ic', iconFit(weaponIcon(c.id), 112)),
      h('div.tx', h('div.tag', sp === 'evo' ? 'Evolution' : 'Fusion', h('b', `${pad(c.n)} / ${pad(c.of)}`)), h('div.nm', t(`w.${c.id}.name`)), recipe(c.id))));
  } else if (c.kind === 'boss') {
    stage.appendChild(h('div.cap.boss', h('div.ic', iconFit(`boss_${c.id}_0`, 112)),
      h('div.tx', h('div.tag', 'Boss', h('b', `${pad(c.n)} / ${pad(c.of)} · ${t(`s.${c.stage}.name`)}`)), h('div.nm', t(`b.${c.id}.name`)), h('div.ds', t(`b.${c.id}.desc`)))));
  } else if (c.kind === 'intro') {
    const el = h('div.center', { style: 'bottom: 120px' }, h('div.line', t('game.tagline')),
      h('div.small', L('Ein Bullet-Heaven im erwachten Supercomputer', 'A bullet heaven inside an awakened supercomputer', lang)));
    stage.appendChild(el);
  } else if (c.kind === 'swarm') {
    stage.appendChild(h('div.center', { style: 'bottom: 110px' }, pixelTitle(L('600 Gegner', '600 enemies', lang), 6),
      h('div.line', L('Gleichzeitig. Auf einem Bildschirm.', 'At once. On one screen.', lang))));
  } else if (c.kind === 'outro') {
    stage.appendChild(h('div.center', { style: 'bottom: 46px; gap: 16px' }, pixelTitle(L('Jetzt spielen', 'Play now', lang), 5),
      h('div.url', c.url),
      h('div.small', L('Kostenlos · Browser · Handy · Windows · Linux', 'Free · Browser · Mobile · Windows · Linux', lang))));
  }
}

// ---------------------------------------------------------------- Kapitel-Tafeln

function card(n: number, title: string, sub: string, lang: Lang): void {
  setLang(lang);
  stage.replaceChildren(h('div.card',
    h('div.bg', icon('title_art', 8)),
    h('div.shade'), h('div.scan'),
    h('div.mid',
      h('div.kap', h('i'), (lang === 'de' ? 'KAPITEL ' : 'CHAPTER ') + n, h('i')),
      h('div.ttl', pixelTitle(title, 8)),
      h('div.sub', sub)),
    h('div.fade')));
}

function anim(t: number): void {
  for (const a of document.getAnimations()) { a.pause(); a.currentTime = t * 1000; }
}

// ---------------------------------------------------------------- Ton

export interface MusicSeg { track: Exclude<Track, 'none'>; t0: number; t1: number; i0: number; i1: number; fadeIn?: number; fadeOut?: number }
export interface AudioPlan { total: number; music: MusicSeg[]; sfx: [number, string, number, number][] }

let pcm: Int16Array | null = null;

async function renderAudio(plan: AudioPlan): Promise<number> {
  const sr = 44100;
  const ctx = new OfflineAudioContext(2, Math.ceil(plan.total * sr), sr);
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 3.5; comp.attack.value = 0.004; comp.release.value = 0.2;
  comp.connect(ctx.destination);
  const master = ctx.createGain(); master.gain.value = 0.95; master.connect(comp);
  const music = ctx.createGain(); music.gain.value = 0.55; music.connect(master);
  const sfx = ctx.createGain(); sfx.gain.value = 0.5; sfx.connect(master);
  const synth = new Synth(ctx as unknown as AudioContext);
  for (const m of plan.music) {
    const span = Math.max(0.001, m.t1 - m.t0);
    scheduleTrack(synth, music, m.track, m.t0, m.t1, (t) => m.i0 + (m.i1 - m.i0) * Math.min(1, Math.max(0, (t - m.t0) / span)), m.fadeIn ?? 0.4, m.fadeOut ?? 0.5);
  }
  const bank = new SfxBank(synth, sfx);
  for (const [t, name, p, v] of [...plan.sfx].sort((a, b) => a[0] - b[0])) bank.playAt(name as Sfx, t, t * 1000, { pitch: p, vol: v });
  const buf = await ctx.startRendering();
  const a = buf.getChannelData(0), b = buf.getChannelData(1);
  pcm = new Int16Array(a.length * 2);
  for (let i = 0; i < a.length; i++) {
    pcm[i * 2] = Math.max(-1, Math.min(1, a[i])) * 32767;
    pcm[i * 2 + 1] = Math.max(-1, Math.min(1, b[i])) * 32767;
  }
  return pcm.length;
}
/** Stück der gerenderten Samples als Base64 (für die Übergabe an Node) */
function pcmChunk(from: number, len: number): string {
  const part = new Uint8Array(pcm!.buffer, from * 2, Math.min(len, pcm!.length - from) * 2);
  let s = '';
  for (let i = 0; i < part.length; i += 0x8000) s += String.fromCharCode(...part.subarray(i, i + 0x8000));
  return btoa(s);
}

(window as any).studio = { ready: () => ready, caption, card, anim, renderAudio, pcmChunk, clear: () => stage.replaceChildren() };
