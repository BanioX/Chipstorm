import type { Pix, Reg } from './pix';
import { artRng } from './pix';
import { C, darker, lighter } from './palette';

/*
 * Bosse: je 4 Frames Leerlauf-Schleife (boss_<id>_0..3).
 * Ablauf je Boss: Körper zeichnen → shade() → Leuchtteile → outline() → Licht ohne Kontur (Strahlen, Dampf, Funken).
 */

type G = Pix;
const PI = Math.PI;
/** Schweben/Atmen je Frame */
const BOB = [0, -1, -2, -1];

// ---------- Hilfen ----------

function hash(a: number, b: number, c = 0): number {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Hellere / dunklere Stufe, auch für Leuchtfarben */
function hi(c: number): number {
  if (c === C.pink || c === C.ice || c === C.lime || c === C.cream) return C.white;
  if (c === C.neon) return C.ice;
  if (c === C.yellow) return C.cream;
  return lighter(c);
}
function lo(c: number): number {
  if (c === C.neon) return C.green;
  if (c === C.lime) return C.mint;
  if (c === C.ice) return C.sky;
  return darker(c);
}
/** Pixel nur auf leere Fläche (Licht ohne Kontur) */
function soft(g: G, x: number, y: number, c: number): void { if (g.in(Math.round(x), Math.round(y)) && !g.get(Math.round(x), Math.round(y))) g.px(x, y, c); }
/** Pixel nur auf bereits gefüllte Fläche */
function over(g: G, x: number, y: number, c: number): void { if (g.get(Math.round(x), Math.round(y)) > 1) g.px(x, y, c); }

function thick(g: G, x0: number, y0: number, x1: number, y1: number, r: number, c: number): void {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5));
  for (let i = 0; i <= n; i++) g.circle(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, r, c);
}
/** Bézier (6 Zahlen = quadratisch, 8 = kubisch) */
function bez(p: number[], t: number): [number, number] {
  const u = 1 - t;
  if (p.length === 6) return [u * u * p[0] + 2 * u * t * p[2] + t * t * p[4], u * u * p[1] + 2 * u * t * p[3] + t * t * p[5]];
  return [
    u * u * u * p[0] + 3 * u * u * t * p[2] + 3 * u * t * t * p[4] + t * t * t * p[6],
    u * u * u * p[1] + 3 * u * u * t * p[3] + 3 * u * t * t * p[5] + t * t * t * p[7],
  ];
}
function pts(p: number[], n: number): [number, number][] { const o: [number, number][] = []; for (let i = 0; i <= n; i++) o.push(bez(p, i / n)); return o; }
/** Dickes Kabel entlang einer Kurve, mit Glanzlinie und Ringen */
function cable(g: G, p: number[], r: number, c: number, ring = 0, r1 = r): void {
  const n = 48, q = pts(p, n);
  q.forEach(([x, y], i) => g.circle(x, y, r + (r1 - r) * (i / n), c));
  q.forEach(([x, y], i) => { const rr = r + (r1 - r) * (i / n); g.circle(x - rr * 0.35, y - rr * 0.45, Math.max(0, rr * 0.3), hi(c)); });
  if (ring) for (let i = ring; i < n; i += ring) {
    const [x, y] = q[i], [x2, y2] = q[i + 1], l = Math.hypot(x2 - x, y2 - y) || 1, nx = -(y2 - y) / l, ny = (x2 - x) / l, rr = r + (r1 - r) * (i / n);
    g.line(x + nx * rr, y + ny * rr, x - nx * rr, y - ny * rr, lo(c));
  }
}
/** Kristallsplitter: Spitze in Richtung ang, Licht von oben links */
function shard(g: G, cx: number, cy: number, ang: number, len: number, wid: number, c: number, back = 0.4): void {
  const dx = Math.cos(ang), dy = Math.sin(ang), px = -dy, py = dx;
  const tx = cx + dx * len, ty = cy + dy * len, bx = cx - dx * len * back, by = cy - dy * len * back;
  g.poly([tx, ty, cx + px * wid, cy + py * wid, bx, by, cx - px * wid, cy - py * wid], lo(c));
  const s = px + py < 0 ? 1 : -1;
  g.poly([tx, ty, cx + px * wid * s, cy + py * wid * s, bx, by], c);
  g.line(bx + dx, by + dy, tx - dx, ty - dy, hi(c));
}
/** Lüfter mit 4 Flügeln, dreht pro Frame um 1/8 Viertel */
function fan(g: G, cx: number, cy: number, r: number, f: number, rim: number, blade: number, hub: number): void {
  g.circle(cx, cy, r, rim); g.circle(cx, cy, r - 1.2, C.ink);
  const R = r - 1.5;
  for (let k = 0; k < 4; k++) {
    const a = (k * PI) / 2 + (f * PI) / 8;
    g.poly([cx, cy, cx + Math.cos(a) * R, cy + Math.sin(a) * R, cx + Math.cos(a + 0.8) * R, cy + Math.sin(a + 0.8) * R], blade);
  }
  g.circle(cx, cy, Math.max(1, r * 0.32), hub);
}
/** Leuchtkern aus Ringen (außen → innen) mit Glanzpunkt */
function core(g: G, cx: number, cy: number, r: number, cols: number[]): void {
  cols.forEach((c, i) => g.circle(cx, cy, (r * (cols.length - i)) / cols.length, c));
  g.px(cx - r * 0.4, cy - r * 0.4, C.white);
}
function rivet(g: G, x: number, y: number): void { g.px(x, y, C.steelL); g.px(x + 1, y + 1, C.ink); }
/** Funke: Kreuz mit hellem Kern */
function spark(g: G, x: number, y: number, c: number, s = 1): void {
  for (let i = 1; i <= s; i++) { soft(g, x - i, y, c); soft(g, x + i, y, c); soft(g, x, y - i, c); soft(g, x, y + i, c); }
  soft(g, x, y, C.white);
}
/** Zackiger Blitz von A nach B */
function bolt(g: G, x0: number, y0: number, x1: number, y1: number, seed: number, outer: number, inner: number, amp = 3, n = 6): [number, number][] {
  const rnd = artRng(seed), l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l, ny = (x1 - x0) / l, q: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, o = i === 0 || i === n ? 0 : (rnd() * 2 - 1) * amp;
    q.push([x0 + (x1 - x0) * t + nx * o, y0 + (y1 - y0) * t + ny * o]);
  }
  for (let i = 0; i < n; i++) { const [a, b] = q[i], [c, d] = q[i + 1]; g.line(a + 1, b, c + 1, d, outer); g.line(a, b + 1, c, d + 1, outer); }
  for (let i = 0; i < n; i++) { const [a, b] = q[i], [c, d] = q[i + 1]; g.line(a, b, c, d, inner); }
  return q;
}
function frames(reg: Reg, id: string, w: number, h: number, draw: (g: G, f: number) => void): void {
  for (let f = 0; f < 4; f++) reg(`boss_${id}_${f}`, w, h, (g) => draw(g, f));
}
const LED = [C.neon, C.sky, C.lime, C.ice];
function led(i: number, j: number, f: number): number { return hash(i, j, f) > 0.42 ? LED[Math.floor(hash(j, i) * LED.length)] : C.navy; }

// ---------- Serverhalle ----------

/** Rack-Koloss: Golem aus Server-Racks, Kabel-Arme, Neon-Kern */
function rack(g: G, f: number): void {
  const o = BOB[f], t = 18 + o, sw = [0, 1, 2, 1][f];
  // Beine (fest am Boden)
  for (const lx of [17, 37]) {
    g.rect(lx, 44, 10, 15, C.steelD);
    for (let y = 46; y < 57; y += 4) g.rect(lx + 1, y, 8, 3, C.steel);
    g.rect(lx - 3, 57, 16, 5, C.steel); g.rect(lx - 3, 57, 16, 1, C.steelL);
  }
  g.rect(13, t + 25, 38, 5, C.slate);
  // Arme: Kabelbündel mit Stecker-Fäusten
  for (const s of [-1, 1]) {
    const bx = s < 0 ? 8 : 55, ex = bx + s * (1 + sw);
    [C.navy, C.plum, C.steelD].forEach((c, k) => {
      const d = (k - 1) * 2;
      cable(g, [bx + d, t + 7, bx + d + s * 5, t + 15, ex + d - s * 3, t + 20, ex + d * 0.5, 44 + o], 1.5, c);
    });
    g.rect(ex - 4, 43 + o, 9, 7, C.steelL); g.rect(ex - 4, 48 + o, 9, 2, C.steel);
    for (let i = 0; i < 4; i++) g.px(ex - 3 + i * 2, 50 + o, C.yellow);
  }
  // Rumpf: Rack mit Schienen und Einschüben
  g.rect(11, t, 42, 26, C.steelD);
  g.rect(11, t, 3, 26, C.steel); g.rect(50, t, 3, 26, C.steel);
  for (let y = t + 1; y < t + 25; y += 3) { g.px(12, y, C.ink); g.px(51, y, C.ink); }
  for (let i = 0; i < 6; i++) {
    const y = t + 1 + i * 4;
    g.rect(15, y, 34, 3, i % 2 ? C.slate : C.steel);
    for (let x = 41; x < 48; x += 2) g.px(x, y + 1, C.steelD);
  }
  // Kern-Fassung
  g.circle(32, t + 12, 8, C.steelL); g.circle(32, t + 12, 7, C.ink);
  // Schultern
  for (const sx of [1, 51]) {
    g.rect(sx, t - 2, 12, 10, C.steel); g.rect(sx, t - 2, 12, 2, C.steelL); g.rect(sx + 1, t + 5, 10, 1, C.steelD);
    rivet(g, sx + 2, t + 1); rivet(g, sx + 8, t + 1);
  }
  // Kopf: 2-HE-Server mit Visier
  const hy = 4 + o;
  g.rect(28, hy + 12, 8, 3, C.steelD);
  g.rect(18, hy + 3, 3, 7, C.steelD); g.rect(43, hy + 3, 3, 7, C.steelD);
  g.rect(21, hy, 22, 13, C.steel); g.rect(21, hy, 22, 2, C.steelL);
  g.rect(23, hy + 4, 18, 5, C.ink); g.rect(24, hy + 10, 16, 1, C.steelD);
  g.line(25, hy, 22, hy - 2, C.steelD); g.line(39, hy, 42, hy - 2, C.steelD);
  g.shade();
  // Leuchtteile
  for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) g.px(16 + k * 2, t + 2 + i * 4, led(i, k, f));
  for (let k = 0; k < 4; k++) { g.px(19 + k * 7, t + 27, led(9, k, f)); }
  for (const lx of [18, 38]) for (let y = 47; y < 57; y += 4) g.px(lx, y, led(lx, y, f));
  const cr = f % 2 ? 6 : 5;
  core(g, 32, t + 12, cr, [C.green, C.neon, C.ice, C.white]);
  shard(g, 38, t + 6, -PI / 3, 6, 2, C.neon);
  shard(g, 25, t + 18, (3 * PI) / 4, 5, 2, C.neon);
  shard(g, 4, t - 3, -PI / 2 - 0.3, 5, 2, C.neon);
  shard(g, 59, t - 3, -PI / 2 + 0.3, 5, 2, C.neon);
  const eye = f === 1 || f === 2 ? C.ice : C.neon;
  g.rect(26, hy + 5, 4, 2, eye); g.rect(34, hy + 5, 4, 2, eye);
  g.px(24 + ((f * 5) % 16), hy + 8, C.sky);
  g.px(22, hy - 2, f % 2 ? C.lime : C.green); g.px(42, hy - 2, f % 2 ? C.green : C.lime);
  g.outline();
}

