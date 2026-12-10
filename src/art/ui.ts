import { artRng, type Pix, type Reg } from './pix';
import { C } from './palette';

/*
 * Oberflächen-Grafiken: App-Zeichen, Schriftzug, Titelbild.
 */

// ---------------------------------------------------------------- Schriftzug

/** Blockschrift auf 2×2-Zellen, sechs Zeilen hoch (12 px) */
const GLYPH: Record<string, string[]> = {
  S: ['.######', '##.....', '.#####.', '.....##', '.....##', '######.'],
  I: ['##', '##', '##', '##', '##', '##'],
  L: ['##....', '##....', '##....', '##....', '##....', '######'],
  Z: ['#######', '.....##', '...###.', '.###...', '##.....', '#######'],
  U: ['##...##', '##...##', '##...##', '##...##', '##...##', '.#####.'],
  M: ['##....##', '###..###', '########', '##.##.##', '##....##', '##....##'],
  N: ['##...##', '###..##', '####.##', '##.####', '##..###', '##...##'],
  A: ['.#####.', '##...##', '##...##', '#######', '##...##', '##...##'],
  C: ['.######', '##.....', '##.....', '##.....', '##.....', '.######'],
  H: ['##...##', '##...##', '#######', '##...##', '##...##', '##...##'],
  T: ['######', '..##..', '..##..', '..##..', '..##..', '..##..'],
  P: ['######.', '##...##', '##...##', '######.', '##.....', '##.....'],
  O: ['.#####.', '##...##', '##...##', '##...##', '##...##', '.#####.'],
  R: ['######.', '##...##', '##...##', '######.', '##..##.', '##...##'],
};
const WORD = 'CHIPSTORM', CELL = 2, GAP = 3;
const wordW = [...WORD].reduce((s, ch) => s + GLYPH[ch][0].length * CELL, 0) + GAP * (WORD.length - 1);
/** Verlauf von oben nach unten (je Pixelzeile der Buchstaben) */
const GRAD = [C.white, C.ice, C.ice, C.neon, C.neon, C.neon, C.sky, C.sky, C.violet, C.violet, C.purple, C.purple];

function word(ox: number, oy: number, paint: (x: number, y: number, row: number) => void): number[] {
  const starts: number[] = [];
  let x = ox;
  for (const ch of WORD) {
    const gl = GLYPH[ch];
    starts.push(x);
    gl.forEach((r, j) => {
      for (let i = 0; i < r.length; i++) if (r[i] === '#')
        for (let v = 0; v < CELL; v++) for (let u = 0; u < CELL; u++) paint(x + i * CELL + u, oy + j * CELL + v, j * CELL + v);
    });
    x += gl[0].length * CELL + GAP;
  }
  return starts;
}

function logo(g: Pix): void {
  const ox = 3, oy = 6;
  // Leiterbahn unter dem Schriftzug
  const ty = oy + 12 + 7;
  g.line(8, ty, g.w - 9, ty, C.blue);
  for (let x = 14; x < g.w - 12; x += 22) {
    g.line(x, ty, x, ty - 5, C.blue);
    g.px(x, ty, C.sky).px(x, ty - 5, C.neon);
  }
  for (const x of [6, g.w - 7]) { g.circle(x, ty, 1.5, C.sky); g.px(x, ty, C.neon); }
  g.rect((g.w >> 1) - 4, ty - 1, 9, 3, C.dusk).px((g.w >> 1), ty, C.neon).px((g.w >> 1) - 2, ty, C.pink).px((g.w >> 1) + 2, ty, C.pink);
  // Tiefe: zwei Pixel violett nach unten versetzt
  word(ox + 1, oy + 2, (x, y) => g.px(x, y, C.plum));
  word(ox, oy + 1, (x, y) => g.px(x, y, C.plum));
  const starts = word(ox, oy, (x, y, row) => g.px(x, y, GRAD[row]));
  // Glanz: schräge Lichtkante oben links an einigen Buchstaben
  for (const k of [0, 3, 6, 8]) {
    const x = starts[k];
    g.px(x + 2, oy + 4, C.white).px(x + 3, oy + 3, C.white).px(x + 4, oy + 2, C.ice);
  }
  g.outline(C.ink, true);
  // Funkeln über dem Wort
  const sp = (x: number, y: number, c: number) => { g.px(x, y, C.white).px(x - 1, y, c).px(x + 1, y, c).px(x, y - 1, c).px(x, y + 1, c); };
  sp(starts[1] + 1, oy - 3, C.ice);
  sp(starts[7] + 9, oy - 3, C.pink);
  g.px(starts[5] + 1, oy - 3, C.neon).px(starts[8] + 15, oy + 2, C.violet);
}

