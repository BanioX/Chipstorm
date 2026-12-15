import { Pix, type Reg } from './pix';
import { C } from './palette';

/*
 * Icons 16×16 für Oberfläche und Auswahl: Waffen, Evolutionen, Fusionen, Passive, Relikte, Items, Elemente, UI.
 * Stil: Licht von oben links, dunkle Kontur, ein kristalliner Leuchtakzent je Icon.
 * Kleine Motive als Zeichenkarten (ein Buchstabe = eine Palettenfarbe, '.' = frei, '0' = löschen).
 */

const L: Record<string, number> = {
  '0': 0, k: C.ink, n: C.night, d: C.dusk, s: C.slate, m: C.mauve, g: C.grey, w: C.white,
  W: C.wine, c: C.crimson, r: C.red, o: C.orange, y: C.yellow, Y: C.cream,
  F: C.forest, G: C.green, M: C.mint, l: C.lime,
  N: C.navy, b: C.blue, B: C.sky, i: C.ice,
  p: C.plum, P: C.purple, v: C.violet, x: C.pink,
  u: C.brown, h: C.ochre, a: C.sand, t: C.steelD, T: C.steel, S: C.steelL, z: C.neon,
};

/** Zeichenkarte setzen */
function pat(g: Pix, x: number, y: number, rows: string[]): void {
  rows.forEach((r, j) => {
    for (let i = 0; i < r.length; i++) { const c = L[r[i]]; if (c !== undefined) g.px(x + i, y + j, c); }
  });
}
/** Dicker Strich aus Kreisen */
function stroke(g: Pix, x0: number, y0: number, x1: number, y1: number, r: number, c: number): void {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
  for (let i = 0; i <= n; i++) { const t = i / n; g.circle(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r, c); }
}
/** Kreisbogen in Grad (0 = rechts, 90 = unten) */
function arc(g: Pix, cx: number, cy: number, r: number, a0: number, a1: number, c: number): void {
  const n = Math.ceil(Math.abs(a1 - a0) / 180 * Math.PI * r * 2) + 1;
  for (let i = 0; i <= n; i++) {
    const a = ((a0 + (a1 - a0) * i / n) * Math.PI) / 180;
    g.px(cx + Math.cos(a) * r, cy + Math.sin(a) * r, c);
  }
}
/** Kleiner Funkel-Stern (+) */
function spark(g: Pix, x: number, y: number, c: number = C.white, arm: number = C.ice): void {
  g.px(x, y, c).px(x - 1, y, arm).px(x + 1, y, arm).px(x, y - 1, arm).px(x, y + 1, arm);
}
/** Blitz-Zickzack zwischen zwei Punkten, zweifarbig */
function zap(g: Pix, x0: number, y0: number, x1: number, y1: number, c: number, core: number, k = 2): void {
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
  const pts: number[] = [x0, y0];
  for (let i = 1; i < 3; i++) { const t = i / 3, s = i % 2 ? k : -k; pts.push(x0 + dx * t + nx * s, y0 + dy * t + ny * s); }
  pts.push(x1, y1);
  for (let i = 0; i + 3 < pts.length; i += 2) {
    g.line(pts[i], pts[i + 1], pts[i + 2], pts[i + 3], c);
    g.line(pts[i] + 1, pts[i + 1], pts[i + 2] + 1, pts[i + 3], c);
  }
  for (let i = 0; i + 3 < pts.length; i += 2) g.line(pts[i], pts[i + 1], pts[i + 2], pts[i + 3], core);
}

// ---------------------------------------------------------------- Motive

const FLAME = [
  '.....r......',
  '.....rr.....',
  '....ror.....',
  '....roor..r.',
  '...rooor..r.',
  '..roooyor.rr',
  '..rooyyoorrr',
  '.rooyyyyoorr',
  '.royyYYyyoor',
  'royyYYYYyyor',
  'royyYYYYyyor',
  '.royyYYyyor.',
  '..rooyyoor..',
  '...rrrrrr...',
];
const FLAME_S = [
  '..r...',
  '..rr..',
  '.ror.r',
  '.royrr',
  'royYor',
  'royYyr',
  '.rooo.',
];
const BOLT = [
  '......yyyy',
  '.....yYyy.',
  '....yYyy..',
  '...yYyy...',
  '..yYyyyyyy',
  '.yYYYYYyy.',
  'yyyyyYyy..',
  '....yYy...',
  '...yYy....',
  '..yYy.....',
  '.yYy......',
  'yYy.......',
  'yy........',
];
const SKULL = [
  '...wwwwww...',
  '..wwwwwwww..',
  '.wwwwwwwwww.',
  '.wwwwwwwwww.',
  '.wkkwwwwkkw.',
  '.wkkkwwkkkw.',
  '.wwkwwwwkww.',
  '..wwwkkwww..',
  '...wwwwww...',
  '...wkwkwk...',
  '...wwwwww...',
];
const HEART = [
  '.rrrr..rrrr.',
  'rrYrrrrrrrrr',
  'rYYrrrrrrrrr',
  'rYrrrrrrrrrr',
  'rrrrrrrrrrrr',
  '.rrrrrrrrrr.',
  '..rrrrrrrr..',
  '...rrrrrr...',
  '....rrrr....',
  '.....rr.....',
];
const HEART_S = [
  '.rr.rr.',
  'rYrrrrr',
  'rrrrrrr',
  '.rrrrr.',
  '..rrr..',
  '...r...',
];

