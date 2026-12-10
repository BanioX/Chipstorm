import { Pix, artRng, type Reg } from './pix';
import { C } from './palette';
import { regAnim } from './characters';

/**
 * Gegner: verglitchte Maschinen, Programme und Alltagsgeräte. Blick nach rechts, 4 Frames.
 * Ablauf je Bild: Grundformen → shade() → Details → outline() (→ Glitch-Effekte danach).
 */

const bobOf = (f: number) => (f % 2 === 1 ? 1 : 0);
const floatOf = (f: number) => [0, -1, 0, 1][f];

function finish(g: Pix, details: () => void): void {
  g.shade();
  details();
  g.outline();
}

/** Zwei Beine (hinten dunkel, vorn hell) von der Hüfte hy bis zum Boden gy */
function legs(g: Pix, cx: number, hy: number, gy: number, f: number, near: number, far: number, w = 2, s = 1): void {
  const off = f === 0 ? s : f === 2 ? -s : 0;
  const leg = (dx: number, c: number) => {
    const h = gy - hy;
    for (let j = 0; j <= h; j++) g.rect(Math.round(cx + (dx * j) / Math.max(1, h)), hy + j, w, 1, c);
  };
  leg(-off - 1, far);
  leg(off, near);
}

/** Dicker Strang mit eigener Kontur (Kabel) entlang Punkten */
function cableStroke(g: Pix, pts: [number, number][], c: number, hi: number): void {
  for (const [x, y] of pts) g.circle(Math.round(x), Math.round(y), 2, C.ink);
  for (const [x, y] of pts) g.circle(Math.round(x), Math.round(y), 1, c);
  for (const [x, y] of pts) g.px(Math.round(x) - 1, Math.round(y) - 1, g.get(Math.round(x) - 1, Math.round(y) - 1) === c ? hi : g.get(Math.round(x) - 1, Math.round(y) - 1));
}

/** Zeile horizontal verschieben (Glitch) */
function rowShift(g: Pix, y: number, dx: number, tint?: number): void {
  const row: number[] = [];
  for (let x = 0; x < g.w; x++) row.push(g.get(x, y));
  for (let x = 0; x < g.w; x++) {
    const v = row[x - dx] ?? 0;
    g.data[y * g.w + x] = v && tint && v !== C.ink ? tint : v;
  }
}

/* ---------------- kleine Gegner ---------------- */

function spam(g: Pix, f: number): void {
  const y = 1 + floatOf(f);
  // Flügel hinter dem Umschlag: oben (0), Mitte (1, 3), unten (2)
  const wing = () => {
    const tips: number[][] = [[1, 1, 7, 1], [0, 2, 7, 3], [1, 11, 5, 12], [0, 2, 7, 3]];
    const [ax, ay, bx, by] = tips[f];
    g.poly([4, 6 + y, 10, 6 + y, bx, by + y, ax, ay + y], C.sky);
    g.line(4, 6 + y, ax, ay + y, C.ice);
  };
  wing();
  g.rect(2, 5 + y, 11, 7, C.white);
  finish(g, () => {
    g.line(2, 5 + y, 6, 8 + y, C.grey).line(6, 8 + y, 9, 6 + y, C.grey);
    // Maul mit Zähnen vorn
    g.rect(9, 8 + y, 4, 3, C.ink);
    g.px(9, 8 + y, C.white).px(11, 8 + y, C.white).px(10, 10 + y, C.white).px(12, 10 + y, C.white);
    g.px(10, 9 + y, C.red);
    // leuchtendes Siegel-Auge
    g.px(10, 6 + y, C.pink).px(11, 6 + y, f % 2 ? C.white : C.pink);
  });
}

function bug(g: Pix, f: number): void {
  const b = bobOf(f);
  // Beinchen (Tinte, ohne Kontur)
  for (let k = 0; k < 3; k++) {
    const ax = 5 + k * 3, d = (k + f) % 2 ? 1 : -1;
    g.line(ax, 11, ax + d, 13, C.ink).px(ax + d + (d > 0 ? 1 : -1), 13, C.ink);
  }
  const p = new Pix(16, 16);
  p.ellipse(7.5, 10 + b, 5, 1.5, C.red);
  p.ellipse(7, 8 + b, 5, 3.5, C.green);
  p.circle(11.5, 9 + b, 2, C.red);
  p.line(12, 7 + b, 13, 5 + b - (f % 2), C.red);
  p.shade();
  p.line(3, 7 + b, 6, 5 + b, C.mint).line(7, 5 + b, 10, 8 + b, C.forest).line(5, 9 + b, 8, 7 + b, C.lime);
  p.px(4, 6 + b, C.lime).px(6, 7 + b, C.neon).px(8, 6 + b, C.neon);
  p.px(12, 8 + b, C.white).px(13, 8 + b, C.ink);
  p.outline();
  g.blit(p, 0, 0);
  g.px(13, 4 + b - (f % 2), C.yellow);
}