// ---------------------------------------------------------------- App-Zeichen

/** Kleinschrift 3×5 (M 5 breit) für den Namen im App-Zeichen */
const MINI: Record<string, string[]> = {
  C: ['###', '#..', '#..', '#..', '###'], H: ['#.#', '#.#', '###', '#.#', '#.#'], I: ['###', '.#.', '.#.', '.#.', '###'],
  P: ['##.', '#.#', '##.', '#..', '#..'], S: ['.##', '#..', '.#.', '..#', '##.'], T: ['###', '.#.', '.#.', '.#.', '.#.'],
  O: ['###', '#.#', '#.#', '#.#', '###'], R: ['##.', '#.#', '##.', '#.#', '#.#'], M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
};

/** App-Zeichen 64×64: Chip-Gehäuse, darin das rote Auge des Omnikerns und der Name */
function appIcon(g: Pix): void {
  // Chip-Beinchen rundum
  for (let i = 13; i <= 48; i += 7) {
    g.rect(i, 1, 3, 6, C.steelL).rect(i, 57, 3, 6, C.steelL);
    g.rect(1, i, 6, 3, C.steelL).rect(57, i, 6, 3, C.steelL);
    g.px(i, 1, C.white).px(1, i, C.white);
  }
  // Gehäuse mit Kante
  g.rect(6, 6, 52, 52, C.purple);
  g.rect(6, 6, 52, 2, C.violet).rect(6, 6, 2, 52, C.violet).rect(6, 56, 52, 2, C.plum).rect(56, 6, 2, 52, C.plum);
  // Die
  g.rect(10, 10, 44, 44, C.night);
  g.box(10, 10, 44, 44, C.navy);
  // Leuchten hinter dem Auge, gerastert
  const EX = 32, EY = 27;
  for (let y = 11; y < 53; y++) for (let x = 11; x < 53; x++) {
    const d = Math.hypot((x - EX) / 21, (y - EY) / 17);
    if (d < 0.8) g.px(x, y, (x + y) % 2 ? C.purple : C.plum);
    else if (d < 1.05 && (x + y) % 2 === 0) g.px(x, y, C.plum);
  }
  // Leiterbahnen vom Auge zu den Ecken
  for (const [x, y] of [[12, 12], [51, 12], [12, 40], [51, 40]]) {
    g.line(x, y, x < EX ? 17 : 46, y < EY ? 16 : 37, C.blue);
    g.px(x, y, C.neon);
  }
  // Auge: Stahlring mit Rippen, rote Iris, Schlitzpupille, Glanz
  g.ellipse(EX, EY, 18, 14.5, C.steelD);
  for (let a = 0; a < 360; a += 30) {
    const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180);
    g.line(EX + c * 14.5, EY + s * 11.5, EX + c * 18, EY + s * 14.5, C.steel);
  }
  g.ellipse(EX, EY, 14.5, 11.5, C.wine);
  g.ellipse(EX, EY, 12.5, 10, C.crimson);
  g.ellipse(EX, EY, 10, 8, C.red);
  g.ellipse(EX, EY, 7.5, 6.5, C.pink);
  g.ellipse(EX, EY, 4.5, 4, C.violet);
  g.ellipse(EX, EY, 2, 7.5, C.ink);
  g.line(EX, EY - 4, EX, EY + 4, C.plum);
  g.rect(EX - 7, EY - 6, 2, 2, C.white).px(EX - 4, EY - 7, C.cream).px(EX - 5, EY - 7, C.cream).px(EX + 6, EY + 5, C.orange);
  // Name: CHIPSTORM in Kleinschrift, mit Schatten
  const word = 'CHIPSTORM';
  const ww = [...word].reduce((n, ch) => n + MINI[ch][0].length, 0) + word.length - 1;
  const rows = [C.white, C.ice, C.neon, C.neon, C.sky];
  const draw = (ox: number, oy: number, col: (j: number) => number) => {
    let x = ox;
    for (const ch of word) {
      MINI[ch].forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') g.px(x + i, oy + j, col(j)); });
      x += MINI[ch][0].length + 1;
    }
  };
  const tx = (64 - ww) >> 1;
  g.rect(tx - 2, 44, ww + 4, 9, C.ink);
  draw(tx, 47, () => C.plum);
  draw(tx, 46, (j) => rows[j]);
  g.outline(C.ink, true);
}

// ---------------------------------------------------------------- Titelbild