/** Schneeflocke mit acht Armen, Mittelpunkt (cx, cy) */
function flake(g: Pix, cx: number, cy: number, r: number, arm: number = C.ice, tip: number = C.white): void {
  const d = Math.round(r * 0.7);
  g.line(cx - r, cy, cx + r, cy, arm).line(cx, cy - r, cx, cy + r, arm);
  g.line(cx - d, cy - d, cx + d, cy + d, arm).line(cx - d, cy + d, cx + d, cy - d, arm);
  if (r >= 4) {
    const b = r - 2;
    for (const [sx, sy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const bx = cx + sx * b, by = cy + sy * b;
      if (sx === 0) { g.px(bx - 1, by + sy * -1 + sy * 0 - sy, arm).px(bx + 1, by - sy, arm); } else { g.px(bx - sx, by - 1, arm).px(bx - sx, by + 1, arm); }
    }
  }
  g.px(cx, cy - r, tip).px(cx, cy + r, tip).px(cx - r, cy, tip).px(cx + r, cy, tip).px(cx, cy, tip);
}

/** Chip mit Beinchen (x, y = Körper oben links) */
function chip(g: Pix, x: number, y: number, w: number, h: number, body: number = C.dusk, leg: number = C.steelL): void {
  for (let i = 1; i < w - 1; i += 2) { g.px(x + i, y - 1, leg).px(x + i, y + h, leg); }
  for (let j = 1; j < h - 1; j += 2) { g.px(x - 1, y + j, leg).px(x + w, y + j, leg); }
  g.rect(x, y, w, h, body);
}

// ---------------------------------------------------------------- Rahmen

/** Aufgestiegen (Evolution) oder verschmolzen (Fusion): Leuchtgrund und Rahmen um das fertige Icon */
function framed(g: Pix, base: Pix, kind: 'evo' | 'fuse'): void {
  const evo = kind === 'evo';
  const bg = C.night, glow = evo ? C.navy : C.plum, hot = evo ? C.blue : C.purple;
  g.rect(1, 1, 14, 14, bg);
  for (let y = 1; y < 15; y++) for (let x = 1; x < 15; x++) {
    const d = Math.hypot(x - 7.5, y - 7.5);
    if (d < 4 && (x + y) % 2 === 0) g.px(x, y, hot);
    else if (d < 6 || (d < 7.5 && (x + y) % 2 === 0)) g.px(x, y, glow);
  }
  g.blit(base, 0, 0);
  const edge = evo ? C.yellow : C.pink, lit = evo ? C.cream : C.white, dark = evo ? C.orange : C.violet;
  for (let i = 1; i < 15; i++) { g.px(i, 0, lit).px(0, i, lit).px(i, 15, dark).px(15, i, dark); }
  g.px(1, 1, edge).px(14, 1, edge).px(1, 14, edge).px(14, 14, edge);
  // Ecken-Kristalle
  const gem = evo ? C.neon : C.pink;
  g.px(0, 0, 0).px(15, 0, 0).px(0, 15, 0).px(15, 15, 0);
  g.px(1, 1, gem).px(14, 14, gem);
  g.px(14, 1, lit).px(1, 14, lit);
}

// ---------------------------------------------------------------- Waffen

type WDraw = (g: Pix, e: boolean) => void;

const W: Record<string, WDraw> = {
  // Pulslaser: Laser-Bolzen schräg nach oben rechts
  pulse(g, e) {
    g.line(1, 9, 4, 6, C.steel).line(6, 14, 9, 11, C.steel);
    if (e) { stroke(g, 2, 7, 6, 3, 1, C.sky); g.line(2, 7, 6, 3, C.ice); }
    const r = e ? 1.9 : 1.4;
    stroke(g, 3, 12, 11, 4, r, C.sky);
    stroke(g, 3, 12, 11, 4, r - 0.7, C.neon);
    g.line(4, 11, 12, 3, C.ice).line(6, 9, 11, 4, C.white);
    g.px(13, 2, C.white).px(12, 2, C.ice).px(13, 3, C.ice);
    if (e) { g.px(14, 1, C.white); spark(g, 12, 11); }
  },
  // Satellitenkerne: Kern mit kreisenden Kugeln
  orbit(g, e) {
    for (let a = 0; a < 360; a += 30) arc(g, 7.5, 7.5, 5.5, a, a + 15, C.blue);
    g.circle(7.5, 7.5, 2, C.steel).px(7, 7, C.steelL).px(8, 8, C.neon).px(7, 8, C.sky).px(8, 7, C.neon);
    const n = e ? 4 : 3;
    for (let k = 0; k < n; k++) {
      const a = (-110 + (k * 360) / n) * Math.PI / 180, x = 7.5 + Math.cos(a) * 5.5, y = 7.5 + Math.sin(a) * 5.5;
      g.circle(x, y, e ? 2 : 1.6, C.yellow);
      g.px(Math.round(x - 0.5), Math.round(y - 0.5), C.cream);
    }
    if (e) { g.px(7, 1, C.sky).px(14, 8, C.sky); }
  },
  // Abwärme: heißer Chip in einer Hitze-Aura
  heat(g, e) {
    g.ellipse(7.5, 9, 6.5, 5.5, C.crimson);
    g.ellipse(7.5, 9, 5.5, 4.5, C.red);
    g.ellipse(7.5, 9, 4, 3.5, C.orange);
    g.dither(0, 0, 16, 16, C.crimson, 0);
    g.dither(1, 0, 16, 16, C.red, C.crimson);
    chip(g, 5, 7, 6, 5, C.steelD, C.yellow);
    g.rect(6, 8, 4, 3, C.dusk).px(7, 9, C.yellow).px(8, 9, C.cream);
    pat(g, 4, 0, e ? ['.o..y..o', 'o..y..o.', '.o..y..o', '..o..y..'] : ['.o...o..', 'o...o...', '.o...o..']);
    if (e) { g.px(1, 9, C.yellow).px(14, 9, C.yellow); }
  },
  // Laserscanner: Emitter mit schwenkendem Fächerstrahl
  scanner(g, e) {
    g.poly([5, 10, 15, e ? 0 : 2, 15, e ? 11 : 9], C.yellow);
    for (let y = 0; y < 16; y += 2) for (let x = 6; x < 15; x++) if (g.get(x, y) === C.yellow) g.px(x, y, C.cream);
    g.line(6, 10, 14, 5, C.white);
    g.rect(1, 9, 6, 6, C.steel).rect(1, 9, 6, 1, C.steelL).rect(1, 14, 6, 1, C.steelD);
    g.rect(4, 10, 3, 3, C.dusk).px(5, 11, C.white).px(6, 10, C.cream);
    if (e) { g.line(6, 10, 14, 1, C.white).line(6, 10, 14, 10, C.white); }
  },
  // Funkenkette: Knoten mit Kettenblitzen
  chain(g, e) {
    zap(g, 3, 12, 7, 3, C.yellow, C.cream, 1.5);
    zap(g, 7, 3, 12, 12, C.yellow, C.cream, 1.5);
    if (e) zap(g, 3, 12, 12, 12, C.sky, C.ice, 1);
    for (const [x, y] of [[3, 12], [7, 3], [12, 12]]) {
      g.circle(x, y, 1.6, C.steel).px(x, y, C.sky).px(x - 1, y - 1, C.steelL);
    }
    g.px(7, 3, C.ice);
  },
  // Diskettenwurf: Diskette mit Wirbel-Bögen
  disk(g, e) {
    arc(g, 7.5, 7.5, 6.5, 190, 290, C.mint); arc(g, 7.5, 7.5, 6.5, 10, 110, C.mint);
    arc(g, 7.5, 7.5, 7, 200, 260, C.white); arc(g, 7.5, 7.5, 7, 20, 80, C.white);
    if (e) { arc(g, 7.5, 7.5, 6.5, 110, 150, C.steelL); arc(g, 7.5, 7.5, 6.5, 290, 330, C.steelL); }
    g.rect(4, 4, 8, 8, C.slate).px(11, 4, 0);
    g.rect(6, 4, 4, 3, C.steelL).px(8, 5, C.steelD);
    g.rect(5, 8, 6, 4, C.white).rect(5, 9, 6, 1, C.mint);
  },
  // Logikbombe: flache Mine mit Chip-Kuppel und blinkender LED
  mine(g, e) {
    g.ellipse(7.5, 10.5, 6.5, 3, C.steelD);
    g.ellipse(7.5, 9.5, 6, 2.5, C.steel);
    for (const x of [2, 5, 10, 13]) g.px(x, 9, C.steelL);
    g.ellipse(7.5, 7.5, 3.5, 2.5, C.dusk);
    g.rect(5, 6, 6, 3, C.slate).px(7, 6, C.red).px(8, 6, C.red).px(7, 5, C.orange).px(8, 5, C.yellow);
    pat(g, 6, 1, e ? ['.y..', 'yoy.', '.y.o', 'o...'] : ['....', '.y..', 'y.y.', '.o..']);
    if (e) { g.px(1, 12, C.orange).px(14, 12, C.orange); }
  },
  // Naniten-Schwarm: kleine Bots
  nanite(g, e) {
    const bot = ['.TT.', 'TlST', 'TTTT', 'k..k'];
    const pos = e ? [[1, 2], [6, 1], [11, 3], [2, 8], [7, 6], [11, 9], [5, 11]] : [[2, 3], [9, 2], [5, 7], [10, 9], [2, 11]];
    for (const [x, y] of pos) pat(g, x, y, bot.map((r) => r.replace(/k/g, 'T')));
    for (const [x, y] of pos) g.px(x + 1, y + 1, C.lime);
    if (e) { g.px(14, 1, C.lime).px(1, 14, C.lime); }
  },
  // Kryo-Nebel: Kühlmittel-Pfütze mit Nebel
  cryo(g, e) {
    g.ellipse(7.5, 12, 7, e ? 3 : 2.5, C.blue);
    g.ellipse(7.5, 11.5, 5.5, 1.5, C.sky);
    g.rect(5, 11, 3, 1, C.ice);
    g.circle(5, 6, 2.5, C.ice); g.circle(9.5, 5, 3, C.ice); g.circle(12, 7.5, 2, C.ice);
    g.px(4, 5, C.white).px(9, 3, C.white).px(10, 3, C.white).px(8, 4, C.white);
    g.rect(3, 8, 11, 1, C.sky).px(3, 7, C.sky);
    flake(g, 2, 2, 1, C.ice, C.white);
    if (e) { flake(g, 13, 2, 1, C.ice, C.white); g.px(2, 12, C.white).px(13, 12, C.white); }
  },
  // Orbitalschlag: Strahl von oben mit Einschlag
  strike(g, e) {
    g.ellipse(7.5, 13, 6.5, 2, C.orange);
    g.ellipse(7.5, 13, 4.5, 1.2, C.yellow);
    const w = e ? 6 : 4, x0 = 8 - w / 2;
    g.rect(x0, 1, w, 12, C.yellow);
    g.rect(x0 + 1, 1, w - 2, 12, C.cream);
    g.rect(7, 1, 2, 13, C.white);
    pat(g, 1, 8, ['y.....', '.y....', '......']); pat(g, 11, 8, ['....y.', '...y..']);
    if (e) { g.px(2, 3, C.cream).px(13, 3, C.cream); spark(g, 2, 12, C.white, C.yellow); spark(g, 13, 12, C.white, C.yellow); }
  },
  // Heckgeschütz: Gleiter nach rechts schießt nach hinten
  rear(g, e) {
    g.poly([7, 3, 15, 8, 7, 13, 9, 8], C.steel);
    g.poly([8, 5, 13, 8, 9, 8], C.steelL);
    g.rect(5, 7, 4, 2, C.steelD);
    g.px(11, 8, C.neon).px(10, 8, C.neon);
    // Schuss nach hinten
    g.rect(2, 7, 3, 2, C.pink).px(1, 7, C.white).px(1, 8, C.pink);
    g.line(3, 6, 5, 6, C.purple).line(3, 9, 5, 9, C.purple);
    if (e) { g.rect(1, 3, 2, 1, C.violet).rect(1, 12, 2, 1, C.violet).px(0, 3, C.pink).px(0, 12, C.pink); }
  },
  // Streufeuer: Schrot-Kegel
  spread(g, e) {
    g.rect(1, 11, 4, 4, C.steel).rect(1, 11, 4, 1, C.steelL).px(4, 11, C.steelL);
    g.px(4, 12, C.neon);
    const pel = e ? [[6, 3], [10, 2], [13, 5], [7, 7], [11, 7], [13, 10], [9, 11], [4, 6], [8, 13]] : [[6, 4], [10, 3], [13, 7], [9, 8], [11, 12], [6, 9]];
    for (const [x, y] of pel) { g.circle(x, y, 1, C.sky); g.px(x, y, C.white).px(x - 1, y, C.neon); }
  },
  // Wurmprogramm: segmentierter Lenk-Wurm
  worm(g, e) {
    const seg = [[3, 13], [3, 10], [4, 7.5], [6.5, 6], [9, 7], [10.5, 9.5]];
    if (e) seg.unshift([5, 14.5]);
    seg.forEach(([x, y], i) => g.circle(x, y, 1.5, i % 2 ? C.lime : C.green));
    g.circle(11.5, 6, 2.5, C.lime);
    g.px(12, 5, C.ink).px(13, 5, C.white).px(11, 4, C.white);
    g.px(13, 7, C.forest).px(14, 6, C.forest);
    if (e) { g.circle(13, 13, 1.5, C.green).px(13, 13, C.lime).px(14, 11, C.lime); }
  },
  // Lüfterstoß: Lüfter mit Ringwelle
  wave(g, e) {
    arc(g, 2, 8, 7, -55, 55, C.white); arc(g, 2, 8, 8, -50, 50, C.steelL);
    arc(g, 2, 8, 11, -40, 40, C.mint); arc(g, 2, 8, 12, -35, 35, C.mint);
    if (e) { arc(g, 2, 8, 9.5, -45, 45, C.white); arc(g, 2, 8, 13.4, -30, 30, C.white); }
    g.circle(3.5, 8, 3, C.steel);
    g.px(3, 6, C.steelL).px(2, 7, C.steelL).px(5, 8, C.steelL).px(4, 10, C.steelL).px(2, 9, C.steelD);
    g.px(3, 8, C.mint).px(4, 8, C.white);
  },
  // Nullschnitt: Sichelhieb
  slash(g, e) {
    g.circle(7, 8.5, 6.5, C.purple);
    g.circle(9.5, 6.5, 6, 0);
    arc(g, 7, 8.5, 6.5, 100, 200, C.pink);
    arc(g, 7, 8.5, 5.6, 110, 180, C.violet);
    g.px(1, 8, C.white).px(1, 9, C.white);
    if (e) {
      g.rect(9, 12, 4, 1, C.pink).rect(11, 10, 3, 1, C.violet).rect(4, 2, 3, 1, C.violet);
      g.px(13, 14, C.white);
    }
    spark(g, 12, 3, C.white, C.pink);
  },
  // Datenstrang: Spirale aus Datenkugeln
  strand(g, e) {
    const n = e ? 9 : 7;
    for (let k = 0; k < n; k++) {
      const a = k * 0.95, r = 1.2 + k * (e ? 0.72 : 0.85);
      const x = 7.5 + Math.cos(a) * r, y = 7.5 + Math.sin(a) * r;
      if (k > 2) g.circle(x, y, k > 5 ? 1.5 : 1.1, k % 2 ? C.blue : C.sky); else g.px(x, y, C.sky);
    }
    g.px(7, 7, C.white).px(8, 8, C.ice);
    if (e) { g.px(2, 2, C.ice).px(13, 13, C.white); }
  },
  // DNA-Helix: zwei silberne Stränge mit Sprossen
  helix(g, e) {
    for (let y = 1; y < 15; y++) {
      const s = Math.sin(y * 0.62) * (e ? 5 : 4.2), c = Math.cos(y * 0.62);
      const xa = 7.5 + s, xb = 7.5 - s;
      if (y % 3 === 1) g.line(Math.min(xa, xb) + 1, y, Math.max(xa, xb) - 1, y, C.steel);
      g.px(xa, y, c > 0 ? C.white : C.steelL); g.px(xb, y, c > 0 ? C.steelL : C.grey);
      if (e) { g.px(xa + (c > 0 ? 1 : 0), y, C.white); }
    }
  },
  // Frostmörser: Bogengeschoss
  mortar(g, e) {
    for (const [x, y] of [[4, 8], [5, 5], [7, 3], [9, 3]]) g.px(x, y, C.sky);
    g.circle(11.5, 5, 2, C.sky); g.circle(11.5, 5, 1, C.ice); g.px(11, 4, C.white);
    // Rohr
    g.poly([1, 14, 3, 9, 6, 10, 5, 14], C.steel);
    g.line(3, 9, 6, 10, C.steelL);
    g.px(4, 10, C.ice);
    // Frost-Einschlag
    flake(g, 12, 12, e ? 3 : 2, C.ice, C.white);
    if (e) { g.circle(11.5, 5, 2.6, C.ice); g.circle(11.5, 5, 1.5, C.white); g.px(14, 1, C.white); }
  },
};

// ---------------------------------------------------------------- Fusionen

const F: Record<string, (g: Pix) => void> = {
  plasmanet(g) {
    const n = [[3, 3], [12, 3], [7.5, 8], [3, 12], [12, 12]];
    zap(g, 3, 3, 12, 3, C.yellow, C.cream, 1); zap(g, 3, 12, 12, 12, C.yellow, C.cream, 1);
    g.line(3, 3, 7, 8, C.sky).line(12, 3, 8, 8, C.sky).line(3, 12, 7, 8, C.sky).line(12, 12, 8, 8, C.sky);
    for (const [x, y] of n) { g.circle(x, y, 1.5, C.violet); g.px(Math.round(x), Math.round(y), C.white); }
    g.circle(7.5, 8, 1.8, C.pink); g.px(7, 7, C.white);
  },
  thermo(g) {
    g.circle(7.5, 7.5, 6, C.red);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (x + y > 15 && g.get(x, y)) g.px(x, y, C.sky);
    g.circle(7.5, 7.5, 4, C.orange);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (x + y > 15 && g.get(x, y) === C.orange) g.px(x, y, C.ice);
    pat(g, 3, 3, ['.y.', 'yYy', '.o.']);
    flake(g, 10, 10, 2, C.white, C.white);
    g.line(2, 13, 13, 2, C.white);
  },
  eclipse(g) {
    for (let a = 0; a < 360; a += 30) {
      const r = a % 60 ? 6.8 : 7.3, x = 7.5 + Math.cos(a * Math.PI / 180) * r, y = 7.5 + Math.sin(a * Math.PI / 180) * r;
      g.px(x, y, C.yellow);
    }
    g.circle(7.5, 7.5, 5.5, C.cream);
    g.circle(7.5, 7.5, 4.5, C.yellow);
    g.circle(8.5, 6.5, 4.2, C.plum);
    g.circle(8.5, 6.5, 3, C.night);
    g.px(9, 5, C.purple).px(10, 5, C.purple).px(4, 11, C.white).px(3, 10, C.white);
  },
  // Möbiusschleife: geschlossenes Band mit halber Drehung, silbern und blau (ONESTRAND)
  moebius(g) {
    const N = 90;
    for (let i = 0; i < N; i++) {
      const u = (i / N) * 2, th = Math.PI * 2 * u, ph = Math.PI * u + 0.3;
      const off = Math.cos(ph) * 2.4, z = Math.sin(ph);
      const x = 7.5 + Math.cos(th) * (5 + off), y = 7.5 + Math.sin(th) * (5 + off) * 0.62;
      g.px(x, y, u < 1 ? (z > 0 ? C.white : C.steelL) : (z > 0 ? C.ice : C.sky));
    }
    g.px(7, 7, C.blue).px(8, 8, C.steelL);
  },
  botnet(g) {
    const n = [[3, 3], [12, 3], [7.5, 8], [3, 12], [12, 12]];
    for (const [ax, ay] of n) for (const [bx, by] of n) if (ax < bx || (ax === bx && ay < by)) g.line(ax, ay, bx, by, ax + ay === bx + by || ax === bx || ay === by ? C.pink : C.violet);
    for (const [x, y] of n) {
      const px = Math.round(x) - 1, py = Math.round(y) - 1;
      pat(g, px - 1, py - 1, ['.SS.', 'STTT', 'TllT', 'T..T']);
    }
    g.px(7, 7, C.pink);
  },
};

// ---------------------------------------------------------------- Passive

const P: Record<string, (g: Pix) => void> = {
  overclock(g) {
    chip(g, 3, 6, 10, 8, C.dusk, C.steelL);
    g.rect(5, 8, 6, 4, C.slate).rect(6, 9, 4, 2, C.steelD).px(6, 9, C.neon);
    g.shade();
    pat(g, 9, 0, FLAME_S);
    pat(g, 2, 1, ['..l..', '.lll.', 'lllll', '..l..', '..l..']);
  },
  broadband(g) {
    g.circle(7.5, 7.5, 1.6, C.neon).px(7, 7, C.white);
    for (const [r, c] of [[3.5, C.ice], [5.5, C.sky], [7.4, C.blue]]) { arc(g, 7.5, 7.5, r, -45, 45, c); arc(g, 7.5, 7.5, r, 135, 225, c); }
  },
  fiber(g) {
    stroke(g, 2, 14, 6, 9, 1.3, C.steelD);
    stroke(g, 6, 9, 9, 6, 1.3, C.steel);
    g.rect(8, 4, 4, 4, C.steelL);
    g.px(11, 4, C.white);
    g.line(12, 3, 14, 1, C.neon).line(12, 5, 15, 4, C.ice).line(10, 3, 11, 1, C.ice);
    g.px(12, 4, C.white).px(13, 2, C.white);
    g.line(3, 13, 8, 7, C.neon);
  },
  cache(g) {
    g.poly([1, 10, 10, 1, 14, 5, 5, 14], C.green);
    g.line(1, 10, 10, 1, C.mint);
    for (const [x, y] of [[4, 8], [7, 5], [10, 2]]) pat(g, x - 1, y, ['kk.', 'kkk', '.kk']);
    for (let i = 0; i < 5; i++) g.px(4 + i * 2, 13 - i * 2, C.yellow).px(5 + i * 2, 13 - i * 2, C.yellow);
    g.px(9, 9, C.neon).px(10, 8, C.neon);
  },
  threads(g) {
    for (const [y, c, h] of [[3, C.sky, C.ice], [7, C.neon, C.white], [11, C.violet, C.pink]] as const) {
      g.rect(1, y, 9, 2, c).px(1, y, h).px(2, y, h);
      g.poly([9, y - 2, 14, y + 1, 9, y + 4], c);
      g.px(10, y, h);
    }
  },
  pipeline(g) {
    g.rect(6, 1, 4, 2, C.steel).px(12, 3, C.steel).px(13, 4, C.steel);
    g.circle(7.5, 8.5, 6, C.steel);
    g.circle(7.5, 8.5, 4.7, C.white);
    g.circle(7.5, 8.5, 4.7, C.white);
    g.line(7, 9, 7, 5, C.ink).line(8, 9, 10, 9, C.neon);
    g.px(7, 9, C.red);
    arc(g, 7.5, 8.5, 4.7, 180, 270, C.ice);
  },
  fan(g) {
    g.circle(9.5, 8, 5.5, C.steelL);
    g.circle(9.5, 8, 4.5, C.night);
    pat(g, 6, 4, ['.ww....', '..ww..w', '...w.ww', '.wwzww.', 'ww.w...', 'w..ww..', '....ww.']);
    g.px(9, 7, C.neon).px(10, 7, C.ice).px(14, 5, C.white);
    g.rect(0, 4, 3, 1, C.mint).rect(1, 8, 3, 1, C.white).rect(0, 12, 3, 1, C.mint);
  },
  psu(g) {
    g.rect(2, 4, 12, 10, C.steel);
    g.rect(2, 4, 12, 1, C.steelL).rect(3, 6, 3, 6, C.steelD);
    for (let y = 6; y < 12; y += 2) g.rect(3, y, 3, 1, C.slate);
    g.shade();
    pat(g, 7, 6, HEART_S);
    g.line(13, 3, 13, 1, C.steelD).px(14, 1, C.yellow);
  },
  repair(g) {
    stroke(g, 2.5, 12.5, 8, 7, 1.3, C.steel);
    g.circle(10, 5, 3.6, C.steel);
    for (let y = 0; y < 10; y++) for (let x = 5; x < 16; x++) {
      const u = (x - 10 - (y - 5)) / Math.SQRT2, v = (x - 10 + (y - 5)) / Math.SQRT2;
      if (u > -0.3 && Math.abs(v) < 1.4) g.px(x, y, 0);
    }
    g.shade();
    g.line(2, 12, 7, 7, C.steelL);
    g.rect(11, 9, 2, 6, C.lime).rect(9, 11, 6, 2, C.lime).px(11, 11, C.white).px(11, 9, C.white);
  },
  firewall(g) {
    g.rect(1, 3, 14, 11, C.crimson);
    for (let y = 3; y < 14; y += 3) g.rect(1, y + 2, 14, 1, C.wine);
    for (let y = 3; y < 14; y += 3) for (let x = (y / 3) % 2 ? 2 : 5; x < 15; x += 6) g.rect(x, y, 1, 2, C.wine);
    g.dither(1, 3, 14, 2, C.crimson, C.red);
    g.poly([4, 4, 12, 4, 12, 9, 8, 14, 4, 9], C.steel);
    g.poly([5, 5, 11, 5, 11, 9, 8, 12, 5, 9], C.steelL);
    g.rect(7, 6, 2, 5, C.neon).px(7, 6, C.white);
    g.px(2, 1, C.orange).px(13, 1, C.orange).px(3, 2, C.yellow).px(12, 2, C.yellow);
  },
  signal(g) {
    // Antennenmast mit Zugwellen
    g.line(7, 7, 4, 14, C.steelL).line(8, 7, 11, 14, C.steelL).line(5, 11, 10, 11, C.steel).line(6, 9, 9, 9, C.steel);
    g.circle(7.5, 5.5, 1.6, C.pink); g.px(7, 5, C.white);
    for (const [r, c] of [[3.5, C.violet], [5.8, C.pink]]) { arc(g, 7.5, 5.5, r, -50, 40, c); arc(g, 7.5, 5.5, r, 140, 230, c); }
    g.px(13, 1, C.pink).px(2, 1, C.pink);
  },
  rng(g) {
    // Würfel in Schrägansicht
    g.poly([8, 1, 14, 4, 8, 7, 2, 4], C.white);
    g.poly([2, 4, 8, 7, 8, 14, 2, 11], C.grey);
    g.poly([8, 7, 14, 4, 14, 11, 8, 14], C.mauve);
    g.px(8, 4, C.neon).px(7, 4, C.neon);
    g.px(4, 7, C.lime).px(6, 10, C.lime).px(4, 9, C.ink).px(6, 7, C.ink);
    g.px(10, 8, C.lime).px(12, 7, C.ink).px(12, 11, C.lime).px(10, 11, C.ink);
    spark(g, 13, 1, C.white, C.lime);
  },
};

// ---------------------------------------------------------------- Relikte

const R: Record<string, (g: Pix) => void> = {
  dice(g) {
    g.rect(3, 3, 10, 10, C.yellow);
    g.rect(3, 3, 10, 1, C.cream).rect(3, 3, 1, 10, C.cream);
    g.shade();
    for (const [x, y] of [[4, 4], [9, 4], [4, 9], [9, 9]]) g.rect(x, y, 2, 2, C.brown).px(x, y, C.ochre);
    g.rect(7, 7, 2, 2, C.neon).px(7, 7, C.white);
  },
  bin(g) {
    g.rect(3, 3, 10, 2, C.yellow).rect(6, 2, 4, 1, C.yellow);
    g.poly([4, 5, 12, 5, 11, 14, 5, 14], C.yellow);
    g.shade();
    for (const x of [6, 8, 10]) g.line(x, 6, x, 12, C.ochre);
    g.px(8, 8, C.neon).px(8, 9, C.ice);
  },
  lens(g) {
    g.circle(6.5, 6.5, 4.5, C.yellow);
    g.circle(6.5, 6.5, 3.3, C.sky);
    g.shade();
    g.circle(6.5, 6.5, 2.3, C.ice);
    g.px(5, 5, C.white).px(5, 4, C.white).px(4, 5, C.white).px(7, 7, C.neon);
    stroke(g, 10, 10, 13, 13, 1, C.ochre); g.line(10, 10, 12, 12, C.yellow);
  },
  revive(g) {
    g.rect(4, 4, 8, 10, C.yellow).rect(6, 2, 4, 2, C.ochre);
    g.shade();
    g.rect(5, 5, 6, 8, C.forest);
    g.rect(5, 9, 6, 4, C.green);
    g.rect(7, 6, 2, 6, C.lime).rect(5, 8, 6, 2, C.lime).px(7, 8, C.white);
  },
  goldchip(g) {
    chip(g, 3, 3, 10, 10, C.yellow, C.cream);
    g.shade();
    g.rect(5, 5, 6, 6, C.ochre).rect(6, 6, 4, 4, C.brown);
    g.px(7, 7, C.neon).px(8, 8, C.neon).px(7, 8, C.ice).px(8, 7, C.white);
    g.line(4, 4, 5, 5, C.cream);
  },
  codex(g) {
    g.poly([3, 3, 12, 2, 13, 13, 9, 12, 7, 14, 3, 13], C.sand);
    g.shade();
    g.rect(5, 4, 5, 1, C.brown).rect(5, 6, 3, 1, C.brown).rect(9, 6, 2, 1, C.brown).rect(5, 8, 6, 1, C.brown).rect(5, 10, 2, 1, C.brown);
    g.px(9, 10, C.neon).px(10, 10, C.neon).px(10, 11, C.ice);
  },
  timecap(g) {
    stroke(g, 5, 10, 10, 5, 3, C.yellow);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (g.get(x, y) && x - y > 0) g.px(x, y, C.sky);
    g.shade();
    g.line(4, 12, 4, 12, C.cream).line(3, 9, 6, 6, C.cream);
    g.circle(10, 5.5, 1.8, C.white); g.px(10, 5, C.ink).px(10, 4, C.ink).px(11, 5, C.neon);
    g.line(5, 4, 11, 10, C.ochre);
  },
  magnet(g) {
    g.ring(7.5, 7.5, 5, C.yellow, 3);
    g.rect(2, 2, 12, 6, 0);
    g.rect(3, 3, 3, 5, C.yellow).rect(10, 3, 3, 5, C.yellow);
    g.shade();
    g.rect(3, 3, 3, 2, C.ice).rect(10, 3, 3, 2, C.ice).px(3, 3, C.white).px(10, 3, C.white);
    g.poly([7.5, 4, 9.5, 7, 7.5, 10, 5.5, 7], C.neon); g.px(7, 6, C.white);
  },
};

// ---------------------------------------------------------------- Items

const I: Record<string, (g: Pix) => void> = {
  heal(g) {
    g.rect(4, 3, 8, 12, C.steel).rect(6, 1, 4, 2, C.steelL);
    g.shade();
    g.rect(5, 4, 6, 10, C.forest).rect(5, 7, 6, 7, C.green).rect(5, 7, 6, 1, C.lime);
    g.rect(7, 8, 2, 5, C.white).rect(6, 9, 4, 2, C.white);
    g.px(5, 4, C.mint);
  },
  magnet(g) {
    stroke(g, 7, 9, 7, 9, 0, C.red);
    g.ring(8, 8, 5, C.red, 3);
    g.rect(2, 0, 13, 8, 0);
    g.rect(3, 4, 3, 5, C.red).rect(10, 4, 3, 5, C.red);
    g.rect(3, 4, 3, 2, C.steelL).rect(10, 4, 3, 2, C.steelL);
    g.shade();
    g.px(7, 1, C.neon).px(9, 2, C.neon).px(5, 1, C.ice).px(11, 1, C.neon);
  },
  bomb(g) {
    g.circle(7, 9, 5, C.slate);
    g.shade();
    g.rect(5, 7, 5, 5, C.blue).rect(6, 7, 3, 2, C.steelL).rect(6, 10, 3, 2, C.white);
    g.rect(9, 3, 2, 2, C.steel);
    g.line(11, 3, 12, 2, C.sand);
    spark(g, 13, 1, C.white, C.orange);
    g.px(4, 6, C.grey).px(5, 5, C.grey);
  },
  freeze(g) {
    g.rect(3, 1, 10, 2, C.steelL).rect(3, 13, 10, 2, C.steelL);
    g.poly([4, 3, 12, 3, 8.5, 8, 12, 13, 4, 13, 7.5, 8], C.ice);
    g.shade();
    g.rect(6, 11, 4, 2, C.sky).rect(7, 10, 2, 1, C.sky).px(7, 8, C.white).px(8, 8, C.sky);
    g.rect(5, 4, 6, 1, C.white);
    g.px(2, 6, C.white).px(13, 9, C.white).px(14, 5, C.ice);
  },
  gold(g) {
    g.poly([5, 4, 10, 4, 13, 9, 13, 14, 2, 14, 2, 9], C.sand);
    g.rect(5, 2, 5, 2, C.sand);
    g.shade();
    g.rect(5, 4, 5, 1, C.brown);
    g.circle(7.5, 10, 2.5, C.yellow); g.px(7, 9, C.cream).px(8, 10, C.ochre);
    g.px(12, 2, C.yellow).px(13, 3, C.cream);
  },
  chest(g) {
    g.rect(1, 5, 14, 9, C.purple);
    g.rect(1, 4, 14, 3, C.violet).rect(2, 3, 12, 1, C.violet);
    g.rect(1, 7, 14, 1, C.yellow);
    g.rect(3, 3, 2, 11, C.yellow).rect(11, 3, 2, 11, C.yellow);
    g.shade();
    g.rect(6, 6, 4, 4, C.steelL).rect(7, 7, 2, 2, C.neon).px(7, 7, C.white);
  },
};

// ---------------------------------------------------------------- Elemente

const E: Record<string, (g: Pix) => void> = {
  fire(g) { pat(g, 2, 1, FLAME); },
  ice(g) { flake(g, 7, 7, 6); g.px(7, 7, C.white); g.circle(7, 7, 1, C.white); },
  volt(g) { pat(g, 3, 1, BOLT); },
  virus(g) {
    for (let a = 0; a < 360; a += 45) {
      const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180);
      g.line(7.5 + c * 3, 7.5 + s * 3, 7.5 + c * 5.5, 7.5 + s * 5.5, C.green);
      g.circle(7.5 + c * 6, 7.5 + s * 6, 0.8, C.lime);
    }
    g.circle(7.5, 7.5, 3.8, C.green);
    g.shade();
    g.px(6, 6, C.lime).px(9, 8, C.lime).px(7, 9, C.forest).px(6, 5, C.lime).px(5, 6, C.lime);
  },
  light(g) {
    g.poly([7.5, 0, 9.5, 6, 15, 8, 9.5, 10, 7.5, 16, 5.5, 10, 0, 8, 5.5, 6], C.yellow);
    g.poly([7.5, 3, 9, 7, 12, 8, 9, 9, 7.5, 13, 6, 9, 3, 8, 6, 7], C.cream);
    g.rect(7, 7, 2, 2, C.white);
    g.px(3, 3, C.cream).px(12, 3, C.cream).px(3, 12, C.cream).px(12, 12, C.cream);
  },
  shadow(g) {
    g.circle(7.5, 7.5, 6, C.purple);
    g.circle(10, 5.5, 5, 0);
    arc(g, 7.5, 7.5, 6, 110, 200, C.pink);
    arc(g, 7.5, 7.5, 5, 120, 190, C.violet);
    g.px(11, 12, C.pink).px(12, 3, C.violet);
  },
  wind(g) {
    pat(g, 1, 2, [
      '.........MMM...',
      '........M...M..',
      '............M..',
      '.MMMMMMMMMMM...',
      '...............',
      'wwwwwwwwwwwwww.',
      '...............',
      '..SSSSSSSSS....',
      '...........S...',
      '.......S...S...',
      '........SSS....',
    ]);
  },
};