function drone(g: Pix, f: number): void {
  const y = f === 1 || f === 2 ? 1 : 0;
  // Standfüße
  g.line(5, 12 + y, 4, 14 + y, C.steelD).line(10, 12 + y, 11, 14 + y, C.steelD);
  g.circle(7.5, 7.5 + y, 5, C.steel);
  finish(g, () => {
    g.circle(7.5, 7.5 + y, 3.5, C.navy);
    for (let k = 0; k < 3; k++) {
      const a = (f * Math.PI) / 6 + (k * Math.PI * 2) / 3;
      for (let r = 1; r <= 3.5; r += 0.5) g.px(8 + Math.cos(a) * r - 0.5, 8 + y + Math.sin(a) * r - 0.5, C.steelL);
      g.px(8 + Math.cos(a + 0.4) * 2.5 - 0.5, 8 + y + Math.sin(a + 0.4) * 2.5 - 0.5, C.steel);
    }
    g.rect(7, 7 + y, 2, 2, C.red).px(8, 7 + y, C.orange);
    g.px(2, 7 + y, f % 2 ? C.neon : C.ice).px(13, 7 + y, f % 2 ? C.ice : C.neon);
  });
}

function crumb(g: Pix, f: number): void {
  const y = [0, -1, -2, -1][f];
  g.poly([2, 7 + y, 4, 5 + y, 7, 4 + y, 10, 5 + y, 10, 9 + y, 3, 10 + y], C.sand);
  finish(g, () => {
    g.px(4, 8 + y, C.ochre).px(5, 5 + y, C.ochre);
    g.px(7, 6 + y, C.white).px(9, 6 + y, C.white).px(8, 6 + y, C.ink).px(9, 7 + y, C.ink);
    g.px(4, 6 + y, f % 2 ? C.pink : C.neon);
  });
}

/* ---------------- mittlere Gegner ---------------- */

function popup(g: Pix, f: number): void {
  const b = bobOf(f);
  legs(g, 6, 14, 17, f, C.steel, C.steelD, 1, 1);
  legs(g, 13, 14, 17, (f + 2) % 4, C.steel, C.steelD, 1, 1);
  g.rect(2, 2 + b, 16, 13, C.white);
  finish(g, () => {
    g.rect(2, 2 + b, 16, 4, C.blue).line(2, 2 + b, 16, 2 + b, C.sky);
    g.px(4, 3 + b, C.ice).px(6, 3 + b, C.ice);
    // X-Feld als Auge
    g.rect(13, 2 + b, 5, 4, C.red);
    g.rect(14, 3 + b, 3, 2, C.white).px(16, 3 + b, C.ink).px(16, 4 + b, C.ink);
    if (f === 3) g.rect(14, 3 + b, 3, 2, C.crimson).line(14, 4 + b, 16, 4 + b, C.ink);
    // Inhalt: Zeilen und ein Zahn-Maul
    g.line(4, 7 + b, 12, 7 + b, C.grey).line(4, 9 + b, 9, 9 + b, C.grey);
    g.rect(4, 11 + b, 11, 3, C.ink);
    for (let x = 4; x < 15; x += 2) g.px(x, 11 + b, C.white).px(x + 1, 13 + b, C.white);
    g.px(15, 9 + b, f % 2 ? C.neon : C.lime).px(16, 9 + b, C.neon);
  });
}

function battery(g: Pix, f: number): void {
  const w = [4, 5, 5, 4][f], b = bobOf(f);
  legs(g, 8, 15, 17, f, C.steel, C.steelD, 2, 1);
  g.rect(8, 2 + b, 4, 2, C.steelL);
  g.rect(10 - w, 4 + b, w * 2, 12, C.slate);
  g.ellipse(9.5, 11 + b, w + 1, 3, C.slate);
  finish(g, () => {
    // Warnstreifen
    for (let y = 8; y <= 10; y++) for (let x = 10 - w; x < 10 + w; x++)
      if (g.get(x, y + b) !== C.ink) g.px(x, y + b, ((x + y + f) >> 1) % 2 ? C.yellow : C.red);
    // Plus-Pol
    g.px(9, 6 + b, C.lime).px(10, 5 + b, C.lime).px(10, 6 + b, C.lime).px(10, 7 + b, C.lime).px(11, 6 + b, C.lime);
    // wütende Augen
    g.px(10, 12 + b, C.ink).px(11, 13 + b, C.yellow).px(13, 12 + b, C.ink).px(13, 13 + b, C.yellow).px(12, 14 + b, C.ink).px(13, 14 + b, C.ink);
  });
  const r = artRng(5 + f * 17);
  for (let k = 0; k < 3; k++) {
    const x = 3 + Math.floor(r() * 14), y = 1 + Math.floor(r() * 5);
    if (g.get(x, y) === 0) g.px(x, y, k ? C.yellow : C.cream);
  }
  if (f === 2) g.px(17, 9, C.cream).px(18, 8, C.yellow);
}