/** Stecker-Kopf: Keil mit Kiefer, Zinken als Zähne, Funken. x,y = Kabelansatz links */
function plugHead(g: G, x: number, y: number, body: number, prong: number, kind: number, open: number): void {
  const jy = (dx: number) => y + 2 + (open * 2 * dx) / 20;
  // Rachen
  g.poly([x, y - 1, x + 21, y - 2, x + 20, jy(20) + 1, x, y + 4], C.wine);
  g.poly([x + 2, y + 1, x + 12, y, x + 12, jy(12), x + 2, y + 3], C.crimson);
  // Knickschutz mit Rillen
  g.rect(x - 6, y - 5, 7, 10, C.steelD);
  for (let i = 0; i < 4; i++) g.line(x - 6 + i * 2, y - 5, x - 6 + i * 2, y + 4, C.ink);
  // Oberkopf: Keil
  g.poly([x - 1, y - 9, x + 9, y - 12, x + 17, y - 10, x + 22, y - 5, x + 22, y - 1, x - 1, y], body);
  g.line(x + 1, y - 4, x + 20, y - 4, lo(body));
  // Unterkiefer
  g.poly([x - 1, y + 2, x + 20, jy(20), x + 19, jy(19) + 4, x + 12, jy(12) + 5, x - 1, y + 6], lo(body));
  // Zinken/Zähne
  if (kind === 0) {
    g.rect(x + 22, y - 8, 6, 2, prong); g.rect(x + 22, y - 4, 6, 2, prong);
    g.rect(x + 20, Math.round(jy(20)) - 1, 5, 2, prong);
  } else if (kind === 1) {
    g.rect(x + 22, y - 9, 3, 8, C.steelL); g.rect(x + 25, y - 8, 3, 6, C.steelD);
    for (let i = 0; i < 3; i++) g.px(x + 26, y - 7 + i * 2, prong);
    g.rect(x + 19, Math.round(jy(19)) - 1, 4, 3, C.steelL);
  } else {
    g.rect(x + 22, y - 9, 3, 9, C.steelL); g.rect(x + 25, y - 5, 5, 1, prong);
    g.rect(x + 19, Math.round(jy(19)) - 1, 5, 1, prong);
  }
  // Zähne im Rachen
  for (let i = 0; i < 3; i++) { const tx = x + 6 + i * 5; g.poly([tx, y - 1, tx + 3, y - 1, tx + 1.5, y + 2], C.steelL); g.poly([tx + 2, jy(tx + 2 - x) + 1, tx + 5, jy(tx + 5 - x) + 1, tx + 3.5, jy(tx - x) - 2], C.steelL); }
  rivet(g, x + 2, y - 8); rivet(g, x + 2, y + 4);
  // Braue
  g.line(x + 9, y - 10, x + 16, y - 7, C.ink);
}
function plugEye(g: G, x: number, y: number, eye: number, f: number): void {
  g.rect(x + 11, y - 8, 4, 2, C.ink); g.rect(x + 12, y - 8, 3, 1, f % 2 ? hi(eye) : eye); g.px(x + 13, y - 7, eye);
}
function plugSparks(g: G, x: number, y: number, open: number, f: number, seed: number): void {
  const rnd = artRng(seed * 7 + f * 13 + 1);
  for (let i = 0; i < 6; i++) soft(g, x + 23 + Math.floor(rnd() * 6), y - 1 + Math.floor(rnd() * (open * 2 + 3)), rnd() > 0.5 ? C.yellow : C.cream);
  if ((f + seed) % 2 === 0) spark(g, x + 27, y + open, C.yellow, 2);
}

/** Kabelhydra: Kabelstrang-Körper, drei Stecker-Köpfe pendeln */
function hydra(g: G, f: number): void {
  const heads = [
    { x: 27, y: 13, neck: C.steelD, body: C.slate, prong: C.sand, eye: C.neon, kind: 0, ph: 0, s: [12, 48], c: [0, 30, 6, 12] },
    { x: 48, y: 31, neck: C.navy, body: C.steel, prong: C.yellow, eye: C.ice, kind: 1, ph: 1, s: [24, 46], c: [26, 28, 34, 28] },
    { x: 42, y: 50, neck: C.plum, body: C.dusk, prong: C.steelL, eye: C.lime, kind: 2, ph: 2, s: [30, 54], c: [34, 52, 32, 50] },
  ];
  const sway = [0, 1, 0, -1], dip = [0, -1, -2, -1];
  const pos = heads.map((h) => ({ x: h.x + sway[(f + h.ph) % 4] * 2, y: h.y + dip[(f + h.ph) % 4], open: [1, 2, 3, 2][(f + h.ph) % 4] }));
  // Schwanz-Kabel mit Stecker
  cable(g, [14, 56, 6, 62, 2, 58, 3, 50], 2, C.steelD);
  g.rect(0, 45, 6, 5, C.steel); g.px(1, 44, C.sand); g.px(4, 44, C.sand);
  // Körper: Knäuel
  g.ellipse(22, 52, 18, 10, C.night);
  const loops: [number[], number][] = [
    [[4, 56, 12, 42, 30, 40, 40, 52], C.steelD], [[6, 58, 18, 50, 30, 58, 40, 58], C.navy],
    [[8, 50, 20, 40, 34, 46, 36, 60], C.plum], [[10, 61, 22, 58, 28, 50, 38, 47], C.forest],
  ];
  loops.forEach(([p, c]) => cable(g, p, 2.4, c, 8));
  // Hälse
  heads.forEach((h, i) => {
    const P = pos[i];
    cable(g, [h.s[0], h.s[1], h.c[0], h.c[1], h.c[2], h.c[3] + (P.y - h.y), P.x - 6, P.y], 3.4, h.neck, 6, 3);
  });
  // Kabelbinder
  for (const [x, y] of [[13, 46], [27, 47], [21, 56]]) g.rect(x, y - 3, 2, 7, C.steelL);
  heads.forEach((h, i) => plugHead(g, pos[i].x, pos[i].y, h.body, h.prong, h.kind, pos[i].open));
  g.shade();
  heads.forEach((h, i) => plugEye(g, pos[i].x, pos[i].y, h.eye, f + i));
  shard(g, 9, 44, -PI / 2 - 0.5, 6, 2, C.neon); shard(g, 33, 44, -PI / 2 + 0.4, 5, 2, C.neon); shard(g, 22, 43, -PI / 2, 4, 1.5, C.ice);
  for (let i = 0; i < 5; i++) g.px(10 + i * 5, 51 + (i % 2) * 3, led(i, 3, f));
  g.outline();
  heads.forEach((_, i) => plugSparks(g, pos[i].x, pos[i].y, pos[i].open, f, i));
}

/** Schlüssel am Bund */
function key(g: G, x: number, y: number, a: number, len: number, c: number): void {
  const dx = Math.sin(a), dy = Math.cos(a), px = dy, py = -dx;
  g.ring(x + dx * 2, y + dy * 2, 2.2, c, 1.6);
  thick(g, x + dx * 4, y + dy * 4, x + dx * (4 + len), y + dy * (4 + len), 0.6, c);
  for (let i = 0; i < 3; i++) {
    const t = 4 + len - i * 2, w = i === 1 ? 2 : 3;
    g.line(x + dx * t, y + dy * t, x + dx * t + px * w, y + dy * t + py * w, c);
  }
}

