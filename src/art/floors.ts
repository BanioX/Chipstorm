/**
 * Böden der Sektoren, zur Laufzeit gezeichnet (256×256, nahtlos kachelbar).
 * Jeder Sektor hat eine eigene, gedämpfte Farbtafel (Index → Farbe), damit der Boden ruhig bleibt und die Figuren vorn stehen.
 * Dazu kommen lebendige Teile: LEDs (blinken über 4 Bilder), Pfade für Datenpulse und Lüfter, die sich drehen.
 */
import { Pix } from './pix';
import { LOWER, lowerGeo } from '../data/lift';

export const FLOOR = 256;

class Tile extends Pix {
  constructor() { super(FLOOR, FLOOR); }
  override px(x: number, y: number, c: number): this {
    x = ((Math.round(x) % FLOOR) + FLOOR) % FLOOR; y = ((Math.round(y) % FLOOR) + FLOOR) % FLOOR;
    this.data[y * FLOOR + x] = c;
    return this;
  }
  override get(x: number, y: number): number {
    x = ((Math.floor(x) % FLOOR) + FLOOR) % FLOOR; y = ((Math.floor(y) % FLOOR) + FLOOR) % FLOOR;
    return this.data[y * FLOOR + x];
  }
}

/** Eine LED: Lage, Farbe an (Index), Farbe aus, Takt (0 = immer an) */
export interface Led { x: number; y: number; on: number; off: number; seed: number; steady: boolean; }
/** Ein Pfad für Pulse: Punkte (x0,y0,x1,y1,…), Farbe, Tempo px/s, Zahl der Pulse */
export interface Path { pts: number[]; col: number; speed: number; n: number; len: number; }
export interface Fan { x: number; y: number; r: number; dir: number; }
export interface FloorArt { pix: Pix; colors: string[]; leds: Led[]; paths: Path[]; fans: Fan[]; alpha: number; }

function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
}
function path(pts: number[], col: number, speed: number, n: number): Path {
  let len = 0;
  for (let i = 0; i + 3 < pts.length; i += 2) len += Math.hypot(pts[i + 2] - pts[i], pts[i + 3] - pts[i + 1]);
  return { pts, col, speed, n, len };
}
/** Punkt auf einem Pfad bei Strecke d */
export function along(p: Path, d: number, out: { x: number; y: number }): void {
  d = ((d % p.len) + p.len) % p.len;
  const q = p.pts;
  for (let i = 0; i + 3 < q.length; i += 2) {
    const l = Math.hypot(q[i + 2] - q[i], q[i + 3] - q[i + 1]);
    if (d <= l) { const k = l ? d / l : 0; out.x = q[i] + (q[i + 2] - q[i]) * k; out.y = q[i + 1] + (q[i + 3] - q[i + 1]) * k; return; }
    d -= l;
  }
  out.x = q[q.length - 2]; out.y = q[q.length - 1];
}
/** Dicke waagerechte oder senkrechte Linie */
function bar(t: Pix, x0: number, y0: number, x1: number, y1: number, w: number, c: number): void {
  if (y0 === y1) t.rect(Math.min(x0, x1), y0 - (w >> 1), Math.abs(x1 - x0) + 1, w, c);
  else t.rect(x0 - (w >> 1), Math.min(y0, y1), w, Math.abs(y1 - y0) + 1, c);
}