function patch(g: Pix, f: number): void {
  const y = floatOf(f);
  g.ellipse(9.5, 9 + y, 7, 6.5, C.white);
  finish(g, () => {
    const cc = f % 2 ? C.lime : C.mint;
    g.rect(7, 7 + y, 3, 8, C.green).rect(4, 9 + y, 9, 3, C.green);
    g.rect(8, 8 + y, 1, 6, cc).rect(5, 10 + y, 7, 1, cc);
    g.px(8, 10 + y, C.neon);
    // Augen
    g.rect(13, 7 + y, 1, 2, C.ink).rect(15, 7 + y, 1, 2, C.ink);
    // Pflaster schräg oben
    g.line(10, 3 + y, 14, 4 + y, C.sand).line(10, 4 + y, 14, 5 + y, C.cream);
    g.px(12, 4 + y, C.ochre);
  });
  // Schwebe-Düse
  g.px(9, 17 + y, f % 2 ? C.neon : C.ice).px(10, 17 + y, C.ice);
  if (f === 0 || f === 2) g.px(9 + (f ? 1 : 0), 18 + y, C.neon);
}

function spider(g: Pix, f: number): void {
  const b = bobOf(f);
  const leg = (ax: number, dx: number, sh: number, c: number) => {
    const kx = ax + dx, fx = ax + dx * 2 + sh;
    g.line(ax, 11 + b, kx, 6 + b, c).line(kx, 6 + b, fx, 18, c);
  };
  for (let k = 0; k < 4; k++) leg(6 + k * 2, [-2, -1, 1, 2][k], ((k + f) % 2 ? 1 : -1), C.slate);
  for (let k = 0; k < 4; k++) leg(7 + k * 2, [-2, -1, 1, 2][k], ((k + f + 1) % 2 ? 1 : -1), C.mauve);
  const body = new Pix(20, 20);
  body.ellipse(7, 10 + b, 5, 4, C.dusk);
  body.ellipse(13, 11 + b, 3, 2.5, C.slate);
  finish(body, () => {
    const g = body;
    // Giftkristalle auf dem Hinterleib
    g.poly([3, 8 + b, 2, 3 + b, 5, 7 + b], C.green);
    g.poly([5, 7 + b, 6, 2 + b, 8, 7 + b], C.mint);
    g.poly([8, 8 + b, 10, 4 + b, 10, 9 + b], C.green);
    g.px(2, 4 + b, C.lime).px(6, 3 + b, C.lime).px(10, 5 + b, C.lime);
    g.px(4, 11 + b, C.forest).px(7, 12 + b, C.forest);
    // Augen
    g.px(14, 10 + b, C.lime).px(15, 11 + b, C.neon).px(13, 10 + b, C.neon);
  });
  // Kontur nach dem Schattieren schon gesetzt; Füße als dunkle Spitzen
  g.blit(body, 0, 0);
  for (let x = 0; x < 20; x++) if (g.get(x, 18) === C.mauve || g.get(x, 18) === C.slate) g.px(x, 18, C.ink);
}

function ghost(g: Pix, f: number): void {
  const y = floatOf(f) + 2;
  g.ellipse(10, 7 + y, 6, 6, C.ice);
  for (let x = 4; x <= 16; x++) {
    const end = 14 + y + Math.round(Math.sin(x * 0.9 + f * 1.6) * 1.2);
    g.rect(x, 7 + y, 1, end - 7 - y, C.ice);
  }
  finish(g, () => {
    g.rect(11, 5 + y, 2, 3, C.navy).rect(14, 5 + y, 2, 3, C.navy);
    g.px(12, 5 + y, C.neon).px(15, 5 + y, C.neon);
    g.rect(12, 10 + y, 3, 2, C.navy);
    g.dither(4, 9 + y, 6, 6, C.ice, C.sky);
  });
  // Saum zerfällt (halbtransparent)
  for (let yy = 13 + y; yy < 20; yy++) for (let x = 0; x < 20; x++) if ((x + yy + f) % 2 === 0) g.px(x, yy, 0);
  // Glitch-Versatz
  const r = artRng(77 + f * 5);
  const gy = 3 + y + Math.floor(r() * 9);
  rowShift(g, gy, r() < 0.5 ? -1 : 1);
  rowShift(g, gy + 1, f % 2 ? 1 : -1, f % 2 ? C.pink : undefined);
}

function toaster(g: Pix, f: number): void {
  const b = bobOf(f);
  legs(g, 7, 14, 17, f, C.steel, C.steelD, 1, 1);
  legs(g, 12, 14, 17, (f + 2) % 4, C.steel, C.steelD, 1, 1);
  // Toast im Schlitz
  g.rect(6, 4 + b, 7, 5, C.sand);
  g.rect(7, 3 + b, 5, 1, C.sand);
  g.rect(3, 8 + b, 14, 7, C.steelL);
  g.px(3, 8 + b, 0).px(16, 8 + b, 0);
  g.rect(1, 10 + b, 2, 2, C.night);
  finish(g, () => {
    g.line(4, 9 + b, 15, 9 + b, C.white);
    g.rect(7, 5 + b, 5, 3, C.ochre).px(9, 6 + b, C.brown).px(10, 5 + b, C.brown);
    g.rect(11, 11 + b, 1, 2, C.ink).rect(14, 11 + b, 1, 2, C.ink);
    g.px(10, 10 + b, C.ink).px(15, 10 + b, C.ink);
    g.line(11, 13 + b, 14, 13 + b, C.steel);
    g.px(5, 13 + b, f % 2 ? C.orange : C.yellow);
  });
  // Flammen auf dem Toast
  const fl = [[7, 2], [9, 1], [11, 2], [8, 2], [10, 2], [8, 1], [10, 1], [6, 3], [12, 3], [9, 0]];
  fl.forEach(([x, y], i) => {
    const yy = y + b + ((i + f) % 2);
    if (g.get(x, yy) === 0) g.px(x, yy, (i + f) % 3 ? C.orange : C.yellow);
  });
  g.px(9 + (f % 2), 2 + b, C.cream);
}