/** Der Verwalter: Robe aus Datenbändern, Terminal-Kopf, Schlüsselbund, schwebt */
function root(g: G, f: number): void {
  const o = BOB[f], top = 27 + o, fl = [0, 1, 2, 1];
  // Kapuze hinter dem Monitor
  g.poly([24, 30 + o, 22, 14 + o, 28, 4 + o, 40, 0 + o, 52, 4 + o, 58, 14 + o, 56, 30 + o], C.plum);
  g.poly([27, 28 + o, 26, 14 + o, 31, 7 + o, 40, 4 + o, 49, 7 + o, 54, 14 + o, 53, 28 + o], C.night);
  // Robe: senkrechte Datenbänder mit zerfranstem Saum
  for (let x = 10; x < 70; x++) {
    const band = Math.floor((x - 10) / 4), col = (x - 10) % 4;
    const hem = 63 + o + Math.round(hash(band, 7) * 7) + fl[(band + f) % 4];
    for (let y = top; y <= hem; y++) {
      const half = 10 + (y - top) * 0.42;
      if (Math.abs(x + 0.5 - 40) > half) continue;
      let c: number = band % 2 ? C.dusk : C.plum;
      if (Math.abs(x + 0.5 - 40) < 3) c = C.night;
      else if (col === 3) c = band % 2 ? C.plum : C.night;
      else if (col === 1 && hash(band, ((((y - 2 * f) % 8) + 8) % 8)) > 0.6) c = band % 2 ? C.slate : C.purple;
      if (y >= hem - 1 && col !== 3) c = band % 2 ? C.mauve : C.purple;
      g.px(x, y, c);
    }
  }
  // Ärmel links (erhoben, Kristall in der Hand) und rechts (hält den Bund)
  g.poly([18, top + 3, 26, top + 5, 16, top + 14, 9, top + 9], C.dusk);
  g.poly([8, top + 9, 12, top + 3, 16, top + 6, 12, top + 12], C.plum);
  g.rect(7, top + 1, 5, 4, C.steelL); g.px(7, top, C.steel); g.px(11, top, C.steel);
  g.poly([55, top + 2, 61, top, 70, top + 13, 63, top + 16], C.dusk);
  g.poly([63, top + 13, 69, top + 11, 71, top + 15, 65, top + 18], C.plum);
  g.rect(64, top + 16, 6, 4, C.steelL);
  // Gürtel aus Kabel
  const by = top + 17, bh = 10 + 17 * 0.42;
  g.rect(Math.ceil(40 - bh), by, Math.floor(bh * 2), 3, C.steelD);
  // Kragen und Schulterstücke
  g.poly([24, top - 1, 56, top - 1, 61, top + 7, 19, top + 7], C.slate);
  g.ellipse(21, top + 3, 6, 4, C.steel); g.ellipse(59, top + 3, 6, 4, C.steel);
  rivet(g, 19, top + 2); rivet(g, 57, top + 2);
  // Röhrenmonitor
  g.rect(28, 9 + o, 24, 18, C.grey); g.rect(28, 9 + o, 24, 2, C.white); g.rect(28, 25 + o, 24, 2, C.mauve);
  g.rect(30, 11 + o, 20, 13, C.ink);
  g.rect(36, 27 + o, 8, 1, C.steel);
  // Schlüsselbund
  const kx = 67, ky = top + 26, sway = [0, 0.1, 0.18, 0.1][f];
  g.line(kx, top + 19, kx, ky - 5, C.steelD);
  const keys: [number, number, number][] = [[-0.55, 10, C.sand], [-0.15, 13, C.steelL], [0.25, 11, C.yellow]];
  keys.forEach(([a, l, c]) => key(g, kx + Math.sin(a + sway) * 5, ky + Math.cos(a + sway) * 5, a + sway, l, c));
  g.ring(kx, ky, 5, C.ochre, 2); g.ring(kx, ky, 5, C.yellow, 1);
  g.shade();
  // Bildschirm: Scanlinien, Code-Striche, Cursor-Auge
  for (let y = 12; y < 24; y += 2) g.line(31, y + o, 48, y + o, C.forest);
  for (let r = 0; r < 4; r++) {
    const len = 2 + Math.floor(hash(r, 3, Math.floor(f / 2)) * 6);
    g.line(32, 13 + r * 3 + o, 32 + len, 13 + r * 3 + o, r === 3 ? C.mint : C.green);
  }
  const cur = f < 2 ? C.lime : C.mint;
  g.rect(42, 14 + o, 4, 7, cur); g.rect(43, 15 + o, 2, 2, f < 2 ? C.white : C.lime);
  g.px(30, 25 + o, C.lime); g.px(32, 25 + o, led(1, 1, f)); g.px(34, 25 + o, led(2, 1, f));
  // Datenstrom vorne
  for (let y = top + 1; y < 72; y++) for (let x = 38; x <= 41; x++)
    if (g.get(x, y) === C.night && hash(x, (((y - 2 * f) % 8) + 8) % 8, 5) > 0.55) g.px(x, y, hash(x, y) > 0.7 ? C.lime : C.green);
  g.rect(39, by, 2, 3, C.neon); g.px(39, by, C.ice);
  for (const sx of [17, 22, 57, 62]) g.px(sx, top + 4, led(sx, 2, f));
  // glitchender Kristallschlüssel und Admin-Kristall
  const a = 0.65 + sway;
  key(g, kx + Math.sin(a) * 5, ky + Math.cos(a) * 5, a, 8, C.neon);
  shard(g, 9, top - 4, -PI / 2 - 0.1, 6 + (f % 2), 3, C.lime, 0.7);
  g.outline();
  // Schein um den Kristall
  if (f % 2) { spark(g, 9, top - 12, C.lime, 2); } else { soft(g, 6, top - 7, C.lime); soft(g, 13, top - 9, C.mint); }
  // Schwebeleuchten und fallende Bits
  for (let x = 24; x <= 56; x++) for (let y = 71; y <= 79; y++) {
    const d = ((x - 40) / 16) ** 2 + ((y - 75) / 3) ** 2;
    if (d < 1 && (x + y) % 2 === 0) soft(g, x, y, d < 0.35 ? C.lime : C.green);
  }
  for (let i = 0; i < 8; i++) {
    const x = 24 + Math.floor(hash(i, 9) * 32), y = 66 + ((Math.floor(hash(i, 4) * 12) + f * 3) % 12);
    soft(g, x, y, i % 2 ? C.mint : C.green);
  }
}

// ---------- Kühlkreislauf ----------

/** Kältekompressor: Kugel mit Kühlrippen, Frostdampf, Eisauge */
function compressor(g: G, f: number): void {
  const o = [0, 0, -1, -1][f], cx = 31, cy = 36 + o;
  // Beine und Fußplatten
  thick(g, cx - 9, cy + 13, 17, 57, 2, C.steelD); thick(g, cx + 9, cy + 13, 46, 57, 2, C.steelD);
  g.rect(11, 57, 13, 5, C.steel); g.rect(40, 57, 13, 5, C.steel);
  // Rohr nach hinten
  cable(g, [cx - 15, cy + 8, 2, cy + 6, 0, 54, 8, 58], 2.2, C.steel, 7);
  // Kugel
  g.circle(cx, cy, 20, C.steelD); g.circle(cx - 1, cy - 1, 18, C.steel); g.circle(cx - 6, cy - 7, 8, C.steelL);
  // Kühlrippen
  for (let dy = -13; dy <= 17; dy += 6) {
    const w = Math.round(Math.sqrt(Math.max(0, 400 - dy * dy))) + 3;
    g.line(cx - w, cy + dy, cx + w, cy + dy, C.steelL); g.line(cx - w, cy + dy + 1, cx + w, cy + dy + 1, C.slate);
  }
  // Ventilkappe oben
  g.rect(cx - 4, cy - 24, 8, 5, C.steel); g.rect(cx - 6, cy - 25, 12, 2, C.steelL); g.rect(cx - 1, cy - 27, 2, 2, C.steelD);
  // Auge mit Fassung
  const ex = cx + 5, ey = cy + 1;
  g.circle(ex, ey, 9, C.steelL); g.circle(ex, ey, 7, C.ink);
  for (const [ax, ay] of [[-7, -7], [6, -7], [-7, 6], [6, 6]]) rivet(g, ex + ax, ey + ay);
  // Manometer
  g.circle(cx - 12, cy + 9, 3, C.white); g.ring(cx - 12, cy + 9, 3, C.steelD);
  g.shade();
  const ir = [6, 5, 5, 6][f];
  core(g, ex, ey, ir, [C.navy, C.blue, C.sky, C.ice]);
  g.rect(ex, ey - 3, 1, 6, C.ink); g.px(ex - 2, ey - 3, C.white); g.px(ex - 3, ey - 2, C.white);
  const na = -PI / 2 + [0.6, 1.1, 0.9, 1.4][f];
  g.line(cx - 12, cy + 9, cx - 12 + Math.cos(na) * 2.5, cy + 9 + Math.sin(na) * 2.5, C.red);
  // Frost oben
  for (let y = cy - 20; y < cy - 4; y++) for (let x = cx - 20; x < cx + 20; x++) if (g.get(x, y) > 1 && !g.get(x, y - 2) && hash(x, y) > 0.35) g.px(x, y, hash(y, x) > 0.5 ? C.ice : C.white);
  for (let dy = -13; dy <= 17; dy += 6) for (let k = -18; k <= 18; k += 3) if (hash(k, dy) > 0.6) { const x = cx + k, y = cy + dy + 2; over(g, x, y, C.ice); if (hash(dy, k) > 0.5) over(g, x, y + 1, C.sky); }
  shard(g, cx - 12, cy - 15, -2.3, 7, 2, C.ice); shard(g, cx - 5, cy - 19, -1.9, 6, 2, C.ice); shard(g, cx + 11, cy - 16, -1.1, 5, 1.6, C.ice);
  shard(g, cx + 15, cy - 9, -0.6, 4, 1.4, C.neon);
  g.outline();
  // Frostdampf
  for (let k = 0; k < 3; k++) {
    const t = ((f + k * 1.33) % 4) / 4, px = cx + t * 7 - 1, py = cy - 28 - t * 9, r = 1.5 + t * 2.5;
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
      const d = Math.hypot(x, y) / r;
      if (d < 1 && (d < 0.5 || (x + y + f) % 2 === 0)) soft(g, px + x, py + y, d < 0.55 ? C.white : C.ice);
    }
  }
  for (let k = 0; k < 2; k++) {
    const t = ((f + k * 2) % 4) / 4, px = cx - 22 - t * 6, py = cy - 6 - t * 3;
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (Math.hypot(x, y) < 1 + t * 2 && (x + y) % 2 === 0) soft(g, px + x, py + y, C.ice);
  }
}