// ───────────── Serverhalle: Doppelboden, Rack-Reihen mit LED-Fronten, Kabeltrassen ─────────────
function hall(): FloorArt {
  const colors = ['', '#090b11', '#11141c', '#161a24', '#1c2130', '#222838', '#2c3447', '#3a4560', '#0c0e15',
    '#16201f', '#5fae86', '#c49a52', '#5a86c4', '#272d38', '#1a2130', '#243049'];
  const t = new Tile(), r = rng(11), leds: Led[] = [], paths: Path[] = [];
  // Doppelboden-Platten 32×32
  for (let py = 0; py < FLOOR; py += 32) for (let px = 0; px < FLOOR; px += 32) {
    t.rect(px, py, 32, 32, 3);
    t.rect(px + 1, py + 1, 30, 1, 4); t.rect(px + 1, py + 1, 1, 30, 4);
    t.rect(px + 1, py + 31, 31, 1, 2); t.rect(px + 31, py + 1, 1, 31, 2);
    t.rect(px, py, 32, 1, 1); t.rect(px, py, 1, 32, 1);
  }
  // gelochte Platten im kalten Gang
  for (let px = 0; px < FLOOR; px += 32) for (let py = 96; py < 128; py += 32)
    for (let y = 4; y < 29; y += 3) for (let x = 4; x < 29; x += 3) t.px(px + x, py + y, 2);
  // Rack-Reihen: A (Front unten) und B (Front oben), Lücke als Quergang
  const row = (y0: number, frontDown: boolean) => {
    for (let x0 = 2; x0 < 200; x0 += 31) {
      const w = 29, d = 50, kind = r() < 0.6 ? 0 : r() < 0.6 ? 1 : 2;
      t.rect(x0, y0, w, d, 5);
      t.rect(x0, y0, w, 1, 6); t.rect(x0, y0, 1, d, 6);
      t.rect(x0, y0 + d - 1, w, 1, 1); t.rect(x0 + w - 1, y0, 1, d, 1);
      const gy = frontDown ? y0 + 6 : y0 + 16;
      if (kind === 0) {
        // Rechenknoten: Lüftungsgitter
        for (let y = 0; y < 22; y += 2) t.rect(x0 + 5, gy + y, w - 10, 1, 8);
        t.rect(x0 + 4, gy - 1, w - 8, 1, 7);
      } else if (kind === 1) {
        // Speicher: Laufwerksschächte
        for (let y = 0; y < 26; y += 5) for (let x = 0; x < 3; x++) { t.rect(x0 + 4 + x * 7, gy + y, 6, 4, 8); t.px(x0 + 4 + x * 7, gy + y, 7); }
      } else {
        // Netzwerk: Patchfeld mit Kabelbündel
        t.rect(x0 + 4, gy, w - 8, 24, 8);
        for (let y = 2; y < 22; y += 4) for (let x = 2; x < w - 10; x += 3) t.px(x0 + 4 + x, gy + y, 6);
        for (let k = 0; k < 4; k++) t.line(x0 + 8 + k * 4, gy + 22, x0 + 6 + k * 5, gy + 30, k % 2 ? 15 : 14);
      }
      t.rect(x0 + w - 8, frontDown ? y0 + 34 : y0 + 4, 4, 6, 8);
      // Front mit LEDs
      const fy = frontDown ? y0 + d : y0 - 5;
      t.rect(x0, fy, w, 5, 8); t.rect(x0, frontDown ? fy + 4 : fy, w, 1, 6);
      for (let x = x0 + 2; x < x0 + w - 2; x += 3) {
        if (r() < 0.25) continue;
        const k = r(), on = k < 0.62 ? 10 : k < 0.8 ? 12 : 11;
        const ly = fy + (frontDown ? 1 : 2) + (r() < 0.5 ? 0 : 1);
        t.px(x, ly, 9);
        leds.push({ x, y: ly, on, off: 9, seed: Math.floor(r() * 1e6), steady: r() < 0.3 });
      }
    }
  };
  row(28, true);
  row(146, false);
  // Kabeltrasse im warmen Gang (y ≈ 224–236), quer und eine senkrecht im Quergang
  const tray = (y: number) => {
    t.rect(0, y, FLOOR, 12, 2);
    t.rect(0, y, FLOOR, 1, 13); t.rect(0, y + 11, FLOOR, 1, 13);
    for (let x = 0; x < FLOOR; x += 8) t.rect(x, y, 1, 12, 13);
    for (let x = 0; x < FLOOR; x++) {
      t.px(x, y + 3 + Math.round(Math.sin(x * 0.07) * 1), 15);
      t.px(x, y + 6 + Math.round(Math.sin(x * 0.05 + 2) * 1), 14);
      t.px(x, y + 8 + Math.round(Math.sin(x * 0.09 + 4) * 1), 15);
    }
  };
  tray(222);
  t.rect(234, 0, 12, FLOOR, 2);
  for (let y = 0; y < FLOOR; y++) { t.px(234, y, 13); t.px(245, y, 13); if (y % 8 === 0) t.rect(234, y, 12, 1, 13); t.px(238 + Math.round(Math.sin(y * 0.08)), y, 15); t.px(241, y, 14); }
  paths.push(path([0, 226, 256, 226], 0x7fb3e0, 70, 3));
  paths.push(path([256, 230, 0, 230], 0x7fd0b0, 55, 2));
  paths.push(path([239, 256, 239, 0], 0x7fb3e0, 60, 2));
  return { pix: t, colors, leds, paths, fans: [], alpha: 0.95 };
}