function vacuum(g: Pix, f: number): void {
  const b = f % 2;
  void b;
  g.ellipse(9.5, 12, 8, 4, C.steelD);
  g.ellipse(9.5, 10, 8, 4, C.blue);
  finish(g, () => {
    g.ellipse(8, 9, 2.5, 1.2, C.navy);
    g.px(8, 9, f % 2 ? C.neon : C.ice).px(9, 9, C.sky);
    g.line(3, 11, 6, 12, C.navy).line(11, 7, 14, 7, C.sky);
    // Augen-Visier an der Front
    g.line(13, 11, 17, 10, C.night).line(13, 12, 17, 11, C.night);
    g.px(14, 11, C.red).px(16, 10, C.red).px(17, 10, f % 2 ? C.orange : C.red);
    g.line(4, 13, 16, 13, C.steel);
  });
  // rotierende Seitenbürste
  const cx = 16, cy = 16;
  const arms = f % 2 === 0 ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : [[1, 1], [-1, -1], [1, -1], [-1, 1]];
  for (const [dx, dy] of arms) { g.px(cx + dx, cy + dy, C.yellow); g.px(cx + dx * 2, cy + dy * 2, f >= 2 ? C.cream : C.yellow); }
  g.px(cx, cy, C.ink);
  // Staubwölkchen hinten
  const r = artRng(9 + f);
  for (let k = 0; k < 2; k++) { const x = 1 + Math.floor(r() * 3), y = 13 + Math.floor(r() * 3); if (!g.get(x, y)) g.px(x, y, C.grey); }
}

function miner(g: Pix, f: number): void {
  const b = bobOf(f);
  legs(g, 8, 15, 18, f, C.steel, C.steelD, 2, 1);
  // Münze auf dem Rücken
  g.circle(4.5, 11 + b, 3, C.yellow);
  g.rect(6, 9 + b, 7, 7, C.navy);
  // Kopf mit Helm
  g.rect(7, 5 + b, 6, 4, C.steelL);
  g.rect(6, 3 + b, 8, 3, C.yellow);
  finish(g, () => {
    g.ring(4.5, 11 + b, 2, C.ochre, 1);
    g.px(4, 11 + b, C.orange).px(5, 11 + b, C.ochre);
    g.px(3, 9 + b, C.cream);
    g.rect(10, 6 + b, 1, 2, C.ink).rect(12, 6 + b, 1, 1, C.ink);
    g.rect(13, 4 + b, 1, 2, C.cream).px(13, 3 + b, C.white);
    g.line(7, 12 + b, 12, 12 + b, C.blue);
  });
  // Lichtkegel der Grubenlampe
  for (let k = 1; k <= 3; k++) { const x = 14 + k, y = 4 + b; if (!g.get(x, y) && (k + f) % 3) g.px(x, y, k === 1 ? C.cream : C.yellow); }
  // Spitzhacke schwingt
  const ang = [-2.1, -1.0, 0.1, -1.0][f];
  const hx = 12, hy = 11 + b;
  const ex = hx + Math.cos(ang) * 5, ey = hy + Math.sin(ang) * 5;
  const p = new Pix(20, 20);
  p.line(hx, hy, ex, ey, C.ochre);
  const nx = -Math.sin(ang), ny = Math.cos(ang);
  p.line(ex - nx * 3, ey - ny * 3, ex + nx * 3, ey + ny * 3, C.steelL);
  p.px(ex + nx * 3, ey + ny * 3, C.ice);
  p.outline();
  g.blit(p, 0, 0);
}

/* ---------------- größere Gegner ---------------- */

function cookie(g: Pix, f: number): void {
  const y = [0, -1, -2, -1][f];
  const rx = f === 0 ? 8.5 : 8, ry = f === 0 ? 7.5 : 8;
  const cx = 11.5, cy = 21 - ry + y;
  g.ellipse(cx, cy, rx, ry, C.sand);
  // Bissspur oben links
  g.circle(4, cy - 7, 2.5, 0);
  finish(g, () => {
    const cxi = Math.round(cx), cyi = Math.round(cy);
    for (const [dx, dy] of [[-4, 6], [-1, -6], [-7, 3], [4, -7]]) g.px(cxi + dx, cyi + dy, C.ochre);
    const chips: [number, number, number][] = [[-5, -3, C.neon], [-1, -5, C.pink], [-6, 2, C.ice], [-3, 5, C.lime], [3, 5, C.neon], [-2, 0, C.pink]];
    for (const [dx, dy, c] of chips) { g.rect(cxi + dx, cyi + dy, 2, 1, c); g.px(cxi + dx, cyi + dy + 1, C.brown); }
    // wütendes Gesicht
    const ex = cxi + 2, ey = cyi - 2;
    g.rect(ex, ey, 2, 2, C.white).rect(ex + 4, ey, 2, 2, C.white);
    g.px(ex + 1, ey + 1, C.ink).px(ex + 5, ey + 1, C.ink);
    g.line(ex - 1, ey - 2, ex + 1, ey - 1, C.ink).line(ex + 6, ey - 2, ex + 4, ey - 1, C.ink);
    g.line(ex + 1, ey + 4, ex + 4, ey + 4, C.ink).px(ex, ey + 5, C.ink).px(ex + 5, ey + 5, C.ink);
  });
}

