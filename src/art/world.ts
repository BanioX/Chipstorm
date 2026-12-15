import { C } from './palette';
import { Pix, artRng, type Reg } from './pix';
import { Wrap, arc, pat } from './projectiles';

// ───────────── Werkzeuge für Böden ─────────────
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Schwelle der geordneten 4×4-Rasterung (0..1) */
const thr = (x: number, y: number) => (BAYER[(((y % 4) + 4) % 4) * 4 + (((x % 4) + 4) % 4)] + 0.5) / 16;

/** Weiches Rauschen, das sich über `size` Pixel nahtlos wiederholt */
function noise(seed: number, cells: number, size = 64): (x: number, y: number) => number {
  const rng = artRng(seed), v = Array.from({ length: cells * cells }, () => rng());
  const at = (i: number, j: number) => v[(((j % cells) + cells) % cells) * cells + (((i % cells) + cells) % cells)];
  const s = (t: number) => t * t * (3 - 2 * t);
  return (x, y) => {
    const fx = (x / size) * cells, fy = (y / size) * cells, i = Math.floor(fx), j = Math.floor(fy);
    const tx = s(fx - i), ty = s(fy - j);
    const a = at(i, j) + (at(i + 1, j) - at(i, j)) * tx, b = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * tx;
    return a + (b - a) * ty;
  };
}

/** Kachel auf umbrechender Fläche zeichnen und übernehmen */
function tile(g: Pix, draw: (t: Wrap) => void): void {
  const t = new Wrap(g.w, g.h);
  draw(t);
  g.data.set(t.data);
}

/** Dicke Linie (für Leiterbahnen und Kabel) */
function thick(g: Pix, pts: number[], c: number, w = 2): void {
  for (let i = 0; i + 2 < pts.length; i += 2)
    for (let k = 0; k < w; k++) g.line(pts[i] + (k && pts[i] === pts[i + 2] ? k : 0), pts[i + 1] + (k && pts[i] !== pts[i + 2] ? k : 0), pts[i + 2] + (k && pts[i] === pts[i + 2] ? k : 0), pts[i + 3] + (k && pts[i] !== pts[i + 2] ? k : 0), c);
}

/** Kristall: sechseckiges Prisma mit Spitze, linke Seite hell, rechte dunkel */
function crystal(g: Pix, x: number, base: number, w: number, h: number, lean: number, cols: readonly [number, number, number, number]): void {
  const [dark, mid, light, glint] = cols, hw = w / 2;
  g.poly([x - hw, base, x + hw, base, x + hw + lean, base - h + hw, x + lean, base - h, x - hw + lean, base - h + hw], mid);
  g.poly([x - hw, base, x, base, x + lean * 0.5, base - h + hw * 0.5, x + lean, base - h, x - hw + lean, base - h + hw], light);
  g.line(x + hw - 1, base - 1, x + hw - 1 + lean, base - h + hw, dark);
  g.line(x + lean * 0.5, base - h + 2, x - hw * 0.4 + lean * 0.4, base - h * 0.35, glint);
}

// ───────────── Serverhalle ─────────────
function hallBase(t: Wrap, seed: number): void {
  const n = noise(seed, 8), n2 = noise(seed + 7, 16);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const v = n(x, y) * 0.7 + n2(x, y) * 0.3 + (thr(x, y) - 0.5) * 0.3;
    t.px(x, y, v < 0.3 ? C.night : C.steelD);
  }
  for (let py = 0; py < 64; py += 32) for (let px = 0; px < 64; px += 32) {
    for (let i = 0; i < 32; i++) {
      t.px(px + i, py, C.ink); t.px(px, py + i, C.ink);
      if (i > 0) {
        if (i % 2) { t.px(px + i, py + 1, C.steel); t.px(px + 1, py + i, C.steel); }
        t.px(px + i, py + 31, C.night); t.px(px + 31, py + i, C.night);
      }
    }
    for (const [rx, ry] of [[3, 3], [28, 3], [3, 28], [28, 28]]) {
      t.px(px + rx, py + ry, C.steel); t.px(px + rx + 1, py + ry + 1, C.night); t.px(px + rx + 1, py + ry, C.night);
    }
  }
  // schwache blaue Lichtpunkte in den Fugen
  for (const [x, y] of [[16, 0], [0, 48], [48, 32]]) {
    t.px(x, y, C.blue); t.px(x - 1, y, C.navy); t.px(x + 1, y, C.navy);
    if (x === 0) { t.px(x, y - 1, C.navy); t.px(x, y + 1, C.navy); t.px(x - 1, y, C.ink); t.px(x + 1, y, C.steel); }
  }
}
function vent(t: Pix, x: number, y: number, w: number, h: number): void {
  t.rect(x, y, w, h, C.ink);
  for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) t.px(x + i, y + j, j % 2 ? C.night : C.ink);
  for (let i = 0; i < w; i++) { t.px(x + i, y + h, C.steel); }
  for (let j = 0; j <= h; j++) t.px(x + w, y + j, C.steel);
  for (let j = 1; j < h - 1; j += 2) t.px(x + 1, y + j, C.steelD);
}
function tread(t: Pix, px: number, py: number): void {
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const x = px + 6 + i * 6 + (j % 2) * 3, y = py + 6 + j * 6;
    if (x > px + 27) continue;
    t.px(x, y, C.steel); t.px(x + 1, y + 1, C.steel); t.px(x + 2, y + 1, C.night); t.px(x + 1, y + 2, C.night);
  }
}
function hatch(t: Pix, px: number, py: number): void {
  t.box(px + 7, py + 7, 18, 18, C.ink);
  for (let i = 8; i < 24; i++) { t.px(px + i, py + 8, C.steel); t.px(px + 8, py + i, C.steel); t.px(px + i, py + 24, C.steel); t.px(px + 24, py + i, C.steel); }
  t.rect(px + 13, py + 15, 6, 2, C.night); t.rect(px + 13, py + 15, 6, 1, C.steel);
  t.px(px + 21, py + 11, C.blue);
}