// ───────────── Kühlkreislauf: Kühlrippen, Heatpipes, Kühlrohre, Lüfter ─────────────
function cooling(): FloorArt {
  const colors = ['', '#060b12', '#0b141f', '#0f1c2a', '#142433', '#1b3042', '#08101a', '#24425a', '#183246', '#0f2131',
    '#355f74', '#3b2a20', '#58402c', '#7a5a3c', '#20394c', '#5a8aa0'];
  const t = new Tile(), paths: Path[] = [], fans: Fan[] = [];
  for (let py = 0; py < FLOOR; py += 64) for (let px = 0; px < FLOOR; px += 64) {
    t.rect(px, py, 64, 64, 3);
    for (let y = 2; y < 64; y += 3) t.rect(px + 1, py + y, 62, 1, (y >> 1) % 3 ? 3 : 2);
    t.rect(px, py, 64, 1, 1); t.rect(px, py, 1, 64, 1); t.rect(px + 1, py + 1, 62, 1, 4);
  }
  // Kühlkörper mit Rippen
  const sink = (x0: number, y0: number, w: number, h: number) => {
    t.rect(x0 - 2, y0 - 2, w + 4, h + 4, 1);
    for (let x = 0; x < w; x++) t.rect(x0 + x, y0, 1, h, x % 4 < 2 ? 5 : 6);
    for (let x = 0; x < w; x += 4) t.px(x0 + x, y0, 7);
    t.rect(x0 - 2, y0 + h + 2, w + 4, 1, 4);
  };
  sink(16, 18, 92, 70);
  sink(150, 150, 60, 44);
  // Heatpipes (Kupfer) vom Kühlkörper weg, mit Bogen nach unten
  const pipe = (pts: number[], w: number, dark: number, mid: number, light: number) => {
    for (let i = 0; i + 3 < pts.length; i += 2) bar(t, pts[i], pts[i + 1], pts[i + 2], pts[i + 3], w, dark);
    for (let i = 0; i + 3 < pts.length; i += 2) bar(t, pts[i], pts[i + 1], pts[i + 2], pts[i + 3], w - 2, mid);
    for (let i = 0; i + 3 < pts.length; i += 2) {
      const [a, b, c, d] = [pts[i], pts[i + 1], pts[i + 2], pts[i + 3]];
      if (b === d) t.rect(Math.min(a, c), b - (w >> 1) + 1, Math.abs(c - a) + 1, 1, light); else t.rect(a - (w >> 1) + 1, Math.min(b, d), 1, Math.abs(d - b) + 1, light);
    }
  };
  for (let k = 0; k < 3; k++) { const y = 34 + k * 14, x = 126 + k * 10; pipe([108, y, x, y, x, 150], 5, 11, 12, 13); }
  // Kühlwasser: quer und längs, mit Flanschen
  pipe([0, 118, 256, 118], 8, 9, 8, 7);
  pipe([132, 0, 132, 256], 8, 9, 8, 7);
  for (let x = 8; x < FLOOR; x += 48) { t.rect(x, 112, 3, 13, 14); t.px(x + 1, 112, 10); }
  for (let y = 24; y < FLOOR; y += 48) { t.rect(126, y, 13, 3, 14); t.px(126, y + 1, 10); }
  // Raureif an den Rohren
  const fr = rng(5);
  for (let i = 0; i < 260; i++) {
    const along = fr() * FLOOR, off = 6 + Math.floor(fr() * 5);
    if (fr() < 0.5) t.px(along, 118 + (fr() < 0.5 ? -off : off), 10); else t.px(132 + (fr() < 0.5 ? -off : off), along, 10);
  }
  // Lüftergitter (Rotor dreht sich in der Darstellung)
  const grill = (cx: number, cy: number, R: number) => {
    t.circle(cx, cy, R + 2, 1);
    t.circle(cx, cy, R, 6);
    for (let rr = 6; rr <= R; rr += 5) t.ring(cx, cy, rr, 14, 1);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; t.line(cx, cy, cx + Math.cos(a) * R, cy + Math.sin(a) * R, 14); }
    t.circle(cx, cy, 4, 7);
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) t.circle(cx + dx * (R + 1), cy + dy * (R + 1), 1.5, 4);
    fans.push({ x: cx, y: cy, r: R, dir: cx % 2 ? 1 : -1 });
  };
  grill(56, 186, 30);
  grill(212, 62, 24);
  paths.push(path([0, 117, 256, 117], 0x9fd8ee, 48, 3));
  paths.push(path([131, 256, 131, 0], 0x9fd8ee, 42, 3));
  return { pix: t, colors, leds: [], paths, fans, alpha: 0.95 };
}