function printer(g: Pix, f: number): void {
  const b = bobOf(f);
  legs(g, 6, 17, 21, f, C.steel, C.steelD, 2, 1);
  legs(g, 15, 17, 21, (f + 2) % 4, C.steel, C.steelD, 2, 1);
  g.rect(6, 3 + b, 9, 4, C.white);
  g.poly([4, 8 + b, 6, 5 + b, 17, 5 + b, 17, 8 + b], C.grey);
  g.rect(3, 8 + b, 17, 10, C.steelL);
  finish(g, () => {
    g.line(7, 4 + b, 13, 4 + b, C.grey).line(7, 5 + b, 11, 5 + b, C.grey);
    g.line(4, 13 + b, 18, 13 + b, C.steel);
    g.rect(13, 9 + b, 5, 3, C.night);
    g.px(14, 10 + b, C.neon).px(16, 10 + b, C.neon).px(15, 9 + b, C.neon).px(17, 9 + b, C.neon);
    g.rect(5, 15 + b, 6, 1, C.steel);
    g.px(5, 10 + b, f % 2 ? C.lime : C.green);
    g.line(17, 15 + b, 19, 15 + b, C.ink);
  });
  // Papierzunge aus dem Ausgabeschlitz
  const p = new Pix(24, 24);
  const wag = [0, 1, 0, -1][f];
  p.poly([18, 14 + b, 22, 14 + b, 23 + wag, 21, 19 + wag, 21], C.white);
  p.shade();
  p.line(19, 16 + b, 21, 16 + b, C.grey).line(20 + wag, 18, 21 + wag, 18, C.grey).line(20 + wag, 20, 22 + wag, 20, C.pink);
  p.outline();
  g.blit(p, 0, 0);
}

function proxy(g: Pix, f: number): void {
  const b = bobOf(f);
  legs(g, 6, 16, 21, f, C.steel, C.steelD, 2, 1);
  g.rect(3, 10 + b, 8, 7, C.dusk);
  g.rect(4, 5 + b, 7, 5, C.steel);
  g.line(5, 5 + b, 4, 2 + b, C.steel);
  g.rect(10, 12 + b, 3, 2, C.steel);
  finish(g, () => {
    g.rect(7, 7 + b, 3, 1, C.ink).px(9, 7 + b, C.neon);
    g.px(4, 2 + b, f % 2 ? C.neon : C.ice);
    g.px(5, 13 + b, C.ice);
  });
  // Sechseck-Schild
  const s = new Pix(24, 24);
  const hex = (d: number) => [16, 3 + d, 21 - d, 7 + d, 21 - d, 16 - d, 16, 20 - d, 11 + d, 16 - d, 11 + d, 7 + d];
  s.poly(hex(0), C.sky);
  s.poly(hex(1), C.ice);
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++)
    if (s.get(x, y) === C.ice && (x + y + f) % 3 === 0) s.px(x, y, C.neon);
  s.poly(hex(3), C.ice);
  s.px(16, 11, C.white).px(15, 10, C.white).px(17, 12, C.neon);
  s.outline(C.blue);
  s.outline();
  g.blit(s, 0, b);
}

function captcha(g: Pix, f: number): void {
  const b = bobOf(f);
  const lift = (k: number) => ((k + f) % 4 === 1 ? 1 : 0);
  g.rect(4, 17, 5, 4 - lift(0), C.steel).rect(15, 17, 5, 4 - lift(2), C.steel);
  g.rect(3, 20 - lift(0), 7, 1, C.steelD).rect(14, 20 - lift(2), 7, 1, C.steelD);
  g.rect(2, 2 + b, 20, 16, C.steel);
  finish(g, () => {
    g.rect(3, 3 + b, 18, 14, C.ink);
    const r = artRng(3 + f);
    for (let i = 0; i < 9; i++) {
      const tx = 4 + (i % 3) * 6, ty = 4 + Math.floor(i / 3) * 4 + b;
      const bgs = [C.navy, C.plum, C.night, C.forest, C.dusk, C.brown, C.purple, C.blue, C.night];
      const fgs = [C.sky, C.pink, C.red, C.lime, C.grey, C.yellow, C.violet, C.ice, C.pink];
      g.rect(tx, ty, 5, 3, bgs[i]);
      for (let yy = 0; yy < 3; yy++) for (let xx = 0; xx < 5; xx++) {
        let on = false;
        switch (i % 4) {
          case 0: on = yy === Math.round(1.5 + Math.sin(xx * 1.3 + f) * 1.5); break;
          case 1: on = (xx + yy + f) % 3 === 0; break;
          case 2: on = r() < 0.35; break;
          case 3: on = (xx + (yy >> 1) + f) % 2 === 0 && yy % 2 === 0; break;
        }
        if (on) g.px(tx + xx, ty + yy, fgs[i]);
      }
    }
    // Mittelkachel: OMNIKERNs Auge
    const ex = 10, ey = 8 + b;
    g.rect(ex, ey, 5, 3, C.night);
    g.rect(ex + 1, ey, 3, 3, C.red).px(ex + 3, ey + 1, C.neon).px(ex + 2, ey + 1, C.ice);
    g.line(2, 2 + b, 21, 2 + b, C.steelL);
  });
}