// ---------------------------------------------------------------- UI

const U: Record<string, (g: Pix) => void> = {
  reroll(g) {
    g.ring(7.5, 7.5, 5.5, C.sky, 2);
    g.rect(0, 6, 16, 3, 0);
    g.poly([10, 5, 16, 5, 13, 9], C.sky);
    g.poly([0, 10, 6, 10, 3, 6], C.sky);
    g.shade();
    g.px(5, 2, C.ice).px(10, 13, C.ice);
  },
  skip(g) {
    g.poly([1, 3, 8, 8, 1, 13], C.sky);
    g.poly([7, 3, 14, 8, 7, 13], C.neon);
    g.shade();
  },
  banish(g) {
    g.ring(7.5, 7.5, 6, C.red, 2);
    stroke(g, 4, 4, 11, 11, 0.8, C.red);
    g.shade();
  },
  gold(g) {
    g.circle(7.5, 7.5, 6, C.yellow);
    g.shade();
    g.ring(7.5, 7.5, 4, C.ochre);
    g.rect(7, 5, 2, 6, C.ochre).px(7, 5, C.cream);
    g.px(4, 4, C.cream).px(5, 3, C.white);
  },
  kill(g) {
    pat(g, 1, 3, SKULL.map((r) => r.replace(/w/g, 'x').replace(/k/g, '.')));
    pat(g, 3, 2, SKULL.map((r) => r.replace(/w/g, 'z').replace(/k/g, '.')));
    pat(g, 2, 2, SKULL);
    for (let x = 0; x < 16; x++) { g.px(x, 7, g.get(x + 2, 7)); }
    g.px(4, 6, C.pink).px(10, 6, C.pink);
  },
  clock(g) {
    g.circle(7.5, 7.5, 6, C.steel);
    g.circle(7.5, 7.5, 4.8, C.white);
    g.line(7, 7, 7, 4, C.ink).line(8, 8, 10, 9, C.ink).px(7, 8, C.neon).px(8, 7, C.neon);
    g.px(7, 3, C.steel).px(12, 7, C.steel).px(7, 12, C.steel).px(3, 7, C.steel);
  },
  lock(g) {
    g.ring(7.5, 6, 3.5, C.steelL, 2);
    g.rect(3, 6, 10, 9, C.yellow);
    g.shade();
    g.rect(7, 9, 2, 3, C.brown).px(7, 9, C.neon);
  },
  star(g) {
    g.poly([7.5, 0.5, 9.6, 5.6, 15, 6, 10.8, 9.5, 12.3, 15, 7.5, 12, 2.7, 15, 4.2, 9.5, 0, 6, 5.4, 5.6], C.yellow);
    g.shade();
    g.px(7, 4, C.cream).px(6, 6, C.cream).px(7, 5, C.white);
  },
  heart(g) { pat(g, 2, 3, HEART); g.shade(); g.px(4, 5, C.white); },
  level(g) {
    g.poly([7.5, 1, 14, 8, 10, 8, 10, 14, 5, 14, 5, 8, 1, 8], C.lime);
    g.shade();
    g.px(7, 3, C.white);
  },
  chest(g) {
    g.rect(1, 6, 14, 8, C.ochre);
    g.rect(1, 3, 14, 4, C.sand);
    g.rect(1, 7, 14, 1, C.brown);
    g.shade();
    g.rect(7, 6, 2, 3, C.yellow).px(7, 7, C.neon);
  },
  pause(g) {
    g.rect(3, 2, 4, 12, C.white).rect(9, 2, 4, 12, C.white);
    g.shade();
  },
  codex(g) {
    g.rect(2, 2, 12, 12, C.violet);
    g.rect(4, 3, 9, 10, C.white).rect(2, 2, 2, 12, C.purple);
    g.shade();
    g.rect(5, 5, 6, 1, C.grey).rect(5, 7, 5, 1, C.grey).rect(5, 9, 6, 1, C.grey);
    g.px(11, 11, C.neon);
  },
  trophy(g) {
    g.rect(3, 1, 10, 6, C.yellow);
    g.circle(7.5, 6, 4.5, C.yellow);
    g.rect(0, 0, 16, 1, 0);
    g.ring(2.5, 5, 2, C.yellow); g.ring(12.5, 5, 2, C.yellow);
    g.rect(7, 10, 2, 2, C.yellow).rect(4, 12, 8, 3, C.ochre);
    g.shade();
    g.px(5, 3, C.cream).px(5, 4, C.white).px(7, 13, C.neon).px(8, 13, C.neon);
  },
  shop(g) {
    chip(g, 6, 2, 5, 3, C.violet, C.pink);
    g.px(8, 3, C.neon);
    g.line(1, 2, 2, 2, C.steelL).line(3, 3, 5, 11, C.steelL);
    g.poly([3, 5, 15, 5, 13, 10, 5, 10], C.steelL);
    for (let y = 6; y < 10; y += 2) for (let x = 6; x < 14; x += 2) g.px(x, y, C.steel);
    g.rect(5, 11, 9, 1, C.steelL);
    g.circle(6, 13.5, 1, C.steel); g.circle(12, 13.5, 1, C.steel);
  },
  gear(g) {
    for (let a = 0; a < 360; a += 45) { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); stroke(g, 7.5 + c * 4, 7.5 + s * 4, 7.5 + c * 6, 7.5 + s * 6, 1, C.steelL); }
    g.circle(7.5, 7.5, 4.6, C.steelL);
    g.shade();
    g.circle(7.5, 7.5, 2, C.steelD);
    g.circle(7.5, 7.5, 1, 0);
  },
  play(g) {
    g.poly([3, 1, 14, 8, 3, 15], C.lime);
    g.shade();
    g.px(4, 4, C.white);
  },
  back(g) {
    g.poly([1, 8, 8, 1, 8, 5, 14, 5, 14, 11, 8, 11, 8, 15], C.sky);
    g.shade();
  },
  music(g) {
    g.rect(6, 2, 2, 10, C.violet).rect(6, 1, 7, 2, C.violet).rect(11, 1, 2, 9, C.violet);
    g.ellipse(4.5, 12.5, 2.5, 2, C.violet); g.ellipse(10, 10.5, 2.5, 2, C.violet);
    g.shade();
    g.px(4, 12, C.pink).px(9, 10, C.pink);
  },
  sound(g) {
    g.rect(1, 5, 4, 6, C.steelL);
    g.poly([4, 5, 9, 1, 9, 15, 4, 11], C.steelL);
    g.shade();
    arc(g, 8, 8, 3.5, -50, 50, C.neon); arc(g, 8, 8, 6, -55, 55, C.neon);
  },
  check(g) {
    stroke(g, 2, 8, 6, 12, 1.2, C.lime);
    stroke(g, 6, 12, 13, 3, 1.2, C.lime);
    g.shade();
  },
  hard(g) {
    pat(g, 3, 0, ['...r....r..', '..ror..ror.', '.royor.royo', '.oyYyooyYyo']);
    pat(g, 2, 4, SKULL.map((r) => r.replace(/k(?=.*k)/, 'k')));
    g.px(4, 8, C.red).px(10, 8, C.red);
  },
  xp(g) {
    g.poly([7.5, 0, 13, 6, 7.5, 16, 2, 6], C.neon);
    g.poly([7.5, 0, 13, 6, 7.5, 7, 2, 6], C.ice);
    g.line(7, 1, 4, 6, C.white).line(7, 7, 7, 14, C.sky);
    g.px(12, 2, C.white);
  },
};