// ───────────── Hochspannungskern: Platine mit Spannungswandlern, Kondensatoren, Chip ─────────────
function voltage(): FloorArt {
  const colors = ['', '#0a0608', '#120c0f', '#171013', '#1d1418', '#35211a', '#4c3122', '#6a4a2e', '#24242a', '#33343c',
    '#4a4c58', '#151519', '#5a3326', '#c26a3a', '#2c2126', '#0c0809'];
  const t = new Tile(), r = rng(23), leds: Led[] = [], paths: Path[] = [];
  t.rect(0, 0, FLOOR, FLOOR, 3);
  for (let y = 0; y < FLOOR; y++) for (let x = 0; x < FLOOR; x++) if (((x * 7 + y * 13) ^ (x * y)) % 23 === 0) t.px(x, y, 4);
  // Bestückungsraster (Siebdruck)
  for (let x = 0; x < FLOOR; x += 64) t.rect(x, 0, 1, FLOOR, 2);
  for (let y = 0; y < FLOOR; y += 64) t.rect(0, y, FLOOR, 1, 2);
  // Kupferflächen
  t.poly([0, 96, 110, 96, 126, 112, 126, 140, 0, 140], 5);
  t.poly([150, 0, 256, 0, 256, 60, 196, 60, 180, 44, 150, 44], 5);
  for (let y = 100; y < 138; y += 4) for (let x = 4 + ((y >> 2) & 1) * 2; x < 118; x += 4) t.px(x, y, 15);
  // Spannungswandler: Spulen, MOSFETs, Kondensatoren
  for (let i = 0; i < 5; i++) {
    const x = 8 + i * 28;
    t.rect(x, 10, 24, 24, 1); t.rect(x + 1, 11, 22, 22, 9); t.rect(x + 1, 11, 22, 1, 10); t.rect(x + 1, 11, 1, 22, 10);
    t.rect(x + 5, 16, 14, 12, 8); t.rect(x + 7, 20, 10, 1, 14);
    t.rect(x + 4, 40, 7, 9, 11); t.rect(x + 13, 40, 7, 9, 11);
    for (const xx of [x + 5, x + 7, x + 9, x + 14, x + 16, x + 18]) t.px(xx, 50, 7);
    t.circle(x + 11, 66, 6, 1); t.circle(x + 11, 66, 5, 9); t.line(x + 8, 66, x + 14, 66, 8); t.line(x + 11, 63, x + 11, 69, 8); t.px(x + 9, 63, 10);
    leds.push({ x: x + 20, y: 44, on: 13, off: 12, seed: Math.floor(r() * 1e6), steady: i % 2 === 0 });
    t.px(x + 20, 44, 12);
  }
  // Stromschienen zum Chip
  const bus = [[24, 80, 24, 172, 120, 172], [80, 80, 80, 156, 120, 156], [136, 80, 136, 120, 200, 120, 200, 140]];
  for (const b of bus) for (let i = 0; i + 3 < b.length; i += 2) { bar(t, b[i], b[i + 1], b[i + 2], b[i + 3], 6, 6); bar(t, b[i], b[i + 1], b[i + 2], b[i + 3], 2, 7); }
  // Feine Leiterbahnen mit 45°-Knicken
  for (let k = 0; k < 14; k++) {
    const y = 190 + k * 4, x0 = 0, x1 = 60 + k * 3;
    t.line(x0, y, x1, y, 5); t.line(x1, y, x1 + 20, y - 20, 5); t.line(x1 + 20, y - 20, 150, y - 20, 5);
  }
  for (let k = 0; k < 10; k++) { const x = 226 + k * 3; t.line(x, 60, x, 256, k % 3 ? 5 : 6); }
  // Chip: Gehäuse mit Pinreihen und Deckel
  const cx = 120, cy = 150, s = 76;
  t.rect(cx - 2, cy - 2, s + 4, s + 4, 1);
  t.rect(cx, cy, s, s, 11);
  for (let i = 4; i < s - 3; i += 4) { t.rect(cx + i, cy - 4, 2, 3, 7); t.rect(cx + i, cy + s + 1, 2, 3, 7); t.rect(cx - 4, cy + i, 3, 2, 7); t.rect(cx + s + 1, cy + i, 3, 2, 7); }
  t.rect(cx + 14, cy + 14, s - 28, s - 28, 9); t.rect(cx + 14, cy + 14, s - 28, 1, 10); t.rect(cx + 14, cy + 14, 1, s - 28, 10);
  t.rect(cx + 18, cy + 18, s - 36, s - 36, 8);
  t.circle(cx + 6, cy + 6, 1.5, 10);
  for (let i = 0; i < 4; i++) t.rect(cx + 24 + i * 7, cy + 34, 4, 1, 14);
  paths.push(path([24, 80, 24, 172, 120, 172], 0xe0904a, 95, 2));
  paths.push(path([80, 80, 80, 156, 120, 156], 0xe0904a, 85, 2));
  paths.push(path([136, 80, 136, 120, 200, 120, 200, 148], 0xe0a050, 90, 2));
  paths.push(path([0, 214, 84, 214, 104, 194, 150, 194], 0xc08050, 60, 1));
  return { pix: t, colors, leds, paths, fans: [], alpha: 0.95 };
}