function dog(g: Pix, f: number): void {
  const b = [0, -1, 0, -1][f];
  // Gangart: gestreckt (0, 2) und gesammelt (1, 3)
  const ext = f % 2 === 0;
  const legDx = ext ? [-3, -2, 3, 2] : [2, 1, -1, -2];
  const leg = (x: number, dx: number, c: number) => {
    g.line(x, 13 + b, x + Math.round(dx / 2), 17, c).line(x + Math.round(dx / 2), 17, x + dx, 20, c);
    g.line(x + 1, 13 + b, x + 1 + Math.round(dx / 2), 17, c).px(x + dx + 1, 20, c);
  };
  leg(6, legDx[f === 2 ? 1 : 0], C.steelD);
  leg(15, legDx[f === 2 ? 3 : 2], C.steelD);
  leg(5, legDx[f === 2 ? 0 : 1], C.steel);
  leg(14, legDx[f === 2 ? 2 : 3], C.steel);
  // Schwanz-Antenne
  g.line(4, 9 + b, 2, 5 + b + (f % 2), C.steel);
  // Rumpf und Kopf, kantig
  g.rect(4, 8 + b, 13, 6, C.steel);
  g.rect(15, 5 + b, 6, 6, C.steel);
  g.rect(20, 8 + b, 2, 3, C.steel);
  g.poly([15, 6 + b, 16, 2 + b, 18, 5 + b], C.steelD);
  finish(g, () => {
    g.line(16, 7 + b, 20, 7 + b, C.red).px(19, 7 + b, C.orange).px(20, 7 + b, C.yellow);
    g.px(21, 10 + b, C.ink);
    g.rect(8, 10 + b, 3, 2, C.night).px(9, 10 + b, C.neon).px(10, 11 + b, C.ice);
    g.line(5, 12 + b, 15, 12 + b, C.steelD);
    g.px(2, 5 + b + (f % 2), C.red);
  });
}

function fridge(g: Pix, f: number): void {
  const y = [0, -1, -2, -1][f];
  const squat = f === 0 ? 1 : 0;
  // Füße
  if (f !== 2) g.rect(7, 20, 3, 1 + (f === 0 ? 1 : 0), C.steelD).rect(14, 20, 3, 1 + (f === 0 ? 1 : 0), C.steelD);
  g.rect(5, 7 + y + squat, 14, 13 - squat, C.white);
  // Eisspitzen
  g.poly([5, 7 + y + squat, 7, 4 + y + squat, 9, 7 + y + squat], C.ice);
  g.poly([9, 7 + y + squat, 12, 3 + y + squat, 14, 7 + y + squat], C.ice);
  g.poly([14, 7 + y + squat, 16, 5 + y + squat, 18, 7 + y + squat], C.ice);
  finish(g, () => {
    const t = 7 + y + squat;
    g.rect(7, t + 1, 10, 4, C.night);
    // wütendes Display-Gesicht
    g.px(9, t + 2, C.neon).px(10, t + 3, C.neon).px(14, t + 3, C.neon).px(15, t + 2, C.neon);
    g.line(11, t + 4, 13, t + 4, C.neon);
    g.line(6, t + 6, 17, t + 6, C.grey);
    g.line(17, t + 8, 17, t + 10, C.steel);
    g.px(8, t + 9, C.ice).px(8, t + 10, C.ice).px(11, t + 8, C.ice);
    g.px(12, t - 3, C.white).px(7, t - 2, C.neon);
  });
  // Eiszapfen tropfen
  if (f === 3) g.px(6, 21, C.ice);
}

function banner(g: Pix, f: number): void {
  const y = [0, -1, -1, 0][f];
  // Stab mit Füßchen
  g.rect(18, 3 + y, 2, 18, C.steel);
  g.line(16, 21, 18, 19 + y, C.steelD).line(21, 21, 19, 19 + y, C.steelD);
  // Fahne, weht nach hinten
  const top = (x: number) => 4 + y + Math.round(Math.sin(x * 0.7 + f * (Math.PI / 2)) * 1.1);
  for (let x = 3; x < 18; x++) g.rect(x, top(x), 1, 10, C.pink);
  finish(g, () => {
    for (let x = 3; x < 18; x++) {
      const t = top(x);
      g.px(x, t, C.yellow).px(x, t + 8, C.yellow);
      if (x % 3 === f % 3) g.px(x, t + 9, C.yellow);
    }
    // Stern-Burst
    const sx = 8, sy = top(8) + 4;
    g.rect(sx - 1, sy - 1, 3, 3, C.yellow).px(sx, sy, C.cream);
    g.px(sx - 3, sy, C.yellow).px(sx + 3, sy, C.yellow).px(sx, sy - 3, C.yellow).px(sx, sy + 3, C.yellow);
    g.px(sx - 2, sy - 2, C.yellow).px(sx + 2, sy + 2, C.yellow).px(sx + 2, sy - 2, C.yellow).px(sx - 2, sy + 2, C.yellow);
    // Kulleraugen am Stab
    const ey = top(14) + 3;
    g.rect(13, ey, 2, 2, C.white).rect(16, ey, 2, 2, C.white);
    g.px(14, ey + (f % 2), C.ink).px(17, ey + (f % 2), C.ink);
  });
  // Leuchtkugel oben
  g.px(18, 2 + y, f % 2 ? C.neon : C.lime).px(19, 2 + y, C.neon);
}

