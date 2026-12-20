import { C } from './palette';
import { Pix, artRng, type Reg } from './pix';
import { AI_KEYS } from './ai';

/** Zeichen für kleine Muster (pat): ein Buchstabe je Palettenfarbe, '.' = durchsichtig */
export const M: Record<string, number> = {
  '.': 0, k: C.ink, h: C.night, x: C.dusk, z: C.slate, u: C.mauve, a: C.grey, w: C.white,
  W: C.wine, R: C.crimson, r: C.red, o: C.orange, y: C.yellow, c: C.cream,
  f: C.forest, g: C.green, m: C.mint, l: C.lime,
  n: C.navy, b: C.blue, s: C.sky, i: C.ice,
  P: C.plum, p: C.purple, v: C.violet, q: C.pink,
  B: C.brown, O: C.ochre, S: C.sand, d: C.steelD, e: C.steel, E: C.steelL, N: C.neon,
};

/** Kleines Muster aus Textzeilen zeichnen (alle Zeilen gleich lang) */
export function pat(g: Pix, rows: string[], ox = 0, oy = 0): void {
  const w = rows[0].length;
  rows.forEach((r, y) => {
    if (r.length !== w) throw new Error(`Muster: Zeile ${y} hat ${r.length} statt ${w} Zeichen`);
    for (let x = 0; x < r.length; x++) {
      const c = M[r[x]];
      if (c === undefined) throw new Error('Muster: unbekanntes Zeichen ' + r[x]);
      if (c) g.px(ox + x, oy + y, c);
    }
  });
}

/** Pixel entlang eines Ellipsenbogens (Winkel im Bogenmaß, 0 = rechts, im Uhrzeigersinn) */
export function arc(g: Pix, cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, c: number): void {
  const n = Math.ceil(Math.abs(a1 - a0) * Math.max(rx, ry) * 2) + 1;
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    g.px(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, c);
  }
}

/** Zeichenfläche, die an den Rändern umbricht (für kachelbare Strahlen und Böden) */
export class Wrap extends Pix {
  constructor(w: number, h: number, readonly wx = true, readonly wy = true) { super(w, h); }
  override px(x: number, y: number, c: number): this {
    x = Math.round(x); y = Math.round(y);
    if (this.wx) x = ((x % this.w) + this.w) % this.w;
    if (this.wy) y = ((y % this.h) + this.h) % this.h;
    if (this.in(x, y)) this.data[y * this.w + x] = c;
    return this;
  }
  override get(x: number, y: number): number {
    x |= 0; y |= 0;
    if (this.wx) x = ((x % this.w) + this.w) % this.w;
    if (this.wy) y = ((y % this.h) + this.h) % this.h;
    return this.in(x, y) ? this.data[y * this.w + x] : 0;
  }
  /** Saum um alle gefüllten Pixel, über die Ränder hinweg */
  halo(c: number, diag = false): this {
    const src = new Wrap(this.w, this.h, this.wx, this.wy);
    src.data.set(this.data);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (src.get(x, y)) continue;
      let hit = src.get(x - 1, y) || src.get(x + 1, y) || src.get(x, y - 1) || src.get(x, y + 1);
      if (!hit && diag) hit = src.get(x - 1, y - 1) || src.get(x + 1, y - 1) || src.get(x - 1, y + 1) || src.get(x + 1, y + 1);
      if (hit) this.data[y * this.w + x] = c;
    }
    return this;
  }
}

/** Alle Pixel einer Farbe in einem Bereich durch eine Funktion ersetzen */
function recolor(g: Pix, f: (x: number, y: number, c: number) => number): void {
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const c = g.data[y * g.w + x];
    if (c) g.data[y * g.w + x] = f(x, y, c);
  }
}

/** Ring mit Strichen (Hitze-Aura, Wind) */
function dashRing(g: Pix, cx: number, cy: number, r: number, dashes: number, on: number, c: number, phase = 0): void {
  const n = Math.ceil(2 * Math.PI * r * 2);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const f = ((a / (Math.PI * 2)) * dashes + phase) % 1;
    if (f < on) g.px(cx + Math.cos(a) * r, cy + Math.sin(a) * r, c);
  }
}

/** Diskette (für proj_disk und den Bomben-Aufkleber) */
function floppy(g: Pix, x: number, y: number, s: number, body: number, label: number): void {
  g.rect(x, y, s, s, body);
  g.px(x + s - 1, y, 0);
  const sw = Math.max(3, Math.round(s * 0.5)), sx = x + Math.round((s - sw) / 2);
  g.rect(sx, y, sw, Math.max(2, Math.round(s * 0.32)), C.steelL);
  g.rect(sx + sw - 2, y + 1, 1, Math.max(1, Math.round(s * 0.32) - 1), C.steelD);
  const lh = Math.max(2, Math.round(s * 0.36));
  g.rect(x + 1, y + s - lh - 1, s - 2, lh, label);
  if (lh >= 3) g.rect(x + 2, y + s - lh, s - 4, 1, C.grey);
}