/** Pumpen-Leviathan: Schlange aus Rohrsegmenten, Ventilräder, Pumpenkopf mit Eiszähnen */
function leviathan(g: G, f: number): void {
  const ph = (f * PI) / 2, X1 = 64;
  const Y = (x: number) => 40 + (2 + 9 * (1 - x / X1)) * Math.sin(x / 10 - ph);
  const R = (x: number) => 2.5 + 7 * (x / X1);
  // Körper als Rohr
  for (let x = 4; x <= X1; x += 0.5) g.circle(x, Y(x), R(x), C.steelD);
  for (let x = 4; x <= X1; x += 0.5) g.circle(x, Y(x) - R(x) * 0.3, R(x) * 0.62, C.steel);
  for (let x = 4; x <= X1; x += 0.5) g.circle(x - 0.5, Y(x) - R(x) * 0.6, R(x) * 0.2, C.steelL);
  // Schaugläser mit Kühlmittel
  const glass = [16, 34, 52];
  glass.forEach((x) => g.rect(x - 2, Math.round(Y(x)) - 1, 5, 3, C.ink));
  // Flansche und Ventilräder
  const fl = [10, 22, 28, 40, 46, 58];
  const flange = (x: number) => {
    const sl = Y(x + 0.5) - Y(x - 0.5), l = Math.hypot(1, sl), nx = -sl / l, ny = 1 / l, r = R(x) + 1.5;
    g.line(x - nx * r, Y(x) - ny * r, x + nx * r, Y(x) + ny * r, C.steelL);
    g.line(x + 1 - nx * r, Y(x) - ny * r, x + 1 + nx * r, Y(x) + ny * r, C.ink);
    return { nx, ny, r };
  };
  const wheels: { x: number; y: number }[] = [];
  fl.forEach((x, i) => { const n = flange(x); if (i % 2) { const wx = x - n.nx * (n.r + 4), wy = Y(x) - n.ny * (n.r + 4); g.line(x, Y(x) - n.ny * n.r, wx, wy, C.steelD); wheels.push({ x: wx, y: wy }); } });
  // Pumpenkopf
  const hx = X1, hy = Math.round(Y(X1)), op = [2, 3, 4, 3][f];
  const jy = (dx: number) => hy + 3 + (op * 2.4 * dx) / 26;
  g.poly([hx - 2, hy - 1, hx + 30, hy - 2, hx + 27, jy(27) + 1, hx - 2, hy + 5], C.navy);
  g.poly([hx - 7, hy - 7, hx, hy - 14, hx + 14, hy - 16, hx + 24, hy - 11, hx + 30, hy - 4, hx + 30, hy - 1, hx - 2, hy + 1, hx - 8, hy], C.steel);
  g.poly([hx - 4, hy + 3, hx + 26, jy(26), hx + 26, jy(26) + 4, hx + 18, jy(18) + 6, hx + 2, hy + 12, hx - 6, hy + 8], C.steelD);
  g.line(hx - 4, hy - 8, hx + 24, hy - 11, C.steelL);
  g.rect(hx + 9, hy - 21, 4, 6, C.steelD); g.rect(hx + 8, hy - 22, 6, 2, C.steelL);
  g.circle(hx + 4, hy - 5, 6, C.steelL); g.ring(hx + 4, hy - 5, 6, C.slate);
  for (let k = 0; k < 6; k++) { const a = (k * PI) / 3; g.px(hx + 4 + Math.cos(a) * 5, hy - 5 + Math.sin(a) * 5, C.ink); }
    g.shade();
  // Kühlmittel leuchtet
  glass.forEach((x, i) => { const y = Math.round(Y(x)); g.rect(x - 1, y, 3, 1, (i + f) % 2 ? C.ice : C.sky); g.px(x - 1, y, C.white); });
  // Ventilräder drehen
  wheels.forEach((w, i) => {
    g.ring(w.x, w.y, 3, C.red); g.px(w.x - 2, w.y - 2, C.orange);
    const a = (f * PI) / 8 + i;
    for (let k = 0; k < 2; k++) { const b = a + (k * PI) / 2; g.line(w.x - Math.cos(b) * 2.5, w.y - Math.sin(b) * 2.5, w.x + Math.cos(b) * 2.5, w.y + Math.sin(b) * 2.5, C.crimson); }
    g.px(w.x, w.y, C.yellow);
  });
  // Spirale des Pumpengehäuses
  for (let t = 0; t < 10; t += 0.25) g.px(hx + 4 + Math.cos(t + f * 1.5) * t * 0.42, hy - 5 + Math.sin(t + f * 1.5) * t * 0.42, C.steel);
  g.px(hx + 4, hy - 5, C.ice);
  // Rachen-Glühen und Eiszähne
  for (let x = hx - 1; x < hx + 28; x++) for (let y = hy; y < jy(x - hx); y++) if (g.get(x, y) === C.navy) g.px(x, y, x - hx < 8 + op ? (x - hx < 3 ? C.ice : C.sky) : C.blue);
  for (let k = 0; k < 5; k++) {
    const tx = hx + 5 + k * 5, big = k % 2 === 0;
    g.poly([tx, hy - 1, tx + 4, hy - 1, tx + 2, hy + (big ? 5 : 3)], C.ice); g.line(tx + 1, hy - 1, tx + 2, hy + (big ? 3 : 2), C.white);
    const by = jy(tx + 2 - hx);
    g.poly([tx + 2, by + 1, tx + 5, by + 1, tx + 3.5, by - (big ? 2 : 3)], C.ice);
  }
  // Auge
  g.rect(hx + 16, hy - 11, 7, 4, C.ink); g.rect(hx + 17, hy - 10, 5, 2, f % 2 ? C.ice : C.neon); g.px(hx + 17, hy - 10, C.white); g.line(hx + 15, hy - 13, hx + 23, hy - 10, C.ink);
  // Frost auf dem Rücken, Eiszapfen am Bauch
  for (let x = 2; x <= 94; x++) {
    let ty = -1, by = -1;
    for (let y = 0; y < 64; y++) if (g.get(x, y) > 1) { if (ty < 0) ty = y; by = y; }
    if (ty >= 0 && hash(x, 1) > 0.3) g.px(x, ty, hash(x, 9) > 0.5 ? C.ice : C.white);
    if (by >= 0 && x < hx && hash(x, 2) > 0.72) { g.px(x, by + 1, C.ice); if (hash(x, 3) > 0.5) g.px(x, by + 2, C.sky); }
  }
  [16, 34, 52].forEach((x, i) => shard(g, x + 3, Y(x + 3) - R(x + 3) - 1, -PI / 2 + 0.35 - i * 0.1, 4 + i * 1.5, 1.8, i === 1 ? C.neon : C.ice));
  shard(g, 4, Y(4), PI + 0.55, 8, 2.4, C.ice); shard(g, 4, Y(4), PI - 0.55, 7, 2.4, C.ice); shard(g, 4, Y(4), PI, 5, 1.6, C.neon);
  shard(g, hx + 11, hy - 23, -PI / 2 - 0.3, 4, 1.5, C.ice); shard(g, hx - 2, hy - 12, -PI / 2 - 0.8, 5, 1.6, C.ice);
  g.outline();
  // Frosthauch aus dem Maul und aus dem Schnorchel
  for (let k = 0; k < 7; k++) { const t = ((k * 0.15 + f * 0.25) % 1); soft(g, hx + 30 + t * 2, hy + 1 + op / 2 + Math.sin(k * 2.1) * (1 + t * 3), t < 0.5 ? C.white : C.ice); }
  for (let k = 0; k < 3; k++) { const t = ((f + k * 1.33) % 4) / 4; soft(g, hx + 11 - t * 4, hy - 25 - t * 8, t < 0.5 ? C.white : C.ice); soft(g, hx + 12 - t * 4, hy - 25 - t * 8, C.ice); }
}