// ───────────── Kühlkreislauf ─────────────
function coolBase(t: Wrap, seed: number): void {
  const n = noise(seed, 8), n2 = noise(seed + 3, 16);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const v = n(x, y) * 0.65 + n2(x, y) * 0.35 + (thr(x, y) - 0.5) * 0.3;
    t.px(x, y, v < 0.32 ? C.night : v > 0.72 && thr(x + 1, y) < 0.25 ? C.blue : C.navy);
  }
  // Fugen: versetzte Platten
  for (let y = 4; y < 30; y++) { t.px(0, y, C.ink); t.px(1, y, C.blue); t.px(-1, y, C.night); }
  for (let y = 36; y < 62; y++) { t.px(32, y, C.ink); t.px(33, y, C.blue); t.px(31, y, C.night); }
  // Kühlrohre in den Querfugen, mit Reif darunter
  const fr = noise(seed + 11, 16);
  for (const py of [0, 32]) {
    for (let x = 0; x < 64; x++) {
      t.px(x, py - 2, C.ink); t.px(x, py - 1, C.blue); t.px(x, py, C.blue); t.px(x, py + 1, C.navy); t.px(x, py + 2, C.night); t.px(x, py + 3, C.ink);
      if ((x + py) % 8 < 3) t.px(x, py - 1, C.sky);
      if ((x + py) % 16 === 1) t.px(x, py - 1, C.ice);
      for (let d = 0; d < 5; d++) {
        const y = py + 4 + d, f = fr(x, y) - d * 0.12;
        if (f > 0.5 && thr(x, y) < f - 0.35) t.px(x, y, d < 1 ? C.ice : d < 2 ? C.sky : C.blue);
        const y2 = py - 3 - d, f2 = fr(x + 20, y2) - d * 0.16;
        if (f2 > 0.5 && thr(x, y2) < f2 - 0.3) t.px(x, y2, d < 1 ? C.sky : C.blue);
      }
    }
    // Rohrschellen
    for (const bx of [12, 44]) {
      const x = bx + (py ? 16 : 0);
      t.rect(x, py - 2, 3, 6, C.steel); t.rect(x, py - 2, 1, 6, C.steelL); t.rect(x + 2, py - 2, 1, 6, C.steelD);
    }
  }
  // Kondensat
  const rng = artRng(seed + 5);
  for (let i = 0; i < 10; i++) {
    const x = Math.floor(rng() * 64), y = 8 + Math.floor(rng() * 18) + (i % 2) * 32;
    t.px(x, y, C.sky); t.px(x, y + 1, C.blue); t.px(x - 1, y, C.ice);
  }
}

// ───────────── Hochspannungskern ─────────────
function voltBase(t: Wrap, seed: number): void {
  const n = noise(seed, 8), n2 = noise(seed + 9, 16);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const v = n(x, y) * 0.6 + n2(x, y) * 0.4 + (thr(x, y) - 0.5) * 0.3;
    t.px(x, y, v < 0.22 ? C.ink : v < 0.42 ? C.night : C.wine);
  }
  const traces = [
    [0, 12, 18, 12, 24, 6, 44, 6, 50, 12, 64, 12],
    [10, 0, 10, 22, 16, 28, 16, 40, 10, 46, 10, 64],
    [0, 54, 26, 54, 32, 48, 52, 48, 58, 54, 64, 54],
    [42, 0, 42, 24, 36, 30, 36, 38, 42, 44, 42, 64],
  ];
  for (const p of traces) { thick(t, p, C.brown, 2); }
  // glimmende Abschnitte
  thick(t, [24, 6, 44, 6], C.ochre, 1);
  for (const x of [30, 31, 38]) t.px(x, 6, C.orange);
  thick(t, [16, 30, 16, 38], C.ochre, 1);
  t.px(16, 33, C.orange);
  thick(t, [32, 48, 52, 48], C.ochre, 1);
  t.px(45, 48, C.orange); t.px(46, 48, C.yellow);
  // Lötpunkte
  const pad = (x: number, y: number, hot = false) => {
    t.rect(x - 1, y - 1, 3, 3, C.ochre); t.px(x, y, hot ? C.orange : C.ink); t.px(x + 1, y + 1, C.brown);
  };
  pad(18, 12); pad(50, 12, true); pad(10, 46); pad(26, 54); pad(36, 30, true); pad(42, 44);
  // kurze Stichbahnen
  thick(t, [22, 18, 30, 18, 34, 22], C.brown, 1); pad(34, 22);
  thick(t, [54, 24, 54, 34, 50, 38], C.brown, 1); pad(50, 38, true);
}

// ───────────── Neuronaler Kern ─────────────
function neuralBase(t: Wrap, seed: number): void {
  const n = noise(seed, 6), n2 = noise(seed + 4, 12), n3 = noise(seed + 8, 8);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const v = n(x, y) * 0.6 + n2(x, y) * 0.4;
    const r = 1 - Math.abs(2 * v - 1);
    const d = n3(x, y) + (thr(x, y) - 0.5) * 0.3;
    let c: number = d < 0.32 ? C.night : C.plum;
    if (r > 0.93) c = C.purple;
    if (r > 0.985 && thr(x, y) < 0.5) c = C.violet;
    t.px(x, y, c);
  }
  const rng = artRng(seed + 1);
  let k = 0;
  for (let i = 0; i < 4000 && k < 7; i++) {
    const x = Math.floor(rng() * 64), y = Math.floor(rng() * 64);
    if (t.get(x, y) === C.violet) { t.px(x, y, C.pink); t.px(x + 1, y, C.violet); t.px(x - 1, y, C.violet); k++; }
  }
}
function neuron(t: Pix, x: number, y: number, big: boolean): void {
  if (big) {
    t.circle(x, y, 4, C.purple);
    t.ring(x, y, 4, C.violet, 1);
    t.circle(x, y, 2, C.violet);
    t.rect(x - 1, y - 1, 2, 2, C.pink); t.px(x - 1, y - 1, C.white);
  } else {
    t.circle(x, y, 1.6, C.purple);
    t.px(x, y, C.pink); t.px(x - 1, y, C.violet);
  }
}