function trojan(g: Pix, f: number): void {
  const b = bobOf(f);
  // Kiste
  g.rect(2, 8 + b, 15, 10, C.ochre);
  // Pferdekopf vorn
  g.poly([14, 9 + b, 16, 3 + b, 18, 2 + b, 22, 5 + b, 22, 8 + b, 19, 7 + b, 18, 9 + b], C.ochre);
  // Schleife oben
  g.ellipse(6, 6 + b, 2, 1.5, C.pink).ellipse(10, 6 + b, 2, 1.5, C.pink);
  finish(g, () => {
    for (const yy of [11, 14]) g.line(3, yy + b, 15, yy + b, C.brown);
    g.rect(7, 8 + b, 2, 10, C.pink);
    g.px(7, 8 + b, C.violet);
    g.px(17, 3 + b, C.brown).px(16, 4 + b, C.brown);
    g.px(20, 5 + b, C.ink);
    // Schlitz mit glühenden Augen
    g.rect(10, 12 + b, 6, 2, C.ink);
    g.px(11, 12 + b, f === 3 ? C.crimson : C.red).px(14, 12 + b, f === 3 ? C.crimson : C.yellow).px(12, 12 + b, C.orange);
    g.px(3, 9 + b, C.sand).px(16, 17 + b, C.brown);
  });
  // Räder mit drehenden Speichen
  for (const wx of [5, 14]) {
    const p = new Pix(24, 24);
    p.circle(wx, 19, 2, C.steel);
    p.px(wx, 19, C.steelD);
    const sp = f % 2 ? [[1, 1], [-1, -1]] : [[1, -1], [-1, 1]];
    for (const [dx, dy] of sp) p.px(wx + dx, 19 + dy, C.steelL);
    p.outline();
    g.blit(p, 0, 0);
  }
}

function deepfake(g: Pix, f: number): void {
  const y = floatOf(f);
  // Band flattert hinten
  for (let x = 2; x < 7; x++) g.px(x, 9 + y + Math.round(Math.sin(x + f * 1.5)), C.purple);
  g.ellipse(12, 11 + y, 6.5, 8.5, C.white);
  g.poly([17, 9 + y, 21, 13 + y, 17, 14 + y], C.white);
  finish(g, () => {
    g.line(9, 7 + y, 12, 7 + y, C.grey).line(15, 7 + y, 18, 7 + y, C.grey);
    g.rect(9, 9 + y, 4, 2, C.ink).rect(15, 9 + y, 3, 2, C.ink);
    g.px(11, 9 + y, C.pink).px(12, 10 + y, C.purple).px(16, 9 + y, C.pink).px(17, 10 + y, C.purple);
    g.line(13, 17 + y, 17, 16 + y, C.ink).px(12, 16 + y, C.ink);
    g.px(9, 14 + y, C.pink).px(8, 13 + y, C.violet);
    g.line(11, 5 + y, 14, 12 + y, C.grey);
  });
  // RGB-Glitchstreifen
  const r = artRng(41 + f * 9);
  const tints = [C.red, C.sky, C.lime];
  for (let k = 0; k < 3; k++) {
    const yy = 4 + y + Math.floor(r() * 15);
    rowShift(g, yy, (r() < 0.5 ? -1 : 1) * (1 + Math.floor(r() * 2)), tints[(k + f) % 3]);
  }
}