/** Absolut Null: schwebender Eiskristall-Kern mit rotierenden Splittern */
function zero(g: G, f: number): void {
  const o = BOB[f], cx = 40, cy = 40 + o;
  // innerer Frostring
  g.ring(cx, cy, 20, C.navy, 2);
  for (let k = 0; k < 12; k++) { const a = (k * PI) / 6 - (f * PI) / 24; g.circle(cx + Math.cos(a) * 19.5, cy + Math.sin(a) * 19.5, 1, C.blue); }
  // Kern: Doppelpyramide mit Facetten
  const T = [cx, cy - 19], UL = [cx - 11, cy - 5], LL = [cx - 9, cy + 9], B = [cx, cy + 20], LR = [cx + 9, cy + 9], UR = [cx + 11, cy - 5], M = [cx - 1, cy - 1];
  g.poly([...T, ...UR, ...LR, ...B, ...LL, ...UL], C.blue);
  g.poly([...T, ...UL, ...M], C.ice);
  g.poly([...T, ...M, ...UR], C.sky);
  g.poly([...UL, ...LL, ...M], C.sky);
  g.poly([...UR, ...M, ...LR], C.blue);
  g.poly([...LL, ...B, ...M], C.blue);
  g.poly([...M, ...B, ...LR], C.navy);
  g.line(T[0], T[1], UL[0], UL[1], C.white); g.line(T[0], T[1], M[0], M[1], C.white);
  g.line(UL[0], UL[1], M[0], M[1], C.ice); g.line(M[0], M[1], UR[0], UR[1], C.ice);
  // Splitter (8 außen, 8 innen gegenläufig)
  for (let k = 0; k < 8; k++) {
    const a = (k * PI) / 4 + (f * PI) / 16;
    shard(g, cx + Math.cos(a) * 29, cy + Math.sin(a) * 29, a, 8, 2.6, k % 2 ? C.ice : C.sky, 0.6);
  }
  for (let k = 0; k < 8; k++) {
    const a = (k * PI) / 4 + PI / 8 - (f * PI) / 16;
    shard(g, cx + Math.cos(a) * 23, cy + Math.sin(a) * 23, a, 3.5, 1.4, C.ice, 0.5);
  }
  // Glühen im Kern
  const p = [2, 3, 4, 3][f];
  g.poly([cx - 1, cy - 1 - p * 2, cx - 1 + p, cy - 1, cx - 1, cy - 1 + p * 2, cx - 1 - p, cy - 1], C.ice);
  g.poly([cx - 1, cy - p, cx, cy - 1, cx - 1, cy - 2 + p, cx - 2, cy - 1], C.white);
  // Risse
  g.line(cx + 3, cy + 4, cx + 6, cy + 11, C.ice); g.line(cx + 6, cy + 11, cx + 4, cy + 15, C.ice);
  g.line(cx - 5, cy - 9, cx - 8, cy - 3, C.white); g.px(cx + 5, cy + 8, C.white);
  g.outline();
  // Kälte-Halo und Glitzer
  for (let k = 0; k < 24; k++) { const a = (k * PI) / 12 + (f * PI) / 48; if (k % 3 !== f % 3) soft(g, cx + Math.cos(a) * 37, cy + Math.sin(a) * 37, k % 2 ? C.ice : C.sky); }
  const tw: [number, number][] = [[10, 12], [68, 16], [14, 66], [70, 62], [40, 3], [5, 40], [75, 40]];
  tw.forEach(([x, y], i) => { if ((i + f) % 3 === 0) spark(g, x, y + o, C.ice, 2); else if ((i + f) % 3 === 1) soft(g, x, y + o, C.ice); });
}

// ---------- Hochspannungskern ----------

/** Isolator-Stapel als Horn */
function insulator(g: G, x0: number, y0: number, x1: number, y1: number): void {
  thick(g, x0, y0, x1, y1, 1.5, C.steelD);
  const n = 6;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, r = 4 - t * 1.8;
    g.ellipse(x, y, r, 1.3, i % 2 ? C.grey : C.white);
  }
  g.circle(x1, y1, 2.2, C.steelL);
}

/** Trafo-Titan: Transformator-Riese, Isolator-Hörner, Spulen-Arme, Glut-Augen */
function transformer(g: G, f: number): void {
  const o = [0, 0, -1, -1][f], t = 26 + o;
  // Beine
  for (const lx of [22, 46]) {
    g.rect(lx, 62, 12, 11, C.steelD);
    for (let y = 64; y < 72; y += 3) g.rect(lx + 1, y, 10, 1, C.slate);
    g.rect(lx - 4, 72, 20, 6, C.steel); g.rect(lx - 4, 72, 20, 1, C.steelL);
  }
  // Hörner hinter dem Körper
  insulator(g, 27, t + 2, 10, 7 + o); insulator(g, 53, t + 2, 70, 7 + o);
  // Spulen-Arme
  for (const s of [-1, 1]) {
    const sx = 40 + s * 22, sy = t + 7, ex = 40 + s * 33, ey = t + 30;
    g.circle(sx, sy, 5, C.steelL); g.circle(sx, sy, 3, C.steel);
    const n = 9;
    for (let i = 0; i <= n; i++) {
      const k = i / n, x = sx + (ex - sx) * k, y = sy + (ey - sy) * k;
      g.ellipse(x, y, 4.5, 2, i % 2 ? C.brown : C.ochre); g.line(x - 3, y - 1, x + 2, y - 1, C.sand);
    }
    g.rect(ex - 5, ey + 1, 11, 6, C.steelL); g.rect(ex - 5, ey + 5, 11, 2, C.steel);
    g.rect(ex - 5, ey + 7, 3, 6, C.steel); g.rect(ex + 3, ey + 7, 3, 6, C.steel);
    rivet(g, ex - 1, ey + 2);
  }
  // Kühlrippen-Pakete
  for (const fx of [15, 58]) { g.rect(fx, t + 4, 7, 30, C.steelD); for (let x = fx; x < fx + 7; x += 2) g.rect(x, t + 4, 1, 30, C.steel); }
  // Kessel
  g.rect(22, t, 36, 37, C.steel); g.rect(20, t - 2, 40, 4, C.steelL);
  g.rect(22, t + 2, 36, 1, C.steelD);
  for (let x = 24; x < 58; x += 6) { rivet(g, x, t + 4); rivet(g, x, t + 34); }
  // Gesichtsplatte
  g.rect(29, t + 6, 22, 16, C.steelD); g.rect(29, t + 6, 22, 1, C.slate);
  g.line(31, t + 9, 38, t + 11, C.ink); g.line(49, t + 9, 42, t + 11, C.ink);
  g.rect(33, t + 12, 6, 3, C.ink); g.rect(42, t + 12, 6, 3, C.ink);
  g.rect(34, t + 17, 13, 3, C.ink);
  // Spulenfenster am Bauch
  g.rect(26, t + 24, 28, 9, C.ink);
  // Warnstreifen
  for (let x = 22; x < 58; x++) for (let y = t + 33; y < t + 37; y++) g.px(x, y, (x + y) % 6 < 3 ? C.yellow : C.ink);
  g.shade();
  // Glut
  const glow = f % 2 ? C.yellow : C.orange;
  g.rect(34, t + 13, 4, 1, glow); g.rect(43, t + 13, 4, 1, glow); g.px(35, t + 13, C.cream); g.px(44, t + 13, C.cream);
  for (let x = 35; x < 46; x += 2) g.px(x, t + 18, f % 2 ? C.orange : C.red);
  for (let x = 27; x < 53; x++) for (let y = t + 25; y < t + 32; y++) {
    const w = (x + Math.floor(y / 2)) % 3;
    g.px(x, y, w === 0 ? C.brown : y === t + 28 ? (f % 2 ? C.yellow : C.orange) : w === 1 ? C.ochre : C.sand);
  }
  for (let x = 28; x < 53; x += 4) g.px(x, t + 28, C.cream);
  // Glutrisse
  g.line(24, t + 8, 26, t + 14, C.orange); g.line(26, t + 14, 25, t + 18, C.red);
  g.line(56, t + 20, 54, t + 26, C.orange);
  for (const s of [-1, 1]) { const ex = 40 + s * 33, ey = t + 30; g.rect(ex - 4, ey + 12, 1, 1, C.yellow); g.rect(ex + 4, ey + 12, 1, 1, C.yellow); g.px(ex, ey + 3, f % 2 ? C.orange : C.yellow); }
  g.outline();
  // Lichtbogen zwischen den Hörnern
  if (f !== 3) {
    bolt(g, 11, 6 + o, 69, 6 + o, 40 + f, C.yellow, C.white, 3, 10);
  }
  for (const [x, y] of [[10, 7], [70, 7]]) { const r = artRng(f * 3 + x); for (let i = 0; i < 3; i++) soft(g, x + Math.round((r() - 0.5) * 8), y + o + Math.round((r() - 0.5) * 6), i ? C.yellow : C.cream); }
  for (let i = 0; i < 6; i++) { const x = 20 + Math.floor(hash(i, 2) * 40), y = t - 4 - ((Math.floor(hash(i, 5) * 8) + f * 2) % 8); soft(g, x, y, i % 2 ? C.orange : C.yellow); }
}

/** Elektroden-Kugel mit Kragen, Stäben und Isolierscheiben; u = Richtung zum Zwilling */
function orb(g: G, cx: number, cy: number, r: number, ramp: number[], ux: number, uy: number): void {
  const [d, m, l, h] = ramp, px = -uy, py = ux;
  // Stäbe nach hinten und zur Seite
  const rod = (ax: number, ay: number, len: number) => {
    thick(g, cx + ax * r, cy + ay * r, cx + ax * (r + len), cy + ay * (r + len), 0.6, C.steelD);
    g.ellipse(cx + ax * (r + len * 0.5), cy + ay * (r + len * 0.5), 1.8, 1.8, C.white);
    g.circle(cx + ax * (r + len), cy + ay * (r + len), 1.2, C.steelL);
  };
  rod(-ux, -uy, 3); rod(px, py, 3); rod(-px, -py, 3);
  g.circle(cx, cy, r, d); g.circle(cx - 1, cy - 1, r - 1.5, m); g.circle(cx - 3, cy - 3, r * 0.45, l); g.px(cx - 4, cy - 5, h); g.px(cx - 5, cy - 4, h);
  // Kragen
  for (let x = cx - r - 1; x <= cx + r + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) g.px(x, y, y === cy - 1 ? C.steelL : C.steel);
  for (let x = cx - r; x <= cx + r; x += 3) g.px(x, cy, C.ink);
}