// ---------------------------------------------------------------- Registrierung

export function artIcons(reg: Reg): void {
  const one = (draw: (g: Pix) => void) => (g: Pix) => { draw(g); g.outline(); };
  for (const [id, draw] of Object.entries(W)) {
    reg('icon_w_' + id, 16, 16, one((g) => draw(g, false)));
    reg('icon_e_' + id, 16, 16, (g) => { const b = new Pix(16, 16); draw(b, true); b.outline(); framed(g, b, 'evo'); });
  }
  for (const [id, draw] of Object.entries(F)) reg('icon_f_' + id, 16, 16, (g) => { const b = new Pix(16, 16); draw(b); b.outline(); framed(g, b, 'fuse'); });
  for (const [id, draw] of Object.entries(P)) reg('icon_p_' + id, 16, 16, one(draw));
  for (const [id, draw] of Object.entries(R)) reg('icon_r_' + id, 16, 16, (g) => { draw(g); g.outline(); g.outline(C.purple);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (g.get(x, y) === C.purple && x + y < 14) g.px(x, y, C.violet);
    spark(g, 13, 2, C.white, C.yellow); });
  for (const [id, draw] of Object.entries(I)) reg('icon_i_' + id, 16, 16, one(draw));
  for (const [id, draw] of Object.entries(E)) reg('icon_el_' + id, 16, 16, one(draw));
  for (const [id, draw] of Object.entries(U)) reg('icon_ui_' + id, 16, 16, one(draw));
}