// ───────────── Neuronaler Kern: Chip-Fläche im Nanometer-Maßstab, FinFET-Bögen im Querschnitt ─────────────
function neural(): FloorArt {
  const colors = ['', '#07050c', '#0d0a15', '#120e1c', '#161124', '#1f1832', '#281f40', '#352a55', '#0e0b18', '#251d3c',
    '#43356a', '#61529a', '#191330', '#2d2450', '#9a8ad0', '#0a0812'];
  const t = new Tile(), r = rng(41), leds: Led[] = [], paths: Path[] = [];
  // Standardzellen-Reihen mit Gate-Leitungen
  for (let y = 0; y < 192; y += 12) {
    t.rect(0, y, FLOOR, 12, (y / 12) % 2 ? 3 : 4);
    t.rect(0, y, FLOOR, 1, 2);
    let x = 0;
    while (x < FLOOR) {
      const w = 8 + Math.floor(r() * 5) * 4;
      t.rect(x, y + 1, 1, 11, 2);
      for (let gx = x + 3; gx < x + w - 1; gx += 4) t.rect(gx, y + 3, 1, 7, 5);
      x += w;
    }
  }
  // SRAM-Felder
  const sram = (x0: number, y0: number, w: number, h: number) => {
    t.rect(x0 - 1, y0 - 1, w + 2, h + 2, 1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) t.px(x0 + x, y0 + y, (x % 6 < 3) !== (y % 6 < 3) ? 12 : 13);
    for (let y = 0; y < h; y += 6) t.rect(x0, y0 + y, w, 1, 9);
  };
  sram(20, 26, 72, 48);
  sram(164, 110, 60, 42);
  // Metallebenen: lange Leitungen und Durchkontakte
  for (let y = 6; y < 192; y += 18) t.rect(0, y, FLOOR, 2, 6);
  for (let x = 10; x < FLOOR; x += 30) t.rect(x, 0, 2, 192, 7);
  for (let y = 6; y < 192; y += 18) for (let x = 10; x < FLOOR; x += 30) {
    t.rect(x - 1, y - 1, 4, 4, 10);
    if (r() < 0.35) { t.px(x, y, 9); leds.push({ x, y, on: 14, off: 9, seed: Math.floor(r() * 1e6), steady: false }); }
  }
  // FinFET-Querschnitt: Substrat, Finnen, Gate-Bögen, Kontakte
  const y0 = 196;
  t.rect(0, y0, FLOOR, 60, 2);
  t.rect(0, y0 + 46, FLOOR, 10, 8);
  for (let x = 0; x < FLOOR; x++) if ((x * 5) % 7 < 2) t.px(x, y0 + 50, 15);
  t.rect(0, y0 + 44, FLOOR, 2, 9);
  for (let g = 0; g < 8; g++) {
    const gx = g * 32 + 4;
    // drei Finnen
    for (let k = 0; k < 3; k++) { const fx = gx + 5 + k * 7; t.rect(fx, y0 + 26, 3, 18, 9); t.rect(fx, y0 + 26, 1, 18, 13); }
    // Gate legt sich als Bogen um die Finnen
    for (let x = 0; x < 26; x++) {
      const u = (x - 12.5) / 13, hgt = Math.round(Math.sqrt(Math.max(0, 1 - u * u)) * 22);
      t.rect(gx + x, y0 + 44 - hgt, 1, 3, 10);
      if (x > 1 && x < 24) t.px(gx + x, y0 + 44 - hgt, 11);
    }
    t.rect(gx, y0 + 34, 2, 10, 10); t.rect(gx + 24, y0 + 34, 2, 10, 10);
    // Kontakt nach oben zur Metallleitung
    t.rect(gx + 12, y0 + 6, 3, 14, 7); t.rect(gx + 11, y0 + 4, 5, 3, 10);
    leds.push({ x: gx + 13, y: y0 + 5, on: 14, off: 10, seed: Math.floor(r() * 1e6), steady: false });
  }
  t.rect(0, y0 + 2, FLOOR, 3, 6);
  paths.push(path([0, 7, 256, 7], 0xb8a8f0, 80, 2));
  paths.push(path([256, 79, 0, 79], 0xb8a8f0, 70, 2));
  paths.push(path([0, 151, 256, 151], 0xb8a8f0, 90, 2));
  paths.push(path([0, 199, 256, 199], 0xd0c4ff, 110, 3));
  paths.push(path([131, 0, 131, 192], 0xb8a8f0, 60, 1));
  return { pix: t, colors, leds, paths, fans: [], alpha: 0.95 };
}