/** Lichtbogen-Zwilling: blaue und gelbe Elektroden-Kugel mit Lichtbogen */
function arc(g: G, f: number): void {
  const bA = [0, -1, -2, -1][f], bB = [-2, -1, 0, -1][f];
  const A = { x: 15, y: 16 + bA }, B = { x: 49, y: 47 + bB }, r = 12;
  const dx = B.x - A.x, dy = B.y - A.y, l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l;
  // Elektrodenstäbe zueinander
  const ta = { x: A.x + ux * (r + 2), y: A.y + uy * (r + 2) }, tb = { x: B.x - ux * (r + 2), y: B.y - uy * (r + 2) };
  thick(g, A.x, A.y, ta.x, ta.y, 1.2, C.steel); g.circle(ta.x, ta.y, 2.2, C.steelL);
  thick(g, B.x, B.y, tb.x, tb.y, 1.2, C.steel); g.circle(tb.x, tb.y, 2.2, C.steelL);
  orb(g, A.x, A.y, r, [C.navy, C.blue, C.sky, C.ice], ux, uy);
  orb(g, B.x, B.y, r, [C.orange, C.yellow, C.cream, C.white], -ux, -uy);
  // Augen mit grimmigen Brauen, schauen zum Zwilling
  g.rect(A.x + 1, A.y + 3, 7, 4, C.ink); g.line(A.x, A.y + 2, A.x + 8, A.y + 4, C.ink);
  g.rect(B.x - 8, B.y - 7, 7, 4, C.ink); g.line(B.x - 9, B.y - 6, B.x - 1, B.y - 8, C.ink);
  g.shade();
  const blink = f === 3;
  if (!blink) { g.rect(A.x + 4, A.y + 4, 3, 2, C.ice); g.px(A.x + 5, A.y + 4, C.white); }
  else g.line(A.x + 2, A.y + 5, A.x + 7, A.y + 5, C.sky);
  g.rect(B.x - 6, B.y - 6, 3, 2, C.cream); g.px(B.x - 5, B.y - 6, C.white);
  // kleine Kristalle
  shard(g, A.x - 6, A.y - 7, -2.4, 4, 1.6, C.ice);
  shard(g, B.x + 6, B.y + 7, 0.7, 4, 1.6, C.yellow);
  g.outline();
  // Lichtbogen: dicker Schein, heller Kern, Abzweige
  const x0 = ta.x + ux * 2, y0 = ta.y + uy * 2, x1 = tb.x - ux * 2, y1 = tb.y - uy * 2;
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const d = Math.hypot(x, y); if (d < 5.5 + (f % 2) && (x + y + f) % 2 === 0) soft(g, mx + x, my + y, d < 3 ? C.cream : x - y < 0 ? C.sky : C.yellow); }
  bolt(g, x0, y0, x1, y1, 3 + f * 5, C.blue, C.yellow, 4, 5);
  const q = bolt(g, x0, y0, x1, y1, 11 + f * 7, C.sky, C.white, 3, 6);
  q.forEach(([x, y], i) => { const c = i < 4 ? C.sky : C.yellow; soft(g, x + 1, y + 1, c); soft(g, x - 1, y, c); soft(g, x, y - 1, i < 4 ? C.ice : C.cream); });
  const r2 = artRng(f * 31 + 5);
  for (let i = 0; i < 3; i++) {
    const [sx, sy] = q[1 + i * 2], ang = Math.atan2(uy, ux) + (i % 2 ? 1 : -1) * (1 + r2() * 0.5);
    bolt(g, sx, sy, sx + Math.cos(ang) * (5 + r2() * 4), sy + Math.sin(ang) * (5 + r2() * 4), f * 13 + i, i < 2 ? C.ice : C.yellow, C.cream, 2, 3);
  }
  for (let i = 0; i < 8; i++) { const t = r2(), x = A.x + dx * t + (r2() - 0.5) * 26, y = A.y + dy * t + (r2() - 0.5) * 26; soft(g, x, y, t < 0.5 ? C.ice : C.yellow); }
  if (f % 2 === 0) { spark(g, ta.x, ta.y - 4, C.ice, 1); spark(g, tb.x, tb.y + 4, C.yellow, 1); }
}

/** Netzteil-Moloch: Ofen-Netzteil, Grill-Mund, Lüfter-Augen, Kabel-Tentakel */
function moloch(g: G, f: number): void {
  const o = [0, 0, -1, -1][f], top = 22 + o;
  const sw = [0, 1, 2, 1][f];
  // Tentakel hinter dem Körper
  const tent: [number[], number][] = [
    [[16, 48 + o, 2, 44, 2 - sw, 24, 10 - sw, 16], C.navy],
    [[18, 70 + o, 4, 72, 0, 84 + sw, 8, 92], C.plum],
    [[80, 48 + o, 94, 46, 94 + sw, 26, 86 + sw, 18], C.forest],
    [[78, 70 + o, 92, 72, 96, 84 - sw, 88, 92], C.steelD],
  ];
  tent.forEach(([p, c]) => cable(g, p, 3, c, 7, 1.8));
  const ends = tent.map(([p]) => [p[6], p[7]]);
  ends.forEach(([x, y]) => { g.rect(x - 3, y - 3, 7, 6, C.steelL); g.rect(x - 2, y - 5, 1, 2, C.sand); g.rect(x + 2, y - 5, 1, 2, C.sand); });
  // Füße
  g.rect(18, 82, 18, 11, C.steelD); g.rect(60, 82, 18, 11, C.steelD);
  g.rect(16, 89, 22, 4, C.steel); g.rect(58, 89, 22, 4, C.steel);
  // Kamine
  for (const kx of [24, 64]) { g.rect(kx, top - 14, 8, 15, C.steelD); g.rect(kx - 1, top - 15, 10, 3, C.steel); }
  // Gehäuse
  g.poly([18, top + 2, 78, top + 2, 84, 86, 12, 86], C.steel);
  g.rect(15, top - 2, 66, 6, C.steelL); g.rect(15, top + 3, 66, 1, C.steelD);
  g.line(16, top + 30, 80, top + 30, C.ink); g.line(47, top + 4, 47, top + 29, C.ink);
  for (let x = 19; x < 80; x += 7) { rivet(g, x, top + 6); rivet(g, x - 1, 82); }
  // Lüfter-Fassungen und Brauen
  for (const ex of [33, 62]) g.circle(ex, top + 17, 11, C.steelD);
  g.poly([19, top + 2, 45, top + 9, 45, top + 12, 19, top + 6], C.steelD); g.line(19, top + 6, 45, top + 12, C.ink);
  g.poly([77, top + 2, 51, top + 9, 51, top + 12, 77, top + 6], C.steelD); g.line(77, top + 6, 51, top + 12, C.ink);
  // Grill-Mund
  g.poly([22, top + 37, 74, top + 37, 70, top + 58, 26, top + 58], C.ink);
  // Schalter und Warnschild
  g.rect(78, top + 40, 4, 7, C.ink); g.rect(79, top + 41, 2, 3, C.red);
  g.poly([16, top + 46, 21, top + 37, 26, top + 46], C.yellow);
  g.shade();
  g.line(21, top + 40, 20, top + 43, C.ink); g.line(20, top + 43, 22, top + 43, C.ink); g.line(22, top + 43, 21, top + 45, C.ink);
  // Lüfter-Augen
  for (const ex of [33, 62]) {
    fan(g, ex, top + 17, 9, f, C.steelL, C.steel, C.red);
    g.circle(ex, top + 17, 1.5, f % 2 ? C.yellow : C.orange); g.px(ex, top + 17, C.cream);
    for (const [ax, ay] of [[-8, -8], [7, -8], [-8, 7], [7, 7]]) g.px(ex + ax, top + 17 + ay, C.steelL);
  }
  // Glut im Mund mit Flammen
  for (let y = top + 38; y < top + 58; y++) for (let x = 22; x < 75; x++) {
    if (g.get(x, y) !== C.ink) continue;
    const d = (top + 58 - y) + Math.sin(x * 0.7 + f * 1.6) * 3 + Math.sin(x * 0.31 - f) * 2;
    g.px(x, y, d < 5 ? C.cream : d < 9 ? C.yellow : d < 13 ? C.orange : d < 17 ? C.red : C.crimson);
  }
  // Gitterstäbe und Zähne
  for (let y = top + 40; y < top + 58; y += 4) g.line(23, y, 73, y, C.steelD);
  for (let x = 26; x < 72; x += 6) { g.poly([x, top + 37, x + 4, top + 37, x + 2, top + 42], C.steelL); g.poly([x + 3, top + 58, x + 7, top + 58, x + 5, top + 54], C.steelL); }
  for (let x = 25; x < 72; x += 12) g.line(x, top + 38, x, top + 57, C.steelD);
  // Kristalle auf dem Deckel
  shard(g, 45, top - 3, -PI / 2 - 0.25, 8, 2.4, C.yellow); shard(g, 51, top - 3, -PI / 2 + 0.35, 6, 2, C.orange); shard(g, 18, top - 1, -PI / 2 - 0.6, 5, 1.8, C.yellow);
  // Kamin-Glut
  for (const kx of [24, 64]) { g.rect(kx + 1, top - 15, 6, 1, f % 2 ? C.yellow : C.orange); }
  // LEDs
  for (let i = 0; i < 5; i++) g.px(52 + i * 4, top + 32, i % 2 === f % 2 ? C.orange : C.wine);
  g.outline();
  // Funken an den Steckern, Glut aus den Kaminen
  ends.forEach(([x, y], i) => { if ((i + f) % 2 === 0) spark(g, x, y - 7, C.yellow); });
  for (let i = 0; i < 10; i++) {
    const kx = i % 2 ? 28 : 68, x = kx + Math.round((hash(i, 1) - 0.5) * 8) + (f % 2), y = top - 17 - ((Math.floor(hash(i, 2) * 14) + f * 3) % 14);
    soft(g, x, y, hash(i, 3) > 0.5 ? C.orange : C.yellow);
  }
}

// ---------- Neuronaler Kern ----------