export function artProjectiles(reg: Reg): void {
  // Liefert das Kunst-Brett eine Explosion (src/art/ai.ts), entfällt die Zeichnung aus Code
  const regExplo: Reg = AI_KEYS.has('fx_explo') ? () => undefined : reg;
  // ───────────── Spieler-Waffen ─────────────
  // Pulslaser: neutraler Bolzen
  reg('proj_pulse', 8, 4, (g) => pat(g, [
    '..sNNNN.',
    'ssNiiwwN',
    'ssNiiwwN',
    '..sNNNN.',
  ]));
  reg('proj_pulse_evo', 14, 6, (g) => pat(g, [
    '.....kkkkkkk..',
    '.s.skNNNNNNNk.',
    's.skNiiwwwwwNk',
    'N.ikNiwwwwwwNk',
    '.s.skNNNNNNNk.',
    '.....kkkkkkk..',
  ]));

  // Kernkugel (Strom), kreist um den Spieler
  reg('proj_orbit', 10, 10, (g) => {
    g.circle(4.5, 4.5, 3.6, C.sky);
    g.circle(4.5, 4.5, 2.6, C.yellow);
    g.circle(4.5, 4.5, 1.5, C.cream);
    g.rect(3, 3, 2, 2, C.white);
    pat(g, [
      'y........y',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      's........y',
    ]);
  });
  reg('proj_orbit_evo', 12, 12, (g) => {
    for (const rot of [0.6, -0.6, Math.PI / 2]) {
      const n = 90;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, ex = Math.cos(a) * 5.4, ey = Math.sin(a) * 1.5;
        g.px(5.5 + ex * Math.cos(rot) - ey * Math.sin(rot), 5.5 + ex * Math.sin(rot) + ey * Math.cos(rot), C.sky);
      }
    }
    g.circle(5.5, 5.5, 2.8, C.yellow);
    g.circle(5.5, 5.5, 1.8, C.cream);
    g.rect(5, 4, 2, 2, C.white);
    g.px(4, 5, C.white);
    for (const [x, y] of [[1, 1], [10, 10], [10, 1], [1, 10]] as const) g.px(x, y, C.white);
    g.px(2, 1, C.ice); g.px(9, 10, C.ice); g.px(10, 2, C.ice); g.px(1, 9, C.ice);
  });

  // Hitze-Aura: gestrichelter Glutring, innen leer
  reg('aura_heat', 64, 64, (g) => {
    const cx = 31.5, cy = 31.5;
    dashRing(g, cx, cy, 30.5, 20, 0.55, C.red);
    dashRing(g, cx, cy, 29.5, 20, 0.5, C.orange, 0.02);
    dashRing(g, cx, cy, 29.5, 20, 0.18, C.yellow, -0.15);
    dashRing(g, cx, cy, 27.5, 13, 0.12, C.red, 0.4);
    const rng = artRng(711);
    for (let i = 0; i < 46; i++) {
      const a = rng() * Math.PI * 2, r = 21 + rng() * 10, v = rng();
      g.px(cx + Math.cos(a) * r, cy + Math.sin(a) * r, v < 0.45 ? C.red : v < 0.85 ? C.orange : C.yellow);
    }
  });
  reg('aura_heat_evo', 64, 64, (g) => {
    const cx = 31.5, cy = 31.5;
    g.ring(cx, cy, 31, C.red, 1);
    g.ring(cx, cy, 30, C.orange, 1);
    g.ring(cx, cy, 29, C.yellow, 1);
    dashRing(g, cx, cy, 28, 24, 0.6, C.cream);
    dashRing(g, cx, cy, 28, 24, 0.25, C.white, 0.1);
    dashRing(g, cx, cy, 25.5, 16, 0.4, C.orange, 0.3);
    dashRing(g, cx, cy, 25.5, 16, 0.15, C.yellow, 0.38);
    const rng = artRng(1713);
    for (let i = 0; i < 110; i++) {
      const a = rng() * Math.PI * 2, r = 14 + Math.sqrt(rng()) * 17, v = rng();
      g.px(cx + Math.cos(a) * r, cy + Math.sin(a) * r, v < 0.3 ? C.red : v < 0.6 ? C.orange : v < 0.85 ? C.yellow : C.white);
    }
  });

  // Scanner-Strahl (Licht), waagerecht kachelbar
  reg('beam_scanner', 16, 6, (g) => {
    for (let x = 0; x < 16; x++) {
      if (x % 8 < 5) g.px(x, 0, C.yellow);
      if ((x + 4) % 8 < 5) g.px(x, 5, C.yellow);
      g.px(x, 1, C.cream); g.px(x, 4, C.cream);
      g.px(x, 2, C.white); g.px(x, 3, C.white);
    }
    g.px(2, 1, C.white); g.px(10, 4, C.white); g.px(6, 0, C.cream); g.px(13, 5, C.cream);
  });
  reg('beam_scanner_evo', 16, 8, (g) => {
    const bands = [C.pink, C.violet, C.sky, C.white, C.white, C.lime, C.yellow, C.orange];
    for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) {
      if ((y === 0 || y === 7) && (x + y * 3) % 4 === 0) continue;
      g.px(x, y, bands[y]);
    }
    // wandernde Prismen-Glanzlichter (diagonal, kachelbar)
    for (let x = 0; x < 16; x += 8) for (let y = 1; y < 7; y++) g.px((x + y) % 16, y, y < 3 ? C.ice : y > 4 ? C.cream : C.white);
    for (let y = 2; y < 6; y++) g.px((5 + y) % 16, y, C.ice);
  });

  // Kettenblitz: gezacktes Segment, waagerecht kachelbar
  reg('bolt_chain', 16, 6, (g) => {
    const t = new Wrap(16, 6, true, false);
    const p = [0, 3, 3, 1, 6, 4, 9, 2, 12, 4, 16, 3];
    for (let i = 0; i + 2 < p.length; i += 2) t.line(p[i], p[i + 1], p[i + 2], p[i + 3], C.white);
    t.halo(C.yellow);
    for (let x = 0; x < 16; x++) for (let y = 0; y < 6; y++) if (t.get(x, y) === C.yellow && (x * 7 + y * 3) % 5 === 0) t.px(x, y, C.sky);
    g.data.set(t.data);
    g.px(4, 0, C.sky); g.px(14, 5, C.sky);
  });
  reg('bolt_chain_evo', 16, 8, (g) => {
    const t = new Wrap(16, 8, true, false);
    const p = [0, 4, 3, 2, 6, 5, 9, 2, 12, 5, 16, 4];
    for (let i = 0; i + 2 < p.length; i += 2) {
      t.line(p[i], p[i + 1], p[i + 2], p[i + 3], C.white);
      t.line(p[i], p[i + 1] + 1, p[i + 2], p[i + 3] + 1, C.white);
    }
    t.halo(C.violet);
    t.halo(C.purple);
    for (let x = 0; x < 16; x++) for (let y = 0; y < 8; y++) if (t.get(x, y) === C.violet && (x * 5 + y) % 6 === 0) t.px(x, y, C.pink);
    g.data.set(t.data);
    g.px(7, 0, C.pink); g.px(1, 7, C.violet);
  });

  // Diskette, dreht sich im Flug
  reg('proj_disk', 12, 12, (g) => {
    floppy(g, 1, 1, 10, C.blue, C.white);
    g.px(8, 8, C.sky); g.px(3, 4, C.neon);
    g.shade(); g.outline();
  });
  reg('proj_disk_evo', 16, 16, (g) => {
    floppy(g, 4, 4, 8, C.violet, C.cream);
    g.shade(); g.outline();
    arc(g, 7.5, 7.5, 7, 7, -2.6, -1.2, C.white);
    arc(g, 7.5, 7.5, 6.2, 6.2, -2.4, -1.5, C.mint);
    arc(g, 7.5, 7.5, 7, 7, 0.55, 1.95, C.white);
    arc(g, 7.5, 7.5, 6.2, 6.2, 0.75, 1.7, C.mint);
    arc(g, 7.5, 7.5, 7.3, 7.3, -0.6, 0.15, C.steelL);
    arc(g, 7.5, 7.5, 7.3, 7.3, 2.55, 3.3, C.steelL);
  });

  // Minen-Chip mit roter LED
  reg('proj_mine', 10, 10, (g) => {
    pat(g, [
      '..E.E.E...',
      '.xxxxxxx..',
      'Exzzzzzx..',
      '.xzrrzzxE.',
      'Exzrcrzx..',
      '.xzzrzzxE.',
      'Exzzzzzx..',
      '.xxxxxxx..',
      '..E.E.E...',
      '..........',
    ], 1, 0);
    g.outline();
  });
  reg('proj_mine_evo', 12, 12, (g) => {
    pat(g, [
      '..E.E.E.E...',
      '.xxxxxxxxx..',
      'ExpzzzzzpxE.',
      '.xzzRrRzzx..',
      'ExzRrorRzxE.',
      '.xzrocorzx..',
      'ExzRrorRzxE.',
      '.xzzRrRzzx..',
      'ExpzzzzzpxE.',
      '.xxxxxxxxx..',
      '..E.E.E.E...',
      '............',
    ], 0, 0);
    g.px(2, 2, C.red); g.px(8, 2, C.red); g.px(2, 8, C.red); g.px(8, 8, C.red);
    g.outline();
    g.shift(1, 1);
  });

  // Naniten: Mini-Bots (Virus)
  reg('proj_nanite', 6, 6, (g) => pat(g, [
    '.l..l.',
    '.glgg.',
    'gwlllg',
    'glllgg',
    '.gffg.',
    'l....l',
  ]));
  reg('proj_nanite_evo', 8, 8, (g) => pat(g, [
    '.k.kk.k.',
    'klkllklk',
    'kgllllgk',
    'gwlwlllg',
    'kllllggk',
    'kgllggfk',
    '.kgffgk.',
    'lk.kk.kl',
  ]));

  // Kühlmittel-Pfütze
  reg('zone_cryo', 32, 20, (g) => {
    g.ellipse(15.5, 10, 14.5, 7.5, C.navy);
    g.ellipse(9, 8, 7, 5, C.navy);
    g.ellipse(23, 11.5, 7, 5, C.navy);
    g.ellipse(15.5, 9.5, 13, 6, C.blue);
    g.ellipse(9.5, 8, 5.5, 3.6, C.blue);
    g.ellipse(23, 11.5, 5.5, 3.6, C.blue);
    g.ellipse(14, 8.5, 8, 3.2, C.sky);
    g.ellipse(22, 11, 3, 1.5, C.sky);
    g.line(8, 6, 13, 6, C.ice); g.line(10, 7, 16, 7, C.ice); g.line(20, 10, 22, 10, C.ice);
    g.px(9, 6, C.white); g.px(10, 6, C.white); g.px(21, 10, C.white); g.px(26, 13, C.ice); g.px(5, 11, C.sky);
    g.dither(0, 0, 32, 20, C.navy, C.night);
  });
  reg('zone_cryo_evo', 32, 20, (g) => {
    g.ellipse(15.5, 10, 14.5, 7.5, C.blue);
    g.ellipse(9, 8, 7, 5, C.blue);
    g.ellipse(23, 11.5, 7, 5, C.blue);
    g.ellipse(15.5, 9.5, 13, 6, C.sky);
    g.ellipse(14, 8.5, 9, 3.6, C.ice);
    g.line(6, 9, 13, 11, C.blue); g.line(13, 11, 20, 8, C.blue); g.line(20, 8, 26, 12, C.blue); g.line(13, 11, 12, 15, C.blue);
    g.dither(0, 0, 32, 20, C.blue, C.navy);
    // Kristalle
    const spike = (x: number, y: number, h: number) => {
      g.poly([x - 1.5, y, x, y - h, x + 1.5, y], C.ice);
      g.line(x, y - h + 1, x, y - 1, C.white);
      g.px(x - 1, y, C.sky);
    };
    spike(7, 9, 5); spike(9, 10, 3); spike(17, 7, 6); spike(19, 8, 3); spike(25, 12, 5); spike(13, 14, 3);
    g.px(17, 1, C.white);
  });

  // Lichtschlag von oben
  reg('proj_strike', 12, 24, (g) => {
    for (let y = 0; y < 20; y++) {
      const f = y / 20, hw = 1 + f * 1.6;
      for (let x = 0; x < 12; x++) {
        const d = Math.abs(x - 5.5);
        if (d <= hw * 0.5) g.px(x, y, C.white);
        else if (d <= hw * 0.5 + 1) g.px(x, y, C.cream);
        else if (d <= hw * 0.5 + 2 && (y % 3 !== 0 || y > 10)) g.px(x, y, C.yellow);
      }
    }
    g.dither(0, 0, 12, 4, C.yellow, 0);
    g.ellipse(5.5, 20.5, 5.5, 2.5, C.yellow);
    g.ellipse(5.5, 20.5, 4, 1.6, C.cream);
    g.ellipse(5.5, 20.5, 2.2, 0.8, C.white);
    g.px(0, 17, C.cream); g.px(11, 16, C.cream); g.px(1, 23, C.yellow); g.px(10, 23, C.yellow);
  });
  reg('proj_strike_evo', 16, 28, (g) => {
    for (let y = 0; y < 23; y++) {
      const f = y / 23, hw = 1.6 + f * 2.2;
      for (let x = 0; x < 16; x++) {
        const d = Math.abs(x - 7.5);
        if (d <= hw * 0.5) g.px(x, y, C.white);
        else if (d <= hw * 0.5 + 1) g.px(x, y, C.cream);
        else if (d <= hw * 0.5 + 2) g.px(x, y, C.yellow);
        else if (d <= hw * 0.5 + 3 && y % 2 === 0) g.px(x, y, C.orange);
      }
    }
    g.dither(0, 0, 16, 4, C.orange, 0);
    g.ellipse(7.5, 23.5, 7.5, 3.5, C.orange);
    g.ellipse(7.5, 23.5, 6, 2.5, C.yellow);
    g.ellipse(7.5, 23.5, 4, 1.5, C.cream);
    g.ellipse(7.5, 23.5, 2, 0.8, C.white);
    // Sternfunken
    for (const [x, y] of [[1, 8], [14, 13], [2, 17]] as const) {
      g.px(x, y, C.white); g.px(x - 1, y, C.yellow); g.px(x + 1, y, C.yellow); g.px(x, y - 1, C.yellow); g.px(x, y + 1, C.yellow);
    }
  });

  // Schattenbolzen nach hinten
  reg('proj_rear', 8, 4, (g) => pat(g, [
    '..Ppppv.',
    'PPpvvwwv',
    'PPpvvwwv',
    '..Ppppv.',
  ]));
  reg('proj_rear_evo', 10, 6, (g) => pat(g, [
    '.P..kkkk..',
    'P.Pkppvvk.',
    '.PPpvvwwvk',
    'P.Ppvqwwvk',
    '.P.kppvvk.',
    '....kkkk..',
  ]));

  // Schrot
  reg('proj_spread', 6, 6, (g) => pat(g, [
    '.NNNN.',
    'NiwwiN',
    'NwwiiN',
    'NiiisN',
    'NiissN',
    '.NNNN.',
  ]));
  reg('proj_spread_evo', 7, 7, (g) => pat(g, [
    'N..i..N',
    '.N.i.N.',
    '..iwi..',
    'iiwwwii',
    '..iwi..',
    '.N.i.N.',
    'N..i..N',
  ]));

  // Wurm-Rakete (Virus)
  reg('proj_worm', 10, 6, (g) => pat(g, [
    '......kkk.',
    '..kk.klllk',
    'lkglkllwkk',
    'lkglkllllk',
    '..kk.kgglk',
    '......kkk.',
  ]));
  reg('proj_worm_evo', 12, 7, (g) => pat(g, [
    '.......kkkk.',
    '..kk.kkllllk',
    'ykglkglllwkk',
    'lkllkgllllk.',
    'ykglkglllllk',
    '..kk.kkgglk.',
    '.......kkk..',
  ]));

  // Druckwelle (Wind)
  reg('ring_wave', 32, 32, (g) => {
    g.ring(15.5, 15.5, 15, C.steelL, 1);
    g.ring(15.5, 15.5, 14, C.steelL, 1);
    arc(g, 15.5, 15.5, 14, 14, 3.4, 4.8, C.white);
    arc(g, 15.5, 15.5, 14, 14, 0.3, 1.4, C.white);
    dashRing(g, 15.5, 15.5, 15, 9, 0.2, C.mint, 0.3);
    dashRing(g, 15.5, 15.5, 14, 9, 0.25, 0, 0.7);
  });
  reg('ring_wave_evo', 32, 32, (g) => {
    g.ring(15.5, 15.5, 15, C.mint, 1);
    g.ring(15.5, 15.5, 14, C.white, 1);
    g.ring(15.5, 15.5, 13, C.steelL, 1);
    // Wirbelhaken: kurze Spiralbögen nach innen
    for (let k = 0; k < 6; k++) {
      const a0 = (k / 6) * Math.PI * 2;
      for (let i = 0; i < 14; i++) {
        const a = a0 + i * 0.07, r = 12 - i * 0.35;
        g.px(15.5 + Math.cos(a) * r, 15.5 + Math.sin(a) * r, i < 6 ? C.white : C.steelL);
      }
    }
    dashRing(g, 15.5, 15.5, 15, 12, 0.3, C.white, 0.1);
  });

  // Sichelhieb (Schatten), Bogen nach rechts geöffnet
  const slash = (g: Pix, w: number, h: number) => {
    const cx = w - 1, cy = (h - 1) / 2, rx = w - 2, ry = h / 2 - 1.2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const nx = (x - cx) / rx, ny = (y - cy) / ry;
      if (nx > 0) continue;
      const rho = Math.hypot(nx, ny), th = Math.atan2(ny, nx);
      const k = Math.max(0, -Math.cos(th)), thick = k > 0.12 ? Math.max(0.42 * k, 1.4 / ry) : 0;
      if (rho > 1 || rho < 1 - thick) continue;
      const f = (1 - rho) / thick;
      g.px(x, y, f < 0.25 ? C.plum : f < 0.5 ? C.purple : f < 0.78 ? C.violet : C.white);
    }
  };
  reg('slash', 32, 16, (g) => {
    slash(g, 32, 16);
    g.outline();
  });
  reg('slash_evo', 40, 20, (g) => {
    slash(g, 40, 20);
    g.outline();
    // Glitch: Zeilen versetzt, Farbsäume
    const rows = [[3, 2], [4, 2], [9, 3], [14, -2], [15, -2]];
    for (const [y, dx] of rows) {
      const line = Array.from({ length: g.w }, (_, x) => g.get(x, y));
      for (let x = 0; x < g.w; x++) g.data[y * g.w + x] = 0;
      for (let x = 0; x < g.w; x++) if (line[x]) g.px(x + dx, y, line[x]);
    }
    recolor(g, (x, y, c) => {
      if (c === C.plum && (x * 3 + y * 7) % 11 === 0) return C.pink;
      if (c === C.purple && (x + y * 5) % 13 === 0) return C.neon;
      return c;
    });
    g.rect(2, 6, 2, 1, C.neon); g.rect(5, 13, 3, 1, C.pink); g.px(1, 9, C.pink); g.rect(36, 1, 2, 1, C.neon);
  });

  // Eisgranate und Frostfeld
  reg('proj_mortar', 8, 8, (g) => {
    pat(g, [
      '...EE...',
      '..dEe...',
      '.sssbb..',
      'siiisbb.',
      'siwisbb.',
      'sisssbb.',
      '.ssbbb..',
      '........',
    ]);
    g.outline();
  });
  reg('proj_mortar_evo', 10, 10, (g) => {
    pat(g, [
      '....EE....',
      '...dEe.w..',
      '..sssbbi..',
      '.siiisbbb.',
      'iiwwisbbb.',
      '.siwisbbbi',
      '.sisssbbb.',
      '..sssbbb..',
      '...i..i...',
      '..........',
    ]);
    g.outline();
  });
  reg('zone_frost', 32, 20, (g) => {
    g.ellipse(15.5, 10, 15, 8.5, C.navy);
    g.ellipse(15.5, 10, 12, 6.5, C.blue);
    g.dither(0, 0, 32, 20, C.navy, 0);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + 0.2, L = k % 2 ? 9 : 13;
      const ex = 15.5 + Math.cos(a) * L, ey = 10 + Math.sin(a) * L * 0.55;
      g.line(15.5, 10, ex, ey, C.ice);
      const mx = 15.5 + Math.cos(a) * L * 0.6, my = 10 + Math.sin(a) * L * 0.33;
      g.line(mx, my, mx + Math.cos(a + 0.9) * 2.5, my + Math.sin(a + 0.9) * 1.4, C.sky);
      g.line(mx, my, mx + Math.cos(a - 0.9) * 2.5, my + Math.sin(a - 0.9) * 1.4, C.sky);
      g.px(ex, ey, C.white);
    }
    g.ellipse(15.5, 10, 2.5, 1.5, C.ice);
    g.rect(15, 9, 2, 2, C.white);
  });

  // ───────────── Fusionen ─────────────
  reg('proj_plasmanet', 12, 12, (g) => {
    const pts = [[5.5, 0], [11, 5.5], [5.5, 11], [0, 5.5]];
    for (let i = 0; i < 4; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % 4];
      g.line(ax, ay, bx, by, C.sky);
      g.line(5.5, 5.5, ax, ay, C.ice);
    }
    g.circle(5.5, 5.5, 3, C.orange);
    g.circle(5.5, 5.5, 2, C.yellow);
    g.rect(5, 5, 2, 2, C.white);
    g.px(4, 4, C.cream);
    for (const [x, y] of pts) g.px(x, y, C.white);
  });
  reg('ring_thermo', 32, 32, (g) => {
    g.ring(15.5, 15.5, 15, C.red, 2);
    g.ring(15.5, 15.5, 13, C.orange, 1);
    recolor(g, (x, _y, c) => (x >= 16 ? (c === C.red ? C.sky : C.ice) : c));
    dashRing(g, 15.5, 15.5, 14, 10, 0.25, C.white, 0.05);
    recolor(g, (x, y, c) => (c === C.white && x < 16 && (x + y) % 2 ? C.yellow : c));
    const rng = artRng(99);
    for (let i = 0; i < 22; i++) {
      const a = rng() * Math.PI * 2, r = 10 + rng() * 2.5, x = 15.5 + Math.cos(a) * r;
      g.px(x, 15.5 + Math.sin(a) * r, x < 16 ? C.orange : C.ice);
    }
  });
  reg('beam_eclipse', 16, 8, (g) => {
    for (let x = 0; x < 16; x++) {
      if (x % 6 < 4) g.px(x, 0, C.yellow);
      g.px(x, 1, C.cream); g.px(x, 2, C.white); g.px(x, 3, C.white);
      g.px(x, 4, C.violet); g.px(x, 5, C.purple);
      g.px(x, 6, C.plum);
      if ((x + 3) % 6 < 4) g.px(x, 7, C.plum);
    }
    for (let x = 0; x < 16; x += 4) { g.px(x, 4, C.pink); g.px(x + 2, 3, C.cream); }
    g.px(5, 5, C.violet); g.px(13, 5, C.violet);
  });
  reg('proj_botnet', 10, 10, (g) => {
    pat(g, [
      '.qq....qq.',
      '..p....p..',
      '..pp..pp..',
      '...pvvp...',
      '..pvwwvp..',
      '..vwkkwv..',
      '..pvwwvp..',
      '...pvvp...',
      '..p.qq.p..',
      '.q......q.',
    ]);
  });

  // Datenstrang: blaue Datenkugel wie die Spiralkugeln des Endbosses, mit einem Bit im Kern
  reg('proj_strand', 8, 8, (g) => pat(g, [
    '..kkkk..',
    '.kbsssk.',
    'kbsiwsbk',
    'kbswisbk',
    'kbsiisbk',
    'kbbssbbk',
    '.knbbnk.',
    '..kkkk..',
  ]));
  reg('proj_strand_evo', 10, 10, (g) => pat(g, [
    '...kkkk...',
    '..kbsssk..',
    '.kbsiiisk.',
    'kbsiwwisbk',
    'kbsiwkisbk',
    'kbsiwkisbk',
    'kbssiiisbk',
    '.kbbsssbk.',
    '..knbbnk..',
    '...kkkk...',
  ]));
  // DNA-Helix: silberne Perle (menschlicher Strang)
  reg('proj_helix', 7, 7, (g) => pat(g, [
    '.kkkkk.',
    'kaEwEak',
    'kEwwEek',
    'kEwEEek',
    'kaEEeak',
    'kaaeedk',
    '.kkkkk.',
  ]));
  reg('proj_helix_evo', 9, 9, (g) => pat(g, [
    '..kkkkk..',
    '.kaEEEak.',
    'kaEwwEEak',
    'kEwwEEeek',
    'kEwEEEeek',
    'kaEEEeeak',
    'kaaEeedak',
    '.kaaddak.',
    '..kkkkk..',
  ]));
  // Möbiusschleife: Perlen der beiden Schienen, silbern (Mensch) und blau (Maschine)
  reg('proj_moebius_a', 9, 9, (g) => pat(g, [
    '..kkkkk..',
    '.kEwwwEk.',
    'kEwwwwEak',
    'kwwwwEEak',
    'kwwwEEeak',
    'kEwEEeeak',
    'kaEEeeadk',
    '.kaaaadk.',
    '..kkkkk..',
  ]));
  reg('proj_moebius_b', 9, 9, (g) => pat(g, [
    '..kkkkk..',
    '.ksiiisk.',
    'ksiwwisbk',
    'kiwwisbbk',
    'kiwisbbbk',
    'ksisbbbnk',
    'kbsbbbnnk',
    '.kbbnnnk.',
    '..kkkkk..',
  ]));

  // ───────────── Gegner-Geschosse (grell, dunkle Kontur) ─────────────
  reg('eproj_paper', 8, 6, (g) => pat(g, [
    'kkkkkkk.',
    'kwwwwwqk',
    'kwRRRwqk',
    'kwwwwwwk',
    'kwRRwwwk',
    'kkkkkkkk',
  ]));
  reg('eproj_toast', 8, 8, (g) => pat(g, [
    '.ry.ry..',
    'kyocyork',
    'kOSoySOk',
    'kSccccSk',
    'kSccOcSk',
    'kScOccSk',
    'kOSSSSOk',
    '.kkkkkk.',
  ]));
  reg('eproj_ice', 6, 6, (g) => pat(g, [
    'kkkkk.',
    'kwwiqk',
    'kwiiqk',
    'kiiqqk',
    'kqqqqk',
    '.kkkkk',
  ]));
  reg('eproj_orb', 8, 8, (g) => pat(g, [
    '..kkkk..',
    '.kqqqqk.',
    'kqwwqqRk',
    'kqwwqqRk',
    'kqqqqqRk',
    'kqqqqRRk',
    '.kRRRRk.',
    '..kkkk..',
  ]));
  reg('eproj_big', 12, 12, (g) => pat(g, [
    '.....kk.....',
    '...kkqqkk...',
    '..kqqqqqqk..',
    '.kqcwwqqqRk.',
    '.kqwwwqqqRk.',
    'kqqwwqqqqRRk',
    'kqqqqqqqqRRk',
    '.kqqqqqqRRk.',
    '.kRqqqqRRRk.',
    '..kRRRRRRk..',
    '...kkRRkk...',
    '.....kk.....',
  ]));
  reg('eproj_zap', 10, 4, (g) => pat(g, [
    'k.kkkkkkk.',
    '.krRrccwrk',
    'krRrccwwrk',
    '.kkkkkkkk.',
  ]));

  // ───────────── Effekte ─────────────
  reg('fx_spark', 4, 4, (g) => pat(g, [
    '.c..',
    'cwwc',
    '.wwc',
    '..c.',
  ]));
  reg('fx_shard_0', 5, 5, (g) => pat(g, [
    '...ww',
    '..wwa',
    '.wwa.',
    'wwa..',
    'a....',
  ]));
  reg('fx_shard_1', 5, 5, (g) => pat(g, [
    '..w..',
    '.wwa.',
    '.wwa.',
    '.wa..',
    '..a..',
  ]));
  reg('fx_shard_2', 5, 5, (g) => pat(g, [
    'ww...',
    'wwwa.',
    '.wwwa',
    '..wa.',
    '.....',
  ]));
  reg('fx_ring', 32, 32, (g) => g.ring(15.5, 15.5, 15, C.white, 1));
  reg('fx_disk', 32, 32, (g) => g.circle(15.5, 15.5, 15.5, C.white));
  reg('fx_white', 4, 4, (g) => g.rect(0, 0, 4, 4, C.white));

  // Explosion: Blitz → Feuerball → Rauchring → Funken
  const lobed = (a: number, k: number) => 1 + 0.12 * Math.sin(5 * a + k) + 0.07 * Math.sin(3 * a + 2 * k);
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const thr = (x: number, y: number) => (bayer[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
  regExplo('fx_explo_0', 32, 32, (g) => {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + 0.39, L = k % 2 ? 10 : 15;
      g.line(15.5, 15.5, 15.5 + Math.cos(a) * L, 15.5 + Math.sin(a) * L, k % 2 ? C.yellow : C.cream);
    }
    g.circle(15.5, 15.5, 8, C.yellow);
    g.circle(15.5, 15.5, 6.5, C.cream);
    g.circle(15.5, 15.5, 5, C.white);
    g.line(15.5, 1, 15.5, 30, C.white); g.line(1, 15.5, 30, 15.5, C.white);
  });
  regExplo('fx_explo_1', 32, 32, (g) => {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const dx = x - 15.5, dy = y - 15.5, a = Math.atan2(dy, dx);
      const d = Math.hypot(dx, dy) / (12.5 * lobed(a, 1)) + (thr(x, y) - 0.5) * 0.12;
      if (d > 1.05) continue;
      g.px(x, y, d < 0.22 ? C.white : d < 0.42 ? C.cream : d < 0.62 ? C.yellow : d < 0.8 ? C.orange : d < 0.95 ? C.red : C.crimson);
    }
  });
  regExplo('fx_explo_2', 32, 32, (g) => {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const dx = x - 15.5, dy = y - 15.5, a = Math.atan2(dy, dx);
      const d = Math.hypot(dx, dy) / (14 * lobed(a, 2.5));
      const t = thr(x, y);
      if (d > 1 || d < 0.62) continue;
      const m = 1 - Math.abs(d - 0.82) / 0.2;
      if (m < t * 0.8) continue;
      g.px(x, y, d < 0.7 ? (t < 0.3 ? C.orange : C.red) : d < 0.78 ? C.mauve : d < 0.9 ? C.slate : C.dusk);
    }
    for (const [x, y] of [[12, 9], [20, 20], [9, 19], [22, 11]] as const) g.px(x, y, C.grey);
  });
  regExplo('fx_explo_3', 32, 32, (g) => {
    const rng = artRng(321);
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2 + rng() * 0.3, r0 = 10 + rng() * 3, r1 = r0 + 2 + rng() * 2;
      g.line(15.5 + Math.cos(a) * r0, 15.5 + Math.sin(a) * r0, 15.5 + Math.cos(a) * r1, 15.5 + Math.sin(a) * r1, C.orange);
      g.px(15.5 + Math.cos(a) * (r1 + 0.6), 15.5 + Math.sin(a) * (r1 + 0.6), C.yellow);
    }
    for (let i = 0; i < 10; i++) {
      const a = rng() * Math.PI * 2, r = 4 + rng() * 6;
      g.px(15.5 + Math.cos(a) * r, 15.5 + Math.sin(a) * r, i % 3 ? C.slate : C.dusk);
    }
    for (let i = 0; i < 6; i++) {
      const a = rng() * Math.PI * 2, r = 7 + rng() * 6;
      g.px(15.5 + Math.cos(a) * r, 15.5 + Math.sin(a) * r, C.cream);
    }
  });
  reg('fx_shadow', 16, 6, (g) => {
    g.ellipse(7.5, 2.5, 7.5, 2.5, C.night);
    g.ellipse(7.5, 2.5, 5.5, 1.6, C.ink);
  });
  reg('fx_hit', 8, 8, (g) => pat(g, [
    '...w....',
    '.w.w..w.',
    '..www...',
    'wwwwwww.',
    '..www...',
    '.w.w.w..',
    '...w....',
    '........',
  ]));
  reg('fx_arrow', 12, 12, (g) => {
    pat(g, [
      '....y.....',
      '....yy....',
      '....cyy...',
      'yyyycyyy..',
      'ycccccyyy.',
      'yyyyyyyyyO',
      'yOOOOyyyO.',
      '....yyyO..',
      '....yyO...',
      '....yO....',
    ], 1, 1);
    g.outline();
  });
  reg('fx_target', 16, 16, (g) => {
    g.ring(7.5, 7.5, 6, C.red, 1);
    for (const [x, y, w, h] of [[7, 0, 2, 5], [7, 11, 2, 5], [0, 7, 5, 2], [11, 7, 5, 2]] as const) g.rect(x, y, w, h, C.red);
    g.rect(7, 7, 2, 2, C.cream);
    g.rect(7, 0, 2, 1, C.crimson); g.rect(7, 15, 2, 1, C.crimson); g.rect(0, 7, 1, 2, C.crimson); g.rect(15, 7, 1, 2, C.crimson);
  });
  reg('fx_smoke_0', 8, 8, (g) => {
    g.circle(3, 4.5, 2.6, C.slate);
    g.circle(5, 3.5, 2.4, C.mauve);
    g.circle(4, 5, 2, C.slate);
    g.circle(4.5, 3, 1.2, C.grey);
  });
  reg('fx_smoke_1', 8, 8, (g) => {
    g.circle(2.5, 4.5, 2, C.dusk);
    g.circle(5, 3, 2.2, C.slate);
    g.dither(0, 0, 8, 8, C.slate, C.dusk);
    g.px(5, 2, C.mauve); g.px(1, 6, 0); g.px(6, 5, C.dusk);
  });

  // ───────────── Sammelbares ─────────────
  // Chips als echte Bauteile: kleiner Logik-Chip mit grünem Kern (1), Speicher-Baustein mit blauem Die (2),
  // Prozessor mit Deckel, violettem Die-Glanz und goldenen Kontakten (3). Oben links eine Kante als Glanz.
  reg('gem_1', 8, 8, (g) => pat(g, [
    '..a..a..',
    '.kkkkkk.',
    'akuuzzka',
    '.kulmzk.',
    '.kzmgzk.',
    'akzzzxka',
    '.kkkkkk.',
    '..a..a..',
  ]));
  reg('gem_2', 10, 10, (g) => pat(g, [
    '...a..a...',
    '.kkkkkkkk.',
    '.kuzzzzzk.',
    'akzbiisxka',
    '.kzbisbxk.',
    '.kzbsbbxk.',
    'akznbbnxka',
    '.kxxxxxxk.',
    '.kkkkkkkk.',
    '...a..a...',
  ]));
  reg('gem_3', 12, 12, (g) => pat(g, [
    '..y.y..y.y..',
    '.kkkkkkkkkk.',
    'ykPppppppPky',
    '.kpkkkkkkpk.',
    'ykpkwEEekpky',
    '.kpkEvqekpk.',
    '.kpkEqvekpk.',
    'ykpkeeedkpky',
    '.kpkkkkkkpk.',
    'ykPppppppPky',
    '.kkkkkkkkkk.',
    '..y.y..y.y..',
  ]));
  reg('coin', 8, 8, (g) => pat(g, [
    '..kkkk..',
    '.kycyyk.',
    'kcOyyOyk',
    'kyyBByyk',
    'kyyBByOk',
    'kyOyyOOk',
    '.kOOOOk.',
    '..kkkk..',
  ]));
  reg('item_heal', 14, 14, (g) => {
    pat(g, [
      '....eEEe....',
      '..kkdeedkk..',
      '..kfggggfk..',
      '..kgmmmmgk..',
      '..kgmwwmgk..',
      '..kgmwwmgk..',
      '..kwwwwwwk..',
      '..kwwwwwwk..',
      '..kgmwwmgk..',
      '..kgmwwmgk..',
      '..kgggggfk..',
      '..kfgggffk..',
      '..kkkkkkkk..',
    ], 1, 0);
    g.outline();
    g.px(1, 4, C.lime); g.px(12, 9, C.lime); g.px(0, 10, C.mint);
  });
  reg('item_magnet', 14, 14, (g) => {
    pat(g, [
      '...kkkkkk...',
      '..kRrrrrRk..',
      '.kRrrkkrrRk.',
      'kRrrk..krrRk',
      'kRrk....krRk',
      'kRrk....krRk',
      'kRrk....krRk',
      'kRrk....krRk',
      'kEEk....kEEk',
      'kwEk....kwEk',
      'kEek....kEek',
      '.kk......kk.',
    ], 1, 0);
    g.px(4, 3, C.orange); g.px(3, 4, C.orange);
    for (const [x, y, c] of [[6, 7, C.sky], [7, 9, C.neon], [6, 11, C.ice], [8, 6, C.neon], [7, 12, C.sky], [1, 13, C.neon], [12, 13, C.sky]] as const) g.px(x, y, c);
  });
  reg('item_bomb', 14, 14, (g) => {
    g.circle(6.5, 8, 5, C.slate);
    g.rect(5, 1, 3, 3, C.steel);
    g.shade();
    floppy(g, 4, 6, 5, C.blue, C.white);
    g.outline();
    pat(g, [
      '.y.c',
      'yoy.',
      '.oy.',
      '.k..',
    ], 8, 0);
    g.px(9, 3, C.ink);
  });
  reg('item_freeze', 14, 14, (g) => {
    pat(g, [
      'kkkkkkkkkkk',
      'kEEEEEEEEEk',
      'kkkkkkkkkkk',
      '.kiwwwiisk.',
      '..kiwwisk..',
      '...kiwsk...',
      '....kwk....',
      '...kiwik...',
      '..kiisisk..',
      '.kisswwssk.',
      'kkkkkkkkkkk',
      'kEEEEEEEEEk',
      'kkkkkkkkkkk',
    ], 1, 0);
    g.px(1, 13, C.ice); g.px(12, 13, C.white); g.px(0, 12, C.ice); g.px(13, 2, C.ice); g.px(12, 0, C.white);
  });
  reg('item_gold', 14, 14, (g) => {
    pat(g, [
      '...kkk..kkk.',
      '..kcyykkyyOk',
      '..kyOOkyOOyk',
      '.kkkkkkkkkkk',
      'kBOOOOOOOOBk',
      'kOSSSSSSSSOk',
      'kOOOOOOkkkkk',
      'kBBBBBBkyycy',
      'kOOOOOOkyOOk',
      'kBBBBBBkkkkk',
      'kOOOOOOOOOBk',
      'kBBBBBBBBBBk',
      '.kkkkkkkkkk.',
    ], 1, 1);
  });

  // Tech-Truhe: geschlossen, dann Deckel schrittweise offen
  const chest = (g: Pix, open: number) => {
    const by = 8;
    // Lichtstrahlen aus dem Spalt
    if (open >= 2) {
      for (let k = 0; k < 5; k++) {
        const x0 = 4 + k * 3, x1 = 2 + k * 4;
        g.line(x0, by - 1, x1, open === 3 ? 0 : 3, k % 2 ? C.cream : C.yellow);
      }
    }
    // Korpus
    g.rect(1, by, 18, 9, C.steel);
    g.rect(1, by + 2, 18, 1, C.steelD);
    g.rect(1, by + 7, 18, 1, C.steelD);
    g.rect(3, by + 3, 1, 4, C.neon); g.rect(16, by + 3, 1, 4, C.neon);
    // Deckel
    const lift = [0, 2, 3, 5][open];
    if (open < 3) {
      const ly = by - 5 - lift;
      g.rect(1, ly, 18, 5, C.steel);
      g.rect(2, ly - 1, 16, 1, C.steel);
      g.rect(1, ly + 3, 18, 1, C.steelD);
      g.rect(3, ly + 1, 14, 1, C.neon);
      if (lift) g.rect(2, ly + 5, 16, lift, open === 1 ? C.yellow : C.cream);
      if (open === 2) g.rect(3, ly + 6, 14, 1, C.white);
    } else {
      g.rect(1, 0, 18, 3, C.steelD);
      g.rect(2, 1, 16, 1, C.steel);
      g.rect(2, by - 2, 16, 2, C.white);
      g.rect(4, 4, 12, 2, C.cream);
    }
    // Kristallschloss
    const lx = 9, ly2 = by + 1;
    pat(g, ['.N.', 'NiN', 'NwN', '.N.'], lx, ly2);
    g.shade();
    if (open === 3) { g.rect(2, by - 2, 16, 2, C.white); g.rect(3, by, 14, 1, C.cream); }
    g.outline();
  };
  for (let i = 0; i < 4; i++) reg(`chest_${i}`, 20, 18, (g) => chest(g, i));

  reg('relic_base', 16, 16, (g) => {
    // Aura: senkrechte Lichtfäden
    for (const [x, top, c] of [[3, 4, C.neon], [6, 1, C.ice], [9, 2, C.neon], [12, 5, C.ice]] as const)
      for (let y = top; y < 11; y++) if ((y + x) % 3 !== 0) g.px(x, y, c);
    g.ellipse(7.5, 12, 7, 2.6, C.steelD);
    g.ellipse(7.5, 11, 7, 2.4, C.steel);
    g.ellipse(7.5, 10.6, 5.5, 1.6, C.neon);
    g.ellipse(7.5, 10.6, 4, 1, C.ice);
    g.rect(6, 10, 4, 1, C.white);
    g.px(0, 12, C.neon); g.px(15, 12, C.neon); g.px(7, 15, C.neon);
  });
}