// ───────────── Tiefere Etagen (Lift): Kabelschächte quer durch den Boden, Gitterbrücken darüber ─────────────
/** Farben der Schächte und Brücken ab Index 40 */
const LOWER_COL = ['#030407', '#0e1626', '#163a38', '#2b2040', '#4b5568', '#0b0d13', '#6a7488', '#3a4254', '#2a303d', '#8a7a3a', '#0b0c10', '#3fd3b5', '#1a1f2a'];
const L0 = 40;
/** Farbe einer Etage leicht verschieben: tiefer wird es kühler, dann wärmer, im Wechsel */
function shiftHex(hex: string, level: number): string {
  if (!hex) return hex;
  const k = [[1, 1, 1], [0.86, 0.98, 1.1], [1.08, 0.94, 0.86], [0.92, 0.9, 1.12]][level % 4];
  const c = [1, 3, 5].map((i, j) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k[j]))));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}
function lower(base: FloorArt, level: number): FloorArt {
  const t = new Tile(); t.data.set(base.pix.data);
  const r = rng(977 + level * 131);
  const geo = lowerGeo(level), hy = geo.hy, vx = geo.vx, W = LOWER.w;
  const inH = (y: number) => { const d = ((y - hy) % FLOOR + FLOOR) % FLOOR; return d < W; };
  const inV = (x: number) => { const d = ((x - vx) % FLOOR + FLOOR) % FLOOR; return d < W; };
  // Schacht: tiefe Dunkelheit, unten Kabelbündel, die Kanten fangen Licht
  const trench = (horiz: boolean) => {
    for (let a = 0; a < FLOOR; a++) for (let d = 0; d < W; d++) {
      const x = horiz ? a : vx + d, y = horiz ? hy + d : a;
      t.px(x, y, d === 0 ? L0 + 4 : d <= 2 ? L0 + 5 : d === W - 1 ? L0 + 12 : L0);
    }
    for (let k = 0; k < 4; k++) {
      const ph = r() * 6, off = 7 + k * 4.5, col = [L0 + 1, L0 + 2, L0 + 3, L0 + 1][k];
      for (let a = 0; a < FLOOR; a++) {
        const d = Math.round(off + Math.sin(a * 0.05 + ph) * 1.6);
        if (horiz) { t.px(a, hy + d, col); t.px(a, hy + d + 1, L0 + 10); } else { t.px(vx + d, a, col); t.px(vx + d + 1, a, L0 + 10); }
      }
    }
  };
  trench(true); trench(false);
  // Brücken: Gitter mit Geländer und Warnstreifen an den Enden
  const bridge = (horiz: boolean, at: number) => {
    const B = LOWER.bridge;
    for (let d = -2; d < W + 2; d++) for (let b = 0; b < B; b++) {
      const x = horiz ? at + b : vx + d, y = horiz ? hy + d : at + b;
      const edge = b === 0 || b === B - 1, end = d < 0 || d >= W;
      const c = end ? (((b + d) >> 1) & 1 ? L0 + 9 : L0 + 10) : edge || b === 1 || b === B - 2 ? (edge ? L0 + 6 : L0 + 5) : ((b % 3 === 0 || d % 3 === 0) ? L0 + 8 : L0 + 7);
      t.px(x, y, c);
    }
  };
  for (const x of geo.hb) bridge(true, x);
  for (const y of geo.vb) bridge(false, y);
  const colors = base.colors.map((c) => shiftHex(c, level));
  while (colors.length < L0) colors.push('');
  colors.push(...LOWER_COL);
  // LEDs und Pulse im Schacht fallen weg, ein paar Signallichter tief unten kommen dazu
  const leds = base.leds.filter((l) => !inH(l.y) && !inV(l.x));
  for (let i = 0; i < 10; i++) {
    const horiz = i % 2 === 0, a = Math.floor(r() * FLOOR), d = 5 + Math.floor(r() * (W - 10));
    leds.push({ x: horiz ? a : vx + d, y: horiz ? hy + d : a, on: L0 + 11, off: L0 + 1, seed: 7000 + i * 13 + level, steady: false });
  }
  return { pix: t, colors, leds, paths: base.paths, fans: base.fans, alpha: base.alpha };
}

const MAKERS: Record<string, () => FloorArt> = { hall, cooling, voltage, neural };
const cache: Record<string, FloorArt> = {};
/** Boden eines Sektors; level > 0 sind die Etagen unter dem Lift */
export function floorArt(stage: string, level = 0): FloorArt {
  const base = (cache[stage] ??= (MAKERS[stage] ?? hall)());
  if (level <= 0) return base;
  return (cache[stage + ':' + level] ??= lower(base, level));
}

/** Ist LED `l` im Bild `f` (0..3) an? */
export function ledOn(l: Led, f: number): boolean {
  if (l.steady) return true;
  const h = Math.imul(l.seed ^ (f * 0x9e3779b1), 0x85ebca6b) >>> 0;
  return (h & 7) < 5;
}