function titleArt(g: Pix): void {
  const W = g.w, H = g.h, rnd = artRng(4711);
  const VX = 120, VY = 74;
  // Grund: Nacht mit Verlauf nach unten
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const band = y < 30 ? C.ink : y < 60 ? ((x + y) % 2 ? C.ink : C.night) : C.night;
    g.px(x, y, band);
  }
  // Boden mit Fluchtlinien
  const floorTop = VY + 4;
  for (let y = floorTop; y < H; y++) for (let x = 0; x < W; x++) g.px(x, y, y > 120 ? C.dusk : (x + y) % 2 && y > 100 ? C.dusk : C.night);
  for (let k = -12; k <= 12; k++) g.line(VX, VY, VX + k * 26, H, C.navy);
  for (let k = 1; k < 9; k++) { const y = Math.round(VY + (H - VY) * (1 - 1 / (1 + k * 0.45))); g.line(0, y, W, y, C.navy); }
  g.rect(0, 0, W, floorTop, 0);
  for (let y = 0; y < floorTop; y++) for (let x = 0; x < W; x++) g.px(x, y, y < 26 ? C.ink : (x + y) % 2 && y > 40 ? C.night : C.ink);

  // OMNIKERN: Strahlen und Auge
  const EX = 120, EY = 33;
  for (let k = 0; k < 7; k++) {
    const tx = 60 + k * 20;
    for (let t = 0; t < 1; t += 0.004) {
      const x = EX + (tx - EX) * t, y = EY + (H - EY) * t;
      if ((Math.round(x) + Math.round(y)) % 3 === 0) g.px(x, y, C.plum);
    }
  }
  for (let y = 0; y < 72; y++) for (let x = EX - 40; x <= EX + 40; x++) {
    const d = Math.hypot((x - EX) / 30, (y - EY) / 25);
    if (d < 0.75) g.px(x, y, (x + y) % 2 ? C.purple : C.plum);
    else if (d < 1) g.px(x, y, (x + y) % 2 ? C.plum : g.get(x, y));
    else if (d < 1.3 && x % 2 === 0 && y % 2 === 0) g.px(x, y, C.plum);
  }
  g.ellipse(EX, EY, 18, 15, C.steelD);
  for (let a = 0; a < 360; a += 30) {
    const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180);
    g.line(EX + c * 14, EY + s * 12, EX + c * 18, EY + s * 15, C.steel);
  }
  g.ellipse(EX, EY, 14, 12, C.wine);
  g.ellipse(EX, EY, 12, 10, C.crimson);
  g.ellipse(EX, EY, 9.5, 8, C.red);
  g.ellipse(EX, EY, 7, 6, C.pink);
  g.ellipse(EX, EY, 4.5, 4, C.violet);
  g.ellipse(EX, EY, 2, 6.5, C.ink);
  g.ellipse(EX, EY, 0.6, 4, C.plum);
  g.px(EX - 5, EY - 5, C.white).px(EX - 4, EY - 5, C.white).px(EX - 5, EY - 4, C.white).px(EX - 3, EY - 6, C.cream);
  // Kabel vom Kern in die Decke
  for (const [x0, x1] of [[100, 40], [108, 80], [132, 160], [140, 205]]) {
    for (let t = 0; t <= 1; t += 0.01) { const x = x0 + (x1 - x0) * t, y = EY - 10 - Math.sin(t * Math.PI) * 6 - t * 22; g.px(x, y, C.dusk); }
  }

  // Hinterwand am Fluchtpunkt
  g.rect(94, 60, 52, 29, C.navy);
  for (let x = 96; x < 146; x += 5) g.line(x, 60, x, 88, C.night);
  for (let y = 63; y < 88; y += 4) for (let x = 97 + (y % 8); x < 145; x += 9) g.px(x, y, y % 3 ? C.sky : C.neon);
  g.line(94, 78, 146, 78, C.blue);
  // Server-Racks in Perspektive (links, rechts gespiegelt)
  const at = (s: number, top: boolean) => ({ x: VX * s, y: top ? 14 + (VY - 14) * s : 128 + (VY + 4 - 128) * s });
  const leds = [C.neon, C.lime, C.pink, C.sky, C.neon, C.yellow];
  for (let side = 0; side < 2; side++) {
    const X = (x: number) => (side ? W - 1 - x : x);
    let s0 = 0;
    for (let k = 1; k <= 9; k++) {
      const s1 = 1 - 1 / (1 + k * 0.42);
      const a = at(s0, true), b = at(s1, true), c = at(s1, false), d = at(s0, false);
      const pts = [X(a.x), a.y, X(b.x), b.y, X(c.x), c.y, X(d.x), d.y];
      g.poly(pts, k % 2 ? C.steelD : C.dusk);
      g.line(X(a.x), a.y, X(d.x), d.y, C.steel);
      g.line(X(a.x), a.y, X(b.x), b.y, C.slate);
      g.line(X(d.x), d.y, X(c.x), c.y, C.ink);
      // Einschübe mit LEDs
      const rows = Math.max(3, Math.round(14 - k));
      for (let r = 1; r < rows; r++) {
        const f = r / rows;
        const y0 = a.y + (d.y - a.y) * f, y1 = b.y + (c.y - b.y) * f;
        g.line(X(a.x), y0, X(b.x), y1, C.night);
        if (rnd() < 0.8) {
          const t = 0.2 + rnd() * 0.5, lx = a.x + (b.x - a.x) * t, ly = y0 + (y1 - y0) * t - 1;
          g.px(X(lx), ly, leds[Math.floor(rnd() * leds.length)]);
          if (k < 4 && rnd() < 0.6) g.px(X(lx + 2), ly, leds[Math.floor(rnd() * leds.length)]);
        }
      }
      s0 = s1;
    }
  }

  // Kristalle wachsen aus dem Boden
  const shard = (x: number, y: number, h: number, w: number, lean: number, c: number, lit: number) => {
    g.poly([x - w, y, x + lean, y - h, x + w, y], c);
    g.line(x - w + 1, y - 1, x + lean, y - h + 1, lit);
  };
  const cluster = (x: number, y: number, sc: number, c: number, lit: number, dark: number) => {
    shard(x - 4 * sc, y, 9 * sc, 2.2 * sc, -3 * sc, dark, c);
    shard(x + 4 * sc, y, 8 * sc, 2 * sc, 3 * sc, dark, c);
    shard(x, y, 15 * sc, 3 * sc, 0.5, c, lit);
    g.ellipse(x, y, 7 * sc, 1.2 * sc, C.ink);
    for (let i = 0; i < 6; i++) g.px(x - 7 * sc + i * 2.8 * sc, y - 1, lit);
  };
  cluster(58, 118, 1.1, C.neon, C.white, C.sky);
  cluster(186, 112, 0.9, C.violet, C.pink, C.purple);
  cluster(92, 92, 0.5, C.pink, C.white, C.violet);
  cluster(152, 96, 0.55, C.neon, C.ice, C.sky);
  cluster(18, 132, 1.3, C.violet, C.pink, C.purple);
  cluster(226, 134, 1.2, C.neon, C.ice, C.sky);
  // Glimmer im Boden
  for (let i = 0; i < 26; i++) {
    const x = rnd() * W, y = floorTop + 6 + rnd() * (H - floorTop - 6);
    if (g.get(x, y) === C.night || g.get(x, y) === C.dusk) g.px(x, y, rnd() < 0.5 ? C.blue : C.purple);
  }

  // Wächter von hinten, vor dem Kern
  const gx = 120, gy = 132;
  g.ellipse(gx, gy - 1, 10, 2, C.plum);
  g.rect(gx - 5, gy - 9, 3, 8, C.ink).rect(gx + 2, gy - 9, 3, 8, C.ink);
  g.rect(gx - 7, gy - 22, 14, 14, C.ink);
  g.ellipse(gx - 0.5, gy - 26, 6.5, 5, C.ink);
  g.rect(gx - 9, gy - 20, 3, 9, C.ink).rect(gx + 6, gy - 20, 3, 9, C.ink);
  g.line(gx + 3, gy - 31, gx + 5, gy - 36, C.ink);
  g.px(gx + 5, gy - 37, C.neon).px(gx + 6, gy - 37, C.neon);
  // Randlicht vom Auge (oben) und Neon-Akzente
  g.line(gx - 4, gy - 31, gx + 3, gy - 31, C.pink).px(gx - 6, gy - 29, C.pink).px(gx + 5, gy - 29, C.pink).line(gx - 6, gy - 22, gx - 6, gy - 13, C.purple).line(gx + 6, gy - 22, gx + 6, gy - 13, C.purple);
  g.line(gx - 7, gy - 22, gx + 6, gy - 22, C.violet);
  g.line(gx - 6, gy - 25, gx + 5, gy - 25, C.neon);
  g.px(gx - 7, gy - 25, C.neon).px(gx + 6, gy - 25, C.neon);
  g.rect(gx - 2, gy - 17, 4, 3, C.night).px(gx, gy - 16, C.neon);
  g.px(gx - 9, gy - 20, C.purple).px(gx + 8, gy - 20, C.purple);
}

export function artUi(reg: Reg): void {
  reg('app_icon', 64, 64, appIcon);
  reg('logo', wordW + 8, 32, logo);
  reg('title_art', 240, 135, titleArt);
}