/** Auge: Zustand 0 offen, 1 halb, 2 zu */
function eye(g: G, x: number, y: number, s: number, iris: number, st: number, lx: number, ly: number): void {
  const ry = Math.max(1, s * 0.62);
  g.ellipse(x, y, s + 1, ry + 1, C.ink);
  if (st === 2) { g.line(x - s, y, x + s, y, C.pink); g.line(x - s + 1, y + 1, x + s - 1, y + 1, C.violet); return; }
  g.ellipse(x, y, s, ry, C.white);
  g.line(x - s + 1, y + Math.ceil(ry), x + s - 1, y + Math.ceil(ry), C.grey);
  const ir = Math.max(1, s * 0.55);
  g.circle(x + lx, y + ly, ir, iris); g.circle(x + lx, y + ly, Math.max(0, ir * 0.45), C.ink);
  g.px(x + lx - ir * 0.5, y + ly - ir * 0.5, C.white);
  if (st === 1) for (let j = Math.floor(y - ry - 1); j <= y; j++) for (let i = Math.floor(x - s); i <= x + s; i++) if (g.get(i, j) > 1 && ((i - x) / (s + 0.5)) ** 2 + ((j - y) / (ry + 0.5)) ** 2 <= 1) g.px(i, j, j === Math.floor(y) ? C.pink : C.purple);
}

/** Halluzination: wabernde Wolke aus Augen und Pixel-Rauschen */
function hallu(g: G, f: number): void {
  const o = BOB[f], ph = (f * PI) / 2;
  const blobs: [number, number, number][] = [[40, 38, 18], [26, 30, 12], [55, 30, 12], [22, 48, 11], [58, 48, 11], [40, 22, 11], [40, 55, 12], [30, 60, 7], [51, 61, 7], [13, 38, 7], [67, 38, 7]];
  // Ranken unten
  for (let k = 0; k < 5; k++) {
    const x0 = 24 + k * 8, sway = Math.sin(ph + k) * 3;
    cable(g, [x0, 58 + o, x0 + sway, 66 + o, x0 - sway, 72, x0 + sway * 0.5, 77], 1.2, k % 2 ? C.purple : C.plum, 0, 0.5);
  }
  blobs.forEach(([x, y, r], i) => g.circle(x, y + o, r + 1 + Math.sin(ph + i * 1.7), C.plum));
  blobs.forEach(([x, y, r], i) => g.circle(x - 1, y + o - 1, r - 1 + Math.sin(ph + i * 1.7), C.purple));
  blobs.forEach(([x, y, r], i) => g.circle(x - r * 0.35, y + o - r * 0.4, r * 0.4 + Math.sin(ph + i * 1.3) * 0.5, C.violet));
  g.shade();
  // Rauschen
  const rnd = artRng(77 + f * 19);
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(rnd() * 80), y = Math.floor(rnd() * 80), c = [C.pink, C.violet, C.plum, C.neon, C.purple][Math.floor(rnd() * 5)];
    over(g, x, y, c);
  }
  // Augen
  const eyes: [number, number, number, number][] = [
    [40, 36, 7, C.pink], [26, 26, 4, C.neon], [55, 27, 5, C.lime], [22, 47, 4, C.yellow], [57, 48, 4, C.pink],
    [40, 21, 3, C.ice], [38, 55, 5, C.neon], [14, 37, 2, C.lime], [66, 37, 3, C.ice], [30, 40, 2, C.yellow], [50, 40, 2, C.neon], [48, 60, 2, C.pink],
  ];
  const blink = [[0, 0, 1, 0], [0, 2, 0, 0], [1, 0, 0, 2], [0, 0, 2, 1], [2, 1, 0, 0], [0, 1, 0, 0], [0, 0, 0, 1], [0, 2, 1, 0], [1, 0, 0, 0], [0, 0, 2, 0], [2, 0, 0, 1], [0, 1, 2, 0]];
  eyes.forEach(([x, y, s, c], i) => {
    const look = [[1, 0], [1, 1], [0, 0], [-1, 0], [1, -1]][(i + Math.floor(f / 2)) % 5];
    eye(g, x, y + o, s, c, blink[i][f], s > 3 ? look[0] * Math.ceil(s / 4) : look[0], s > 4 ? look[1] : 0);
  });
  g.outline();
  // Glitch-Zeilen: Streifen seitlich versetzt
  const rows = [[12 + f * 7, 2, 3], [44 - f * 5, 1, -3], [64 - f * 3, 2, 2]];
  rows.forEach(([y0, h, dx]) => {
    for (let y = y0; y < y0 + h; y++) {
      const line: number[] = []; for (let x = 0; x < 80; x++) line.push(g.get(x, y));
      for (let x = 0; x < 80; x++) { const c = line[x - dx] ?? 0; g.px(x, y, 0); if (c) g.px(x, y, c); }
    }
  });
  // lose Pixelblöcke
  for (let i = 0; i < 9; i++) {
    const a = rnd() * PI * 2, d = 30 + rnd() * 8, x = 40 + Math.cos(a) * d, y = 40 + o + Math.sin(a) * d, c = [C.pink, C.violet, C.neon][i % 3];
    soft(g, x, y, c); if (i % 2) { soft(g, x + 1, y, c); soft(g, x, y + 1, c); soft(g, x + 1, y + 1, lo(c)); }
  }
}

/** Gradientenwurm: Segmente mit Farbverlauf blau → violett → pink, Neuronen-Fühler */
function gradient(g: G, f: number): void {
  const ph = (f * PI) / 2;
  const stages = [[C.navy, C.blue, C.sky], [C.navy, C.blue, C.violet], [C.plum, C.purple, C.violet], [C.purple, C.violet, C.pink], [C.violet, C.pink, C.white]];
  const n = 9, segs: { x: number; y: number; r: number; s: number; fr: number }[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), x = 7 + t * 52, r = 4 + t * 6, st = t * 3.6;
    segs.push({ x, y: 38 + (3 + 8 * (1 - t)) * Math.sin(x / 10 - ph), r, s: Math.floor(st), fr: st - Math.floor(st) });
  }
  // Beinchen
  segs.forEach((p, i) => { const k = [0, 1, 2, 1][(f + i) % 4]; g.line(p.x - 1, p.y + p.r, p.x - 2 - k, p.y + p.r + 3, C.plum); g.line(p.x + 2, p.y + p.r, p.x + 1 + k, p.y + p.r + 3, C.plum); });
  // Fühler am Rücken (Dendriten)
  const nodes: { x: number; y: number; i: number }[] = [];
  segs.forEach((p, i) => {
    if (i % 2) return;
    const tx = p.x - 3, ty = p.y - p.r - 5 - (i % 4 ? 1 : 3);
    g.line(p.x, p.y - p.r + 1, tx, ty, C.purple); g.line(tx, ty, tx - 2, ty - 2, C.purple); g.line(tx, ty, tx + 2, ty - 3, C.purple);
    nodes.push({ x: tx - 2, y: ty - 2, i }, { x: tx + 2, y: ty - 3, i: i + 1 });
  });
  // Segmente von hinten nach vorn, Übergang gedithert
  segs.forEach((p) => {
    const [d, m, l] = stages[p.s], nx = stages[Math.min(4, p.s + 1)];
    g.circle(p.x, p.y, p.r + 1, C.ink); g.circle(p.x, p.y, p.r, d); g.circle(p.x - 0.7, p.y - 0.7, p.r - 1.3, m);
    g.circle(p.x - p.r * 0.35, p.y - p.r * 0.4, p.r * 0.28, l);
    for (let y = Math.floor(p.y - p.r); y <= p.y + p.r; y++) for (let x = Math.floor(p.x - p.r); x <= p.x + p.r; x++) {
      if ((x + y) % 2 || hash(x, y) > p.fr) continue;
      const c = g.get(x, y); if (c === d) g.px(x, y, nx[0]); else if (c === m) g.px(x, y, nx[1]);
    }
    g.line(p.x - p.r * 0.5, p.y + p.r * 0.6, p.x + p.r * 0.5, p.y + p.r * 0.6, d);
  });
  // Kopf
  const H = segs[n - 1], hx = H.x + 12, hy = H.y - 1, op = [1, 2, 3, 2][f];
  // Zangen aus Kristall
  g.poly([hx + 7, hy - 6, hx + 20, hy - 7 - op, hx + 24, hy - 2 - op, hx + 21, hy - 3 - op, hx + 14, hy - 1], C.ice);
  g.poly([hx + 7, hy + 6, hx + 20, hy + 7 + op, hx + 24, hy + 2 + op, hx + 21, hy + 3 + op, hx + 14, hy + 1], C.ice);
  g.line(hx + 12, hy - 4 - op, hx + 20, hy - 6 - op, C.white); g.line(hx + 12, hy + 4 + op, hx + 20, hy + 6 + op, C.sky);
  const head = [hx - 10, hy - 8, hx - 1, hy - 11, hx + 9, hy - 8, hx + 14, hy - 3, hx + 14, hy + 3, hx + 9, hy + 8, hx - 1, hy + 10, hx - 10, hy + 7];
  g.poly(head.map((v, i) => v + (i % 2 ? (v > hy ? 1 : -1) : v > hx ? 1 : -1)), C.ink);
  g.poly(head, C.purple);
  g.poly([hx - 9, hy - 7, hx - 1, hy - 10, hx + 8, hy - 7, hx + 12, hy - 3, hx - 9, hy - 1], C.violet);
  g.poly([hx - 7, hy - 7, hx - 1, hy - 9, hx + 5, hy - 7, hx - 6, hy - 4], C.pink);
  g.line(hx - 2, hy - 10, hx + 1, hy + 9, C.plum); g.line(hx + 6, hy - 8, hx + 8, hy + 7, C.plum);
  g.rect(hx + 10, hy - 3, 5, 7, C.wine); g.rect(hx + 11, hy - 1, 4, 3, C.crimson);
  // Kamm aus Kristallzacken
  [[-6, -7, -2.1, C.violet], [-1, -9, -1.75, C.pink], [5, -8, -1.3, C.neon]].forEach(([dx, dy, a, c]) => shard(g, hx + dx, hy + dy, a, 6, 2, c, 0.3));
  // Antennen mit Verzweigung
  const ant: [number, number, number, number][] = [[hx - 4, hy - 9, hx + 2, hy - 24], [hx + 4, hy - 8, hx + 16, hy - 19]];
  ant.forEach(([x0, y0, x1, y1], k) => {
    g.line(x0, y0, x1, y1, C.purple); const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    g.line(mx, my, mx - 4, my - 3, C.purple); g.line(x1, y1, x1 + 3, y1 - 1, C.purple); g.line(x1, y1, x1 - 1, y1 - 3, C.purple);
    nodes.push({ x: mx - 4, y: my - 3, i: 10 + k }, { x: x1 + 3, y: y1 - 1, i: 11 + k }, { x: x1 - 1, y: y1 - 3, i: 12 + k });
  });
  g.shade();
  // Neuronen-Knoten: Signal läuft nach vorn
  nodes.forEach((p) => { const on = (p.i - f + 40) % 4 === 0; g.circle(p.x, p.y, 1, on ? C.neon : C.purple); g.px(p.x, p.y, on ? C.white : C.violet); });
  segs.forEach((p, i) => { const on = (i - f + 40) % 4 === 0; g.px(p.x, p.y, on ? C.neon : lo(stages[p.s][1])); g.px(p.x + 1, p.y, on ? C.ice : stages[p.s][0]); });
  // drei Augen
  [[1, -5], [8, -5], [3, -1]].forEach(([dx, dy], k) => { g.rect(hx + dx, hy + dy, 4, 2, C.ink); g.rect(hx + dx + 1, hy + dy, 2, 1, (k + f) % 3 ? C.neon : C.white); });
  g.px(hx + 12, hy, f % 2 ? C.neon : C.yellow);
  shard(g, 5, segs[0].y, PI + 0.2, 5, 1.6, C.ice);
  g.outline();
  // Synapsen-Funken
  nodes.forEach((p) => { if ((p.i - f + 40) % 4 === 0) { soft(g, p.x - 2, p.y, C.neon); soft(g, p.x + 2, p.y, C.neon); soft(g, p.x, p.y - 2, C.ice); } });
}