export function artWorld(reg: Reg): void {
  // Batterie für die Lebensbalken der Gegner: dunkles Fach (innen 11×3 frei), heller Rahmen, rechts der Pluspol
  reg('hp_batt', 15, 5, (g) => { g.rect(1, 1, 11, 3, C.ink); g.box(0, 0, 13, 5, C.steelL); g.rect(13, 1, 2, 3, C.steelL); });
  // Punkt für Datenpulse auf dem Boden (wird eingefärbt)
  reg('fx_dot', 2, 2, (g) => { g.rect(0, 0, 2, 2, C.white); });
  // Lüfterrad über den Gittern im Kühlkreislauf (dreht sich in der Darstellung)
  reg('fan_rotor', 48, 48, (g) => {
    for (let k = 0; k < 5; k++) {
      const a0 = (k / 5) * Math.PI * 2;
      for (let s = 0; s < 14; s++) {
        const rr = 5 + s * 1.35, a = a0 + s * 0.06;
        const w = 0.32 - s * 0.012;
        for (let q = -w; q <= w; q += 0.04) g.px(24 + Math.cos(a + q) * rr, 24 + Math.sin(a + q) * rr, q < -w * 0.4 ? C.steelL : C.steel);
      }
    }
    g.circle(24, 24, 5, C.steelD); g.ring(24, 24, 5, C.steel, 1); g.px(23, 23, C.steelL);
  });
  // ───────────── Bodenkacheln ─────────────
  reg('tile_hall', 64, 64, (g) => tile(g, (t) => {
    hallBase(t, 101);
    // Platte oben links: Kratzer
    t.line(6, 20, 14, 12, C.night); t.line(7, 20, 15, 12, C.steel); t.line(18, 24, 24, 22, C.night);
    // oben rechts: Lüftungsgitter
    vent(t, 38, 8, 18, 15);
    t.px(54, 5, C.blue);
    // unten links: Riffelblech
    tread(t, 0, 32);
    // unten rechts: kleine Klappe mit Status-LED
    t.box(39, 39, 10, 8, C.ink); t.rect(40, 47, 10, 1, C.steel); t.rect(49, 40, 1, 7, C.steel);
    t.px(46, 41, C.blue); t.px(47, 41, C.navy);
  }));
  reg('tile_hall_b', 64, 64, (g) => tile(g, (t) => {
    hallBase(t, 101);
    // oben links: offener Kabelkanal
    t.rect(4, 9, 24, 14, C.ink);
    t.rect(5, 10, 22, 12, C.night);
    const cab = [[C.navy, C.blue, 12], [C.wine, C.crimson, 15], [C.forest, C.green, 18]] as const;
    for (const [d, l, y0] of cab) for (let x = 5; x < 27; x++) {
      const y = y0 + Math.round(Math.sin(x * 0.5 + y0) * 0.8);
      t.px(x, y, l); t.px(x, y + 1, d);
    }
    for (let x = 6; x < 27; x += 4) t.rect(x, 9, 2, 14, C.steelD);
    for (let x = 6; x < 27; x += 4) t.px(x, 9, C.steel);
    t.rect(4, 23, 24, 1, C.steel); t.rect(28, 9, 1, 15, C.steel);
    // oben rechts: schlicht mit Kratzern
    t.line(40, 10, 52, 14, C.night); t.line(44, 20, 47, 26, C.night);
    // unten links: Wartungsklappe
    hatch(t, 0, 32);
    // unten rechts: großes Gitter
    t.rect(38, 38, 20, 20, C.ink);
    for (let j = 0; j < 20; j++) for (let i = 0; i < 20; i++) if (i % 4 === 1 || j % 4 === 1) t.px(38 + i, 38 + j, C.steelD);
    for (let i = 0; i < 21; i++) { t.px(38 + i, 58, C.steel); t.px(58, 38 + i, C.steel); }
    t.px(44, 48, C.blue); t.px(52, 44, C.navy);
  }));

  reg('tile_cooling', 64, 64, (g) => tile(g, (t) => {
    coolBase(t, 202);
    // kleine Reiffläche in einer Plattenecke
    for (let y = 8; y < 16; y++) for (let x = 40; x < 52; x++) {
      const d = Math.hypot(x - 46, (y - 12) * 1.5);
      if (d < 5 && thr(x, y) < 0.5 - d * 0.08) t.px(x, y, d < 2 ? C.ice : C.sky);
    }
  }));
  reg('tile_cooling_b', 64, 64, (g) => tile(g, (t) => {
    coolBase(t, 202);
    // gefrorene Kondensat-Lache
    t.ellipse(20, 16, 11, 5, C.blue);
    t.ellipse(19, 15.5, 9, 3.6, C.sky);
    t.dither(8, 10, 24, 12, C.sky, C.blue);
    t.line(13, 14, 18, 14, C.ice); t.px(14, 14, C.white); t.line(24, 17, 26, 17, C.ice);
    t.line(16, 18, 20, 15, C.navy); t.line(20, 15, 24, 16, C.navy);
    // Bodenablauf mit Frost
    t.circle(48, 48, 6, C.ink);
    t.ring(48, 48, 6, C.steel, 1);
    for (let x = 43; x <= 53; x += 2) t.line(x, 43, x, 53, C.night);
    t.circle(48, 48, 6.8, 0); t.ring(48, 48, 6, C.steel, 1);
    for (let y = 43; y <= 53; y++) for (let x = 43; x <= 53; x++) if (Math.hypot(x - 48, y - 48) < 5.5 && x % 2 === 0) t.px(x, y, C.night);
    t.px(44, 44, C.steelL); t.px(45, 43, C.ice); t.px(53, 51, C.ice); t.px(42, 50, C.sky);
  }));

  reg('tile_voltage', 64, 64, (g) => tile(g, (t) => {
    voltBase(t, 303);
    t.px(26, 38, C.crimson); t.px(27, 38, C.wine); t.px(58, 22, C.crimson);
  }));
  reg('tile_voltage_b', 64, 64, (g) => tile(g, (t) => {
    voltBase(t, 303);
    // Chip zwischen den Bahnen
    t.rect(22, 30, 10, 10, C.ink);
    t.rect(23, 31, 8, 8, C.dusk);
    t.rect(23, 31, 8, 1, C.slate);
    for (let i = 0; i < 4; i++) { t.px(24 + i * 2, 29, C.steel); t.px(24 + i * 2, 40, C.steel); t.px(21, 32 + i * 2, C.steel); t.px(32, 32 + i * 2, C.steel); }
    t.px(29, 37, C.orange);
    // Brandfleck mit Glut
    for (let y = 52; y < 62; y++) for (let x = 46; x < 60; x++) {
      const d = Math.hypot(x - 53, (y - 57) * 1.3);
      if (d < 6 && thr(x, y) < 1 - d / 6) t.px(x, y, d < 2.5 ? C.ink : C.night);
    }
    t.px(53, 57, C.orange); t.px(54, 57, C.crimson); t.px(52, 58, C.red);
  }));

  reg('tile_neural', 64, 64, (g) => tile(g, (t) => {
    neuralBase(t, 404);
    neuron(t, 18, 40, false); neuron(t, 50, 14, false);
  }));
  reg('tile_neural_b', 64, 64, (g) => tile(g, (t) => {
    neuralBase(t, 404);
    // Synapse mit Fortsätzen
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + 0.3, L = 10 + (k % 3) * 2;
      const mx = 32 + Math.cos(a + 0.25) * L * 0.55, my = 32 + Math.sin(a + 0.25) * L * 0.55;
      t.line(32, 32, mx, my, C.purple);
      t.line(mx, my, 32 + Math.cos(a) * L, 32 + Math.sin(a) * L, C.purple);
      t.px(32 + Math.cos(a) * L, 32 + Math.sin(a) * L, C.violet);
    }
    neuron(t, 32, 32, true);
    neuron(t, 10, 52, false);
  }));

  // ───────────── Deko: Serverhalle ─────────────
  reg('decor_hall_0', 20, 24, (g) => {
    g.rect(3, 4, 14, 19, C.steel);
    g.rect(4, 6, 12, 16, C.steelD);
    for (const y of [7, 10, 13, 16, 19]) { g.rect(5, y, 10, 2, C.dusk); g.px(13, y, y % 2 ? C.sky : C.neon); g.px(6, y, C.slate); }
    // abgebrochene Oberkante
    for (let x = 0; x < 20; x++) { const top = 4 + [0, 0, 0, 0, 1, 0, 1, 2, 1, 3, 5, 4, 6, 3, 2, 3, 2, 0, 0, 0][x]; for (let y = 0; y < top; y++) g.px(x, y, 0); }
    g.rect(2, 22, 16, 2, C.steelD);
    g.shade();
    // heraushängendes Kabel
    g.line(7, 10, 4, 15, C.crimson); g.line(4, 15, 2, 21, C.crimson); g.px(2, 22, C.orange);
    crystal(g, 11, 9, 3, 6, 1, [C.blue, C.neon, C.ice, C.white]);
    g.outline();
  });
  reg('decor_hall_1', 24, 14, (g) => {
    const cab = [[C.navy, C.blue, 0], [C.wine, C.crimson, 1.7], [C.forest, C.green, 3.4], [C.brown, C.ochre, 5.1]] as const;
    for (const [d, l, ph] of cab) {
      for (let x = 1; x < 22; x++) {
        const y = 7 + Math.sin(x * 0.45 + ph) * 3 + Math.sin(x * 0.2 + ph * 2) * 1.5;
        g.px(x, y, l); g.px(x, y + 1, d);
      }
    }
    g.rect(20, 3, 3, 4, C.steelL); g.px(23, 4, C.steel); g.px(23, 5, C.steel);
    g.outline();
    g.px(23, 4, C.yellow);
  });
  reg('decor_hall_2', 16, 18, (g) => {
    g.ellipse(8, 15, 7, 2.5, C.steelD);
    g.rect(3, 14, 3, 2, C.steel); g.rect(10, 15, 4, 2, C.slate);
    crystal(g, 8, 15, 5, 14, 0, [C.blue, C.neon, C.ice, C.white]);
    crystal(g, 4, 16, 3, 8, -2, [C.blue, C.neon, C.ice, C.white]);
    crystal(g, 12, 16, 4, 10, 2, [C.blue, C.neon, C.ice, C.white]);
    g.outline();
  });
  reg('decor_hall_3', 20, 18, (g) => {
    g.rect(1, 1, 18, 12, C.slate);
    g.rect(3, 3, 14, 8, C.navy);
    g.rect(8, 13, 4, 2, C.steel);
    g.rect(5, 15, 10, 2, C.steel);
    g.shade();
    // Bildstörung und Sprung
    g.rect(3, 4, 9, 1, C.pink); g.rect(7, 6, 10, 1, C.neon); g.rect(3, 8, 5, 1, C.violet); g.rect(10, 9, 6, 1, C.sky);
    g.line(12, 3, 9, 7, C.white); g.line(9, 7, 11, 10, C.white); g.px(10, 5, C.ink); g.px(8, 8, C.ink);
    g.px(16, 12, C.lime);
    g.outline();
  });
  reg('decor_hall_4', 14, 22, (g) => {
    for (const [x, y, rx, ry] of [[4, 8, 2.5, 4.5], [9.5, 7, 2.5, 4.5], [7, 4, 2, 4], [3, 13, 3, 2], [10.5, 12.5, 2.5, 2]] as const) g.ellipse(x, y, rx, ry, C.green);
    g.line(7, 4, 7, 15, C.forest); g.line(4, 8, 6, 15, C.forest); g.line(10, 7, 8, 15, C.forest);
    g.px(3, 6, C.mint); g.px(9, 5, C.mint); g.px(6, 2, C.mint);
    g.poly([2, 15, 12, 15, 11, 21, 3, 21], C.ochre);
    g.rect(2, 15, 10, 1, C.sand);
    g.shade();
    // Glitch: verschobene Blattstücke
    g.rect(9, 3, 3, 2, C.pink); g.rect(1, 10, 2, 1, C.neon); g.rect(11, 9, 2, 1, C.neon); g.px(5, 1, C.pink);
    g.outline();
  });
  reg('decor_hall_5', 18, 12, (g) => {
    g.poly([1, 10, 6, 4, 11, 7, 9, 11], C.steel);
    g.poly([8, 10, 12, 3, 17, 6, 16, 11], C.steelD);
    g.poly([4, 11, 6, 8, 12, 9, 12, 11], C.slate);
    g.line(13, 4, 16, 6, C.steelL);
    g.shade();
    g.px(7, 6, C.neon); g.px(14, 8, C.blue);
    g.outline();
  });

  // ───────────── Deko: Kühlkreislauf ─────────────
  reg('decor_cooling_0', 28, 16, (g) => {
    g.rect(1, 6, 26, 7, C.steel);
    g.rect(1, 7, 26, 1, C.steelL);
    g.rect(1, 11, 26, 1, C.steelD);
    for (const x of [4, 21]) { g.rect(x, 5, 3, 9, C.steelL); g.rect(x + 2, 5, 1, 9, C.steel); }
    g.rect(13, 3, 2, 3, C.steelD);
    g.dither(2, 6, 25, 2, C.steelL, C.ice);
    g.outline();
    g.ring(13.5, 2.5, 2.5, C.sky, 1); g.px(13, 2, C.ice); g.px(14, 2, C.steelD);
    g.px(1, 13, C.ice); g.px(9, 13, C.ice); g.px(10, 14, C.sky); g.px(18, 13, C.ice);
    g.ellipse(0.5, 9.5, 0.5, 2.5, C.night); g.ellipse(27, 9.5, 0.5, 2.5, C.navy);
  });
  reg('decor_cooling_1', 16, 20, (g) => {
    g.rect(0, 1, 16, 3, C.steel); g.rect(0, 1, 16, 1, C.steelL); g.rect(0, 3, 16, 1, C.steelD);
    for (const [x, w, h] of [[2, 3, 10], [6, 4, 15], [11, 3, 12], [14, 2, 6]] as const) {
      g.poly([x - w / 2, 4, x + w / 2, 4, x, 4 + h], C.sky);
      g.line(x - 1, 4, x - 1, 3 + h * 0.6, C.ice);
      g.px(x - 1, 4, C.white);
    }
    g.dither(0, 1, 16, 1, C.steelL, C.ice);
    g.outline();
    g.px(6, 19, C.ice);
  });
  reg('decor_cooling_2', 16, 18, (g) => {
    g.ellipse(8, 15.5, 7, 2, C.navy);
    crystal(g, 7, 16, 5, 14, 1, [C.blue, C.sky, C.ice, C.white]);
    crystal(g, 3.5, 16, 3, 7, -2, [C.blue, C.neon, C.ice, C.white]);
    crystal(g, 12, 16, 4, 9, 2, [C.navy, C.blue, C.sky, C.ice]);
    g.outline();
  });
  reg('decor_cooling_3', 16, 24, (g) => {
    g.rect(2, 4, 12, 18, C.steel);
    g.ellipse(7.5, 4, 6, 2, C.steelL);
    g.ellipse(7.5, 21, 6, 2, C.steel);
    g.rect(2, 9, 12, 3, C.blue);
    g.rect(4, 13, 3, 6, C.navy); g.rect(4, 15, 3, 4, C.neon);
    g.shade();
    g.circle(10.5, 16, 2, C.white); g.px(11, 15, C.red); g.px(10, 16, C.ink);
    g.rect(6, 0, 3, 3, C.steelD);
    g.dither(2, 18, 12, 5, C.steel, C.ice);
    g.outline();
    g.px(5, 4, C.white); g.px(9, 3, C.ice);
  });
  reg('decor_cooling_4', 20, 18, (g) => {
    g.rect(1, 1, 18, 16, C.steelD);
    g.circle(9.5, 8.5, 7, C.night);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.4;
      g.poly([9.5, 8.5, 9.5 + Math.cos(a) * 6.5, 8.5 + Math.sin(a) * 6.5, 9.5 + Math.cos(a + 0.7) * 6, 8.5 + Math.sin(a + 0.7) * 6], C.steel);
    }
    g.circle(9.5, 8.5, 1.6, C.steelL);
    g.px(9, 8, C.sky);
    for (const [x, y] of [[2, 2], [17, 2], [2, 15], [17, 15]]) g.px(x, y, C.steel);
    g.shade();
    g.poly([10, 1, 19, 1, 19, 7], 0);
    g.dither(1, 12, 18, 5, C.steelD, C.ice);
    g.rect(1, 16, 18, 1, C.sky);
    g.outline();
  });
  reg('decor_cooling_5', 18, 16, (g) => {
    g.rect(2, 3, 14, 12, C.sky);
    g.rect(4, 6, 10, 7, C.slate);
    for (const y of [7, 9, 11]) { g.rect(5, y, 8, 1, C.dusk); g.px(11, y, C.blue); }
    g.dither(4, 6, 10, 7, C.slate, C.blue);
    g.poly([2, 3, 6, 0, 10, 2, 16, 1, 16, 3], C.ice);
    g.rect(2, 3, 14, 1, C.ice);
    g.line(3, 4, 3, 13, C.ice);
    g.line(13, 4, 9, 9, C.white);
    g.px(4, 4, C.white); g.px(14, 2, C.white);
    g.outline();
  });

  // ───────────── Deko: Hochspannungskern ─────────────
  reg('decor_voltage_0', 14, 24, (g) => {
    g.rect(6, 2, 2, 20, C.steel);
    for (let i = 0; i < 5; i++) {
      const y = 5 + i * 3;
      g.ellipse(6.5, y, 5, 1.4, C.sand);
      g.ellipse(6.5, y - 0.6, 4, 0.8, C.cream);
    }
    g.rect(5, 0, 4, 3, C.ochre);
    g.rect(2, 20, 10, 3, C.steelD); g.rect(2, 20, 10, 1, C.steel);
    g.outline();
    g.px(7, 0, C.orange); g.px(10, 1, C.yellow); g.px(11, 0, C.cream);
  });
  reg('decor_voltage_1', 18, 18, (g) => {
    g.rect(2, 4, 14, 13, C.steelD);
    g.rect(4, 6, 10, 7, C.slate);
    for (let x = 2; x < 16; x++) { g.px(x, 15, (x >> 1) % 2 ? C.yellow : C.ink); g.px(x, 16, ((x + 1) >> 1) % 2 ? C.yellow : C.ink); }
    pat(g, ['..yy', '.yy.', 'yyyy', '.yy.', 'yy..'], 7, 7);
    g.shade();
    g.outline();
    // Funken über dem Kasten
    g.line(4, 3, 6, 1, C.white); g.line(6, 1, 7, 3, C.yellow); g.line(11, 3, 13, 0, C.yellow); g.px(13, 1, C.white); g.px(9, 1, C.cream);
  });
  reg('decor_voltage_2', 16, 18, (g) => {
    g.ellipse(8, 15.5, 7, 2, C.brown);
    crystal(g, 8, 16, 5, 14, -1, [C.red, C.orange, C.yellow, C.cream]);
    crystal(g, 3.5, 16, 3, 8, -2, [C.crimson, C.red, C.orange, C.yellow]);
    crystal(g, 12.5, 16, 3, 10, 2, [C.red, C.orange, C.yellow, C.cream]);
    g.outline();
  });
  reg('decor_voltage_3', 20, 20, (g) => {
    g.rect(1, 16, 18, 3, C.steelD); g.rect(1, 16, 18, 1, C.steel);
    g.rect(4, 4, 12, 12, C.steel);
    for (let y = 5; y < 15; y++) g.rect(5, y, 10, 1, y % 2 ? C.ochre : C.orange);
    g.rect(3, 3, 14, 2, C.steel);
    g.rect(5, 0, 2, 3, C.sand); g.rect(13, 0, 2, 3, C.sand);
    g.shade();
    g.px(9, 9, C.yellow); g.px(10, 11, C.cream);
    g.outline();
  });
  reg('decor_voltage_4', 14, 24, (g) => {
    g.line(3, 22, 5, 5, C.steel); g.line(10, 22, 8, 5, C.steel);
    for (let y = 8; y < 22; y += 4) { g.line(4, y, 9, y + 4, C.steelD); g.line(9, y, 4, y + 4, C.steelD); }
    g.rect(2, 21, 10, 2, C.steelD);
    g.poly([4, 6, 6, 2, 7, 5, 9, 3, 9, 6], C.steel);
    g.outline();
    g.line(8, 3, 11, 6, C.brown); g.line(11, 6, 12, 10, C.brown); g.px(12, 11, C.orange); g.px(13, 12, C.yellow); g.px(11, 12, C.cream);
  });
  reg('decor_voltage_5', 16, 16, (g) => {
    for (const [x, w, h, body] of [[1, 5, 10, C.crimson], [6, 5, 13, C.brown], [11, 4, 7, C.wine]] as const) {
      g.rect(x, 15 - h, w, h, body);
      g.rect(x, 15 - h, w, 1, C.steelL);
      g.rect(x + 1, 15 - h + 3, 1, h - 4, C.cream);
    }
    g.shade();
    g.px(8, 2, C.steelD); g.px(3, 5, C.steelD);
    g.outline();
    g.px(13, 7, C.orange);
  });

  // ───────────── Deko: Neuronaler Kern ─────────────
  reg('decor_neural_0', 20, 20, (g) => {
    for (const [ex, ey, mx, my] of [[1, 3, 5, 6], [18, 2, 14, 6], [2, 17, 6, 13], [18, 18, 14, 14], [10, 0, 9, 4]] as const) {
      g.line(9.5, 9.5, mx, my, C.purple); g.line(mx, my, ex, ey, C.purple);
      g.line(mx + 1, my, ex + 1, ey, C.plum);
    }
    g.circle(9.5, 9.5, 4.5, C.purple);
    g.circle(9, 9, 3, C.violet);
    g.rect(9, 9, 2, 2, C.pink); g.px(9, 9, C.white);
    g.outline();
    for (const [x, y] of [[1, 3], [18, 2], [2, 17], [18, 18], [10, 0]]) g.px(x, y, C.pink);
  });
  reg('decor_neural_1', 14, 22, (g) => {
    const shard = [7, 1, 12, 8, 9, 17, 4, 15, 2, 6];
    const off = (dx: number) => shard.map((v, i) => (i % 2 ? v : v + dx));
    g.poly(off(-1), C.pink);
    g.poly(off(1), C.neon);
    g.poly(shard, C.violet);
    g.poly([7, 1, 7, 16, 4, 15, 2, 6], C.purple);
    g.line(7, 3, 9, 10, C.white); g.line(4, 7, 5, 12, C.pink);
    g.rect(2, 10, 9, 1, 0); g.rect(4, 10, 9, 1, C.violet); g.px(12, 10, C.neon);
    g.outline();
    g.ellipse(7, 20.5, 4, 1, C.plum);
  });
  reg('decor_neural_2', 16, 18, (g) => {
    g.ellipse(8, 15.5, 7, 2, C.plum);
    crystal(g, 8, 16, 5, 14, 1, [C.purple, C.violet, C.pink, C.white]);
    crystal(g, 3.5, 16, 3, 8, -2, [C.plum, C.purple, C.violet, C.pink]);
    crystal(g, 12.5, 16, 3, 9, 2, [C.purple, C.violet, C.pink, C.white]);
    g.outline();
  });
  reg('decor_neural_3', 12, 24, (g) => {
    for (let y = 6; y < 22; y++) { const x = 5.5 + Math.sin(y * 0.4) * 1.5; g.px(x, y, C.purple); g.px(x + 1, y, C.plum); }
    g.line(5, 21, 2, 23, C.plum); g.line(7, 21, 10, 23, C.plum); g.line(6, 21, 6, 23, C.purple);
    g.circle(5.5, 4, 3.5, C.violet);
    g.circle(5, 3.5, 2, C.pink);
    g.px(4, 3, C.white);
    g.px(9, 12, C.violet); g.px(2, 15, C.violet);
    g.outline();
  });
  reg('decor_neural_4', 24, 14, (g) => {
    for (const [ph, c] of [[0, C.purple], [2.1, C.plum], [4.2, C.violet]] as const) {
      for (let x = 1; x < 23; x++) {
        const y = 7 + Math.sin(x * 0.5 + ph) * 3.5;
        g.px(x, y, c); g.px(x, y + 1, c === C.violet ? C.purple : C.plum);
      }
    }
    g.outline();
    for (const [x, y] of [[4, 4], [12, 9], [19, 5]]) { g.px(x, y, C.pink); g.px(x + 1, y, C.white); }
  });
  reg('decor_neural_5', 16, 18, (g) => {
    g.ellipse(7.5, 10, 6, 7, C.purple);
    g.ellipse(6.5, 9, 4, 5, C.plum);
    g.rect(4, 7, 7, 6, C.plum);
    g.shade();
    g.line(2, 12, 5, 12, C.violet); g.line(5, 12, 5, 15, C.violet); g.line(10, 4, 10, 8, C.violet); g.line(10, 8, 13, 8, C.violet);
    g.ellipse(7.5, 10, 2, 2.5, C.pink); g.px(7, 9, C.white);
    g.poly([4, 3, 6, 1, 7, 4, 9, 2, 11, 4], 0);
    g.outline();
    g.px(7, 0, C.violet); g.px(10, 1, C.pink);
  });

  // ───────────── Fertigung: Sockel, Superchip, Grafikkarte ─────────────
  // Rack-Einschub: Schrank mit leerem Fach in der Mitte, Schienen links und rechts, Status-LED oben
  reg('socket_rack', 20, 28, (g) => {
    g.rect(1, 1, 18, 26, C.steel);
    g.rect(2, 2, 16, 24, C.steelD);
    for (const y of [3, 6, 20, 23]) { g.rect(3, y, 14, 2, C.dusk); g.px(15, y, C.slate); g.px(4, y, C.slate); }
    g.rect(3, 9, 14, 9, C.ink); // leeres Fach
    g.line(3, 9, 3, 17, C.neon); g.line(16, 9, 16, 17, C.neon);
    for (let x = 5; x < 15; x += 2) g.px(x, 17, C.dusk);
    g.rect(0, 26, 20, 2, C.steelD);
    g.shade();
    g.px(17, 3, C.orange);
    g.outline();
    for (const [x, y] of [[0, 0], [19, 0], [0, 27], [19, 27]]) g.px(x, y, C.neon);
  });
  // PC: Gehäuse mit offener Seite, Hauptplatine und leerem Steckplatz
  reg('socket_pc', 22, 26, (g) => {
    g.rect(1, 1, 20, 24, C.steel);
    g.rect(2, 2, 18, 22, C.dusk);
    g.rect(3, 3, 16, 20, C.steelD); // Platine
    for (let i = 0; i < 6; i++) g.px(4 + i * 3, 4 + (i % 2), C.slate);
    g.rect(4, 5, 5, 5, C.slate); g.rect(5, 6, 3, 3, C.dusk); // Prozessor-Sockel
    g.rect(11, 5, 6, 1, C.steelL); g.rect(11, 7, 6, 1, C.steelL); // Speicher
    g.rect(3, 12, 16, 4, C.neon); g.rect(4, 13, 14, 2, C.ink); g.px(4, 13, C.ochre); // leerer Steckplatz
    g.rect(4, 18, 14, 2, C.ink);
    g.rect(1, 24, 20, 2, C.steelD);
    g.shade();
    g.px(18, 2, C.orange); g.px(18, 22, C.sky);
    g.outline();
  });
  // Superchip: großer Baustein mit türkisem Kern und Kontakten an allen Seiten
  reg('part_chip', 12, 12, (g) => {
    for (let i = 2; i < 10; i += 2) { g.px(i + 1, 0, C.grey); g.px(i + 1, 11, C.grey); g.px(0, i + 1, C.grey); g.px(11, i + 1, C.grey); }
    g.rect(1, 1, 10, 10, C.slate);
    g.rect(2, 2, 8, 8, C.dusk);
    g.rect(3, 3, 6, 6, C.neon); g.rect(4, 4, 4, 4, C.ice); g.px(4, 4, C.white);
    g.line(2, 1, 9, 1, C.mauve);
    g.outline();
  });
  // Grafikkarte: Platine mit Kühler, zwei Lüftern und goldenen Kontakten
  reg('part_gpu', 22, 12, (g) => {
    g.rect(1, 1, 20, 8, C.steelD);
    g.rect(1, 1, 20, 1, C.steelL);
    for (const cx of [6, 15]) { g.circle(cx, 5, 3.2, C.dusk); g.circle(cx, 5, 2, C.steel); g.px(cx, 5, C.ink); g.line(cx - 2, 5, cx + 2, 5, C.slate); g.line(cx, 3, cx, 7, C.slate); }
    g.line(11, 2, 11, 8, C.neon);
    g.rect(3, 9, 15, 1, C.forest);
    for (let x = 4; x < 17; x += 2) g.px(x, 10, C.yellow);
    g.rect(19, 2, 2, 7, C.steel);
    g.outline();
  });
  // Lift: Gitterplattform mit Warnkante, Eckpfosten und Pfeil nach unten
  reg('lift', 40, 30, (g) => {
    g.rect(2, 4, 36, 24, C.steelD);
    for (let y = 6; y < 26; y += 2) for (let x = 4; x < 36; x += 2) g.px(x + ((y >> 1) & 1), y, C.dusk);
    for (let x = 2; x < 38; x++) { const c = ((x >> 1) & 1) ? C.yellow : C.ink; g.px(x, 4, c); g.px(x, 27, c); }
    for (let y = 4; y < 28; y++) { const c = ((y >> 1) & 1) ? C.yellow : C.ink; g.px(2, y, c); g.px(37, y, c); }
    for (const [x, y] of [[1, 1], [35, 1], [1, 24], [35, 24]]) { g.rect(x, y, 4, 5, C.steel); g.px(x + 1, y, C.steelL); }
    g.poly([16, 10, 24, 10, 24, 15, 28, 15, 20, 23, 12, 15, 16, 15], C.ochre);
    g.poly([17, 11, 23, 11, 23, 16, 26, 16, 20, 21, 14, 16, 17, 16], C.yellow);
    g.outline();
  });
  // Geschosse der Rechenknoten
  reg('proj_node', 5, 5, (g) => { g.rect(1, 1, 3, 3, C.neon); g.px(2, 2, C.white); g.outline(); });
  reg('proj_gpu', 8, 4, (g) => { g.rect(0, 1, 8, 2, C.neon); g.rect(3, 1, 4, 2, C.ice); g.px(6, 1, C.white); g.outline(); });

  // ───────────── Besonderheiten der Stages ─────────────
  // Datensäule (zerstörbar)
  reg('pillar', 16, 32, (g) => {
    g.rect(1, 27, 14, 4, C.steel); g.rect(2, 26, 12, 1, C.steelL);
    g.rect(3, 4, 10, 22, C.steel);
    for (const x of [5, 10]) g.rect(x, 5, 1, 20, C.steelD);
    g.rect(2, 1, 12, 3, C.steel);
    g.shade();
    g.poly([7.5, 7, 12.5, 15, 7.5, 24, 2.5, 15], C.neon);
    g.poly([7.5, 7, 7.5, 24, 2.5, 15], C.ice);
    g.line(7, 9, 4, 15, C.white);
    g.line(9, 17, 10, 16, C.sky); g.px(8, 21, C.blue);
    g.px(4, 2, C.neon); g.px(11, 29, C.neon); g.px(4, 29, C.blue);
    g.outline();
  });
  reg('pillar_broken', 16, 16, (g) => {
    g.rect(1, 12, 14, 3, C.steel); g.rect(2, 11, 12, 1, C.steelL);
    g.rect(3, 6, 10, 5, C.steel);
    g.poly([3, 6, 5, 3, 7, 5, 9, 2, 11, 5, 13, 4, 13, 6], C.steel);
    g.rect(5, 4, 1, 7, C.steelD);
    g.shade();
    g.poly([6, 7, 8, 3, 10, 7, 8, 10], C.neon);
    g.line(8, 4, 7, 7, C.white);
    g.px(1, 10, C.neon); g.px(14, 9, C.ice); g.px(13, 10, C.neon);
    g.outline();
  });
  // Überspannungsriss
  reg('crack', 32, 16, (g) => {
    const main = [1, 9, 6, 7, 10, 9, 14, 6, 18, 8, 22, 6, 26, 8, 30, 7];
    for (let i = 0; i + 2 < main.length; i += 2) { g.line(main[i], main[i + 1], main[i + 2], main[i + 3], C.cream); g.line(main[i], main[i + 1] + 1, main[i + 2], main[i + 3] + 1, C.yellow); }
    g.line(10, 9, 9, 13, C.yellow); g.line(18, 8, 20, 12, C.yellow); g.line(14, 6, 15, 3, C.yellow); g.line(26, 8, 27, 11, C.yellow);
    g.outline(C.orange);
    g.outline(C.crimson);
    g.outline(C.ink);
    g.px(14, 7, C.white); g.px(22, 7, C.white);
  });
  // Wanderportal: wirbelnder Ring in 4 Phasen
  for (let f = 0; f < 4; f++) reg(`portal_${f}`, 24, 24, (g) => {
    const ph = (f / 4) * ((Math.PI * 2) / 3);
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
      const dx = x - 11.5, dy = y - 11.5, r = Math.hypot(dx, dy);
      if (r > 10.5) continue;
      const a = Math.atan2(dy, dx), s = Math.sin(3 * (a - ph) + r * 0.55);
      let c: number;
      if (r > 9.5) c = C.purple;
      else if (r < 3.5) c = C.night;
      else c = s > 0.75 ? C.pink : s > 0.25 ? C.violet : s > -0.4 ? C.purple : C.plum;
      if (r >= 3.5 && r < 5 && s < 0.2) c = C.plum;
      g.px(x, y, c);
    }
    arc(g, 11.5, 11.5, 10, 10, ph * 3 - 0.6, ph * 3 + 0.6, C.pink);
    arc(g, 11.5, 11.5, 10, 10, ph * 3 + Math.PI - 0.5, ph * 3 + Math.PI + 0.5, C.violet);
    const sp = [[11, 11], [12, 10], [10, 12], [12, 12]][f];
    g.px(sp[0], sp[1], C.white); g.px(11 + (f % 2), 12 - (f % 2), C.pink);
    g.outline();
  });
}