function cable(g: Pix, f: number): void {
  const sq = [0, 1, 0, -1][f];
  const loops: [number, number, number, number, number, number, number, number][] = [
    // cx, cy, rx, ry, Startwinkel, Bogen, Farbe, Licht
    [12, 21, 8, 5, 0.3, 5.6, C.red, C.orange],
    [9, 18, 5, 5, 2.0, 5.2, C.yellow, C.cream],
    [18, 19, 6, 6, 3.6, 5.0, C.blue, C.sky],
    [14, 23, 10, 4, 1.0, 5.4, C.green, C.mint],
    [20, 15, 4, 4, 0.5, 4.5, C.purple, C.violet],
  ];
  loops.forEach(([cx, cy, rx, ry, a0, arc, c, hi], i) => {
    const pts: [number, number][] = [];
    const ph = (f * Math.PI) / 8 + i;
    for (let t = 0; t <= arc; t += 0.12) {
      const a = a0 + t;
      pts.push([cx + Math.cos(a) * (rx + sq * 0.5), cy + Math.sin(a) * (ry - sq * 0.5) + Math.sin(a * 3 + ph) * 0.6]);
    }
    cableStroke(g, pts, c, hi);
  });
  // Stecker-Kopf vorn, an einem roten Kabel
  const hx = 22 + (f === 1 ? 1 : f === 3 ? -1 : 0);
  const neck: [number, number][] = [];
  for (let t = 0; t <= 1; t += 0.1) neck.push([17 + t * (hx - 17), 22 - Math.sin(t * Math.PI) * 4 - t * 2]);
  cableStroke(g, neck, C.red, C.orange);
  const p = new Pix(32, 32);
  p.rect(hx, 15, 5, 6, C.steelL);
  p.rect(hx + 5, 16, 2, 1, C.steel).rect(hx + 5, 19, 2, 1, C.steel);
  p.shade();
  p.px(hx + 2, 17, C.neon).px(hx + 3, 17, C.neon).px(hx + 3, 18, C.ice).px(hx + 1, 19, C.night);
  p.outline();
  g.blit(p, 0, 0);
  // loser Stecker hinten oben (Schwanz)
  const tail: [number, number][] = [];
  const ty = 9 + (f % 2);
  for (let t = 0; t <= 1; t += 0.1) tail.push([7 - t * 3, 17 - t * (17 - ty)]);
  cableStroke(g, tail, C.white, C.white);
  const q = new Pix(32, 32);
  q.rect(2, ty - 4, 4, 4, C.steel).px(3, ty - 5, C.steelL).px(4, ty - 5, C.steelL);
  q.shade();
  q.px(3, ty - 3, f % 2 ? C.lime : C.yellow);
  q.outline();
  g.blit(q, 0, 0);
  // Kriech-Stummel
  for (const [x, d] of [[6, 1], [12, -1], [19, 1]] as const) {
    const o = ((f + x) % 2 ? d : -d);
    g.line(x, 27, x + o, 29, C.ink);
  }
}

function loader(g: Pix, f: number): void {
  const b = bobOf(f);
  const fy = [22, 21, 20, 21][f];
  // Mast und Gabeln
  g.rect(22, 6 + b, 2, 21 - b, C.steel);
  g.rect(24, fy, 6, 2, C.steelL);
  g.rect(24, fy - 4, 1, 4, C.steelL);
  // Rumpf
  g.rect(4, 11 + b, 18, 12, C.yellow);
  g.rect(6, 4 + b, 12, 7, C.steelD);
  g.rect(2, 7 + b, 2, 5, C.steel);
  // Raupen
  g.rect(3, 23, 20, 6, C.night);
  for (const [x, y] of [[3, 23], [22, 23], [3, 28], [22, 28]]) g.px(x, y, 0);
  finish(g, () => {
    // Visier mit LED-Augen
    g.rect(8, 6 + b, 9, 3, C.navy);
    g.px(13, 7 + b, C.neon).px(15, 7 + b, C.neon).px(14, 7 + b, C.ice);
    // Warnstreifen
    for (let y = 18; y <= 21; y++) for (let x = 5; x < 21; x++) if (((x + y) >> 1) % 2) g.px(x, y + b, C.ink);
    g.line(5, 12 + b, 20, 12 + b, C.cream);
    g.rect(7, 14 + b, 4, 2, C.ochre);
    // Räder und Kettenglieder
    for (const wx of [6, 12, 18]) { g.circle(wx + 0.5, 25.5, 1.5, C.steel); g.px(wx, 25, C.steelL); }
    for (let x = 4; x < 22; x++) {
      if ((x + f) % 3 === 0) { g.px(x, 23, C.slate); g.px(x, 28, C.slate); }
    }
    // Warnleuchte
    g.rect(11, 3 + b, 2, 1, f % 2 ? C.yellow : C.orange);
    g.px(2, 6 + b, C.steelD);
  });
  if (f % 2 === 0) g.px(10, 2 + b, C.cream).px(13, 2 + b, C.cream);
  // Abgas
  const r = artRng(50 + f);
  const sx = 2 + Math.floor(r() * 2), sy = 3 + b - (f % 2);
  if (!g.get(sx, sy)) g.px(sx, sy, C.grey);
}

const ENEMIES: [string, number, (g: Pix, f: number) => void][] = [
  ['spam', 16, spam], ['bug', 16, bug], ['cable', 32, cable], ['drone', 16, drone], ['popup', 20, popup],
  ['cookie', 24, cookie], ['crumb', 12, crumb], ['battery', 20, battery], ['printer', 24, printer],
  ['patch', 20, patch], ['proxy', 24, proxy], ['captcha', 24, captcha], ['spider', 20, spider],
  ['ghost', 20, ghost], ['dog', 24, dog], ['loader', 32, loader], ['toaster', 20, toaster],
  ['vacuum', 20, vacuum], ['fridge', 24, fridge], ['banner', 24, banner], ['trojan', 24, trojan],
  ['deepfake', 24, deepfake], ['miner', 20, miner],
];

export function artEnemies(reg: Reg): void {
  for (const [id, size, draw] of ENEMIES) regAnim(reg, `enemy_${id}`, size, size, draw);
}