/** OMNIKERN: Auge im Zentrum, rotierende Schaltkreis-Ringe, Kristallzacken, Lichtstrahlen */
function omni(g: G, f: number): void {
  const cx = 48, cy = 48, P = (a: number, r: number): [number, number] => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  // große Kristallformationen in den Ecken (fest)
  for (let k = 0; k < 4; k++) {
    const a = PI / 4 + (k * PI) / 2;
    const [x2, y2] = P(a + 0.3, 40); shard(g, x2, y2, a + 0.22, 11, 3.5, C.neon, 0.4);
    const [x3, y3] = P(a - 0.3, 40); shard(g, x3, y3, a - 0.22, 10, 3.5, C.violet, 0.4);
    const [x, y] = P(a, 41); shard(g, x, y, a, 18, 5.5, C.pink, 0.4);
  }
  for (let k = 0; k < 4; k++) { const a = (k * PI) / 2, [x, y] = P(a, 42); shard(g, x, y, a, 6, 3, C.ice, 0.4); }
  // Zacken am Außenring: 8, gegenläufig
  for (let k = 0; k < 8; k++) {
    const a = (k * PI) / 4 - (f * PI) / 16;
    const [x, y] = P(a, 42); shard(g, x, y, a, 6, 2.4, C.pink, 0.4);
  }
  // Außenring: Schaltkreis
  g.ring(cx, cy, 42, C.dusk, 7); g.ring(cx, cy, 42, C.slate, 1); g.ring(cx, cy, 36, C.night, 1);
  const rot1 = (f * PI) / 16;
  for (let k = 0; k < 8; k++) {
    const a = rot1 + (k * PI) / 4;
    // Halterung
    g.poly([...P(a - 0.07, 35), ...P(a + 0.07, 35), ...P(a + 0.06, 43.5), ...P(a - 0.06, 43.5)], C.slate);
    g.line(...P(a, 36), ...P(a, 42), (k + f) % 2 ? C.neon : C.pink);
    // Leiterbahnen
    const b = a + PI / 8;
    g.line(...P(b, 37), ...P(b, 40), C.plum); g.line(...P(b, 40), ...P(b + 0.08, 40), C.plum);
    g.line(...P(b - 0.12, 38), ...P(b - 0.2, 38), C.plum);
  }
  // Mittelring: Stahlplatten
  g.ring(cx, cy, 32, C.steelD, 6);
  const rot2 = -(f * PI) / 24;
  for (let k = 0; k < 12; k++) {
    const a = rot2 + (k * PI) / 6;
    g.line(...P(a, 26), ...P(a, 32), C.ink);
    g.line(...P(a + 0.12, 28), ...P(a + PI / 6 - 0.12, 28), C.slate); g.line(...P(a + 0.12, 30.5), ...P(a + PI / 12, 30.5), C.slate);
  }
  // innerer Energiering
  g.ring(cx, cy, 25, C.plum, 3);
  // Augapfel-Grund
  g.circle(cx, cy, 22, C.ink);
  g.shade();
  // Leuchtknoten auf dem Außenring
  for (let k = 0; k < 16; k++) {
    const a = rot1 + (k * PI) / 8 + PI / 16, [x, y] = P(a, 39);
    const on = (k + f) % 4 < 2;
    g.circle(x, y, 1, on ? (k % 2 ? C.neon : C.pink) : C.purple); if (on) g.px(x, y, C.white);
  }
  // Ringkante: oben links heller
  for (let t = 0; t < 2 * PI; t += 0.01) { const l = Math.cos(t + PI * 0.75); if (l > 0.3) { over(g, ...P(t, 42), C.mauve); over(g, ...P(t, 32), C.steel); } }
  // Kristalle auf dem Energiering, 6 gegenläufig
  for (let k = 0; k < 6; k++) {
    const a = (k * PI) / 3 + (f * PI) / 12, [x, y] = P(a, 24);
    g.circle(x, y, 1.6, C.neon); g.px(x - 0.5, y - 0.5, C.white);
  }
  g.ring(cx, cy, 24, C.violet, 1);
  for (let k = 0; k < 12; k++) { const [x, y] = P(rot2 + (k * PI) / 6 + PI / 12, 29); g.px(x, y, (k + f) % 3 === 0 ? C.white : k % 2 ? C.pink : C.violet); }
  // Iris
  const pr = [0, 1, 2, 1][f];
  core(g, cx, cy, 20, [C.plum, C.purple, C.violet, C.violet, C.pink, C.pink]);
  for (let k = 0; k < 16; k++) {
    const a = (k * PI) / 8 + 0.1, len = k % 2 ? 18 : 14;
    const [x0, y0] = P(a, 8 + pr), [x1, y1] = P(a, len);
    g.line(x0, y0, x1, y1, k % 2 ? C.purple : C.plum);
    if (k % 2 === 0) g.px(x1, y1, C.pink);
  }
  g.ring(cx, cy, 8 + pr, C.neon, 1); g.ring(cx, cy, 9 + pr, C.ice, 1);
  // Pupille: Kristall-Schlitz
  const pw = 3 + pr;
  g.poly([cx, cy - 11 - pr, cx + pw, cy, cx, cy + 11 + pr, cx - pw, cy], C.ink);
  g.poly([cx, cy - 6, cx + 1.5, cy, cx, cy + 6, cx - 1.5, cy], f % 2 ? C.neon : C.ice);
  g.px(cx, cy - 1, C.white); g.px(cx, cy, C.white);
  // Glanz
  g.rect(cx - 12, cy - 13, 3, 2, C.white); g.px(cx - 13, cy - 11, C.white); g.px(cx - 8, cy - 14, C.pink);
  g.outline();
  // Lichtstrahlen: dünn, pulsierend, verblassen nach außen
  const len = [58, 62, 66, 62][f];
  for (let k = 0; k < 16; k++) {
    const a = (k * PI) / 8 + PI / 16 + (f * PI) / 32, c = k % 2 ? C.pink : C.neon, L = len - (k % 4 === 1 ? 8 : 0);
    for (let r = 44; r < L; r += 0.5) {
      const [x, y] = P(a, r), fade = (r - 44) / (L - 44);
      if (fade < 0.5 || (Math.round(x) + Math.round(y)) % 2 === 0) soft(g, x, y, fade < 0.25 ? hi(c) : c);
    }
  }
  // dunkle Aura
  for (let t = 0; t < 2 * PI; t += 0.012) for (const r of [44, 45.5]) { const [x, y] = P(t, r); if ((Math.round(x) + Math.round(y)) % 2 === 0) soft(g, x, y, r < 45 ? C.purple : C.plum); }
  // Glitzer
  [[8, 48], [88, 48], [48, 6], [48, 90]].forEach(([x, y], i) => { if ((i + f) % 2 === 0) spark(g, x, y, i % 2 ? C.pink : C.neon, 2); });
}

export function artBosses(reg: Reg): void {
  frames(reg, 'rack', 64, 64, rack);
  frames(reg, 'hydra', 80, 64, hydra);
  frames(reg, 'root', 80, 80, root);
  frames(reg, 'compressor', 64, 64, compressor);
  frames(reg, 'leviathan', 96, 64, leviathan);
  frames(reg, 'zero', 80, 80, zero);
  frames(reg, 'transformer', 80, 80, transformer);
  frames(reg, 'arc', 64, 64, arc);
  frames(reg, 'moloch', 96, 96, moloch);
  frames(reg, 'hallu', 80, 80, hallu);
  frames(reg, 'gradient', 96, 64, gradient);
  frames(reg, 'omni', 96, 96, omni);
}
