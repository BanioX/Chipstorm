import { Pix, artRng, type Reg } from './pix';
import { C } from './palette';

/**
 * Spielfiguren: kleine Wächter-Programme, 24×24, Blick nach rechts.
 * Ablauf je Bild: Grundformen → shade() → Details (Gesicht, LEDs) → outline().
 * Frames 0..3: 0 und 2 Schritt (Beine gespreizt), 1 und 3 Mitte (Körper 1 px tiefer).
 */

const GROUND = 21;
const bobOf = (f: number) => (f % 2 === 1 ? 1 : 0);

/** Zwei Beine von der Hüfte (hy) bis zum Boden. near = vorderes (helles), far = hinteres Bein. */
function legs(g: Pix, cx: number, hy: number, f: number, near: number, far: number, w = 2, s = 1, toe = true): void {
  const off = f === 0 ? s : f === 2 ? -s : 0;
  const leg = (dx: number, c: number) => {
    const top = hy, h = GROUND - top;
    for (let j = 0; j <= h; j++) {
      const x = Math.round(cx + (dx * j) / Math.max(1, h));
      g.rect(x, top + j, w, 1, c);
    }
    if (toe) g.px(Math.round(cx + dx) + w, GROUND, c);
  };
  leg(-off - (f % 2 ? 1 : 0), far);
  leg(off, near);
}

/** Bild fertig machen: Schattieren, Details, Kontur */
function finish(g: Pix, details: () => void): void {
  g.shade();
  details();
  g.outline();
}

/** Bit: Assistenz-Roboter mit rundem Bildschirm-Kopf */
function bit(g: Pix, f: number): void {
  const b = bobOf(f);
  legs(g, 11, 18 + b, f, C.steel, C.steelD);
  // Arme schwingen gegengleich
  const sw = f === 0 ? -1 : f === 2 ? 1 : 0;
  g.line(10, 15 + b, 9 - sw, 18 + b, C.steelD);
  g.rect(10, 14 + b, 5, 5, C.steel);
  g.line(14, 15 + b, 15 + sw, 18 + b, C.steelL);
  // Kopf: runder Monitor mit Ohr-Bolzen
  g.ellipse(12, 8 + b, 6, 5.5, C.steelL);
  g.rect(5, 7 + b, 1, 3, C.steel);
  g.line(10, 3 + b, 9, 2 + b, C.steel);
  finish(g, () => {
    g.ellipse(13, 8 + b, 4, 3.5, C.night);
    g.rect(13, 6 + b, 1, 2, C.neon).rect(16, 6 + b, 1, 2, C.neon);
    g.px(12, 9 + b, C.neon).line(13, 10 + b, 15, 10 + b, C.neon).px(16, 9 + b, C.neon);
    g.px(10, 6 + b, C.dusk);
    g.px(9, 2 + b, f % 2 ? C.ice : C.neon);
    g.px(12, 16 + b, C.neon).px(13, 16 + b, f % 2 ? C.sky : C.neon);
  });
}

/** Bollwerk: Firewall-Daemon, Ziegelpanzer, großer Schild */
function bulwark(g: Pix, f: number): void {
  const b = bobOf(f);
  legs(g, 8, 18 + b, f, C.steel, C.steelD, 3, 1);
  // Rumpf
  g.rect(4, 8 + b, 12, 11, C.crimson);
  g.rect(5, 7 + b, 10, 1, C.crimson);
  // Helm
  g.rect(6, 3 + b, 8, 5, C.steel);
  g.rect(7, 2 + b, 6, 1, C.steel);
  // Schulterplatte
  g.ellipse(6, 9 + b, 3, 2, C.red);
  // Schild vorn
  g.poly([15, 5 + b, 21, 6 + b, 21, 15 + b, 18, 20 + b, 15, 18 + b], C.steel);
  finish(g, () => {
    // Visier
    g.line(9, 5 + b, 13, 5 + b, C.orange).px(12, 5 + b, C.yellow).px(13, 5 + b, C.cream);
    // Ziegelfugen
    for (const y of [10, 13]) g.line(5, y + b, 14, y + b, C.wine);
    for (const [x, y] of [[8, 11], [12, 11], [6, 8], [10, 8], [14, 8]]) g.px(x, y + b, C.wine);
    // Lüftungsschlitze
    for (const y of [15, 17]) {
      g.line(5, y + b, 12, y + b, C.orange);
      g.px(7 + ((f + y) % 3) * 2, y + b, C.yellow);
    }
    // Schild: Rand und Kristall
    g.line(16, 6 + b, 16, 17 + b, C.steelL).line(16, 6 + b, 20, 7 + b, C.steelL);
    g.poly([18, 9 + b, 20, 11 + b, 18, 14 + b, 16, 11 + b], C.blue);
    g.px(18, 10 + b, C.neon).px(17, 11 + b, C.neon).px(18, 11 + b, C.ice).px(19, 11 + b, C.neon).px(18, 12 + b, C.neon);
  });
}

/** Prisma: zerbrechliche Kristall-Gestalt */
function prisma(g: Pix, f: number): void {
  const b = bobOf(f);
  legs(g, 11, 17 + b, f, C.violet, C.purple, 1, 2, false);
  // Körper: umgedrehtes Prisma
  g.poly([8, 11 + b, 17, 11 + b, 12, 19 + b], C.purple);
  // Arm als Splitter
  g.line(15, 12 + b, 18, 15 + b - (f === 2 ? 1 : 0), C.violet);
  // Kopf: Raute aus Facetten
  g.poly([12, 2 + b, 18, 6 + b, 12, 11 + b, 7, 6 + b], C.violet);
  finish(g, () => {
    g.poly([12, 2 + b, 12, 6 + b, 7, 6 + b], C.ice);
    g.poly([12, 2 + b, 18, 6 + b, 12, 6 + b], C.pink);
    g.poly([7, 6 + b, 12, 6 + b, 12, 11 + b], C.purple);
    g.line(12, 3 + b, 12, 10 + b, C.white);
    g.px(14, 7 + b, C.white).px(16, 7 + b, C.white);
    g.line(10, 11 + b, 12, 16 + b, C.violet);
    g.px(12, 13 + b, C.ice).px(13, 12 + b, C.pink);
    g.px(18, 15 + b - (f === 2 ? 1 : 0), C.ice);
  });
  // schwebende Lichtsplitter, je Frame anders (ohne Kontur, damit sie leuchten)
  const shards: [number, number][][] = [[[4, 3], [20, 2]], [[3, 5], [21, 3]], [[4, 7], [20, 4]], [[5, 4], [21, 1]]];
  for (const [x, y] of shards[f]) g.px(x, y, C.ice);
  g.px(shards[(f + 2) % 4][0][0] - 1, 13, C.pink);
}

/** Nanna: rundliche Mutter-Bot, schwebende Naniten */
function nanna(g: Pix, f: number): void {
  const b = bobOf(f), h = 1 + b;
  legs(g, 10, 19 + b, f, C.green, C.forest, 3, 1);
  g.ellipse(11.5, 14 + b, 7, 5, C.green);
  g.ellipse(13, 8 + h, 5, 4, C.green);
  // Ärmchen
  g.ellipse(17.5, 14 + b - (f === 0 ? 1 : 0), 1.5, 1, C.green);
  finish(g, () => {
    // Schürze/Bauchklappe
    g.ellipse(13, 15 + b, 4, 3, C.mint);
    g.px(13, 15 + b, C.neon).px(14, 15 + b, C.neon).px(13, 14 + b, C.lime);
    // Halsring
    g.line(8, 12 + b, 16, 12 + b, C.forest);
    // Gesicht: helle Maske, freundliche Bogen-Augen, Bäckchen
    g.ellipse(14.5, 8 + h, 3.5, 2.5, C.cream);
    g.px(13, 8 + h, C.ink).px(14, 7 + h, C.ink).px(15, 8 + h, C.ink);
    g.px(17, 7 + h, C.ink).px(18, 8 + h, C.ink);
    g.px(12, 9 + h, C.pink).px(17, 10 + h, C.pink).px(15, 10 + h, C.ochre);
  });
  // Dutt-Antenne: Kugel auf kurzem Stiel, eigene Kontur
  const d = new Pix(24, 24);
  d.px(12, 4 + h, C.forest);
  d.rect(10, 2 + h, 3, 2, C.mint).px(10, 2 + h, C.lime);
  d.px(11, 2 + h, f % 2 ? C.neon : C.lime);
  d.outline();
  g.blit(d, 0, 0);
  // Naniten kreisen
  for (let k = 0; k < 3; k++) {
    const a = (f / 4) * Math.PI * 2 + (k * Math.PI * 2) / 3;
    const x = Math.round(12 + Math.cos(a) * 10), y = Math.round(11 + Math.sin(a) * 5);
    if (g.get(x, y) === 0) g.px(x, y, k === 0 ? C.neon : C.lime);
  }
}

/** Volta: Spulen-Körper aus Kupfer, Blitz-Haare */
function volta(g: Pix, f: number): void {
  const b = bobOf(f);
  legs(g, 11, 18 + b, f, C.steel, C.steelD);
  // Spule
  g.rect(8, 11 + b, 9, 8, C.ochre);
  g.rect(9, 10 + b, 7, 1, C.steel).rect(9, 18 + b, 7, 1, C.steel);
  // Kopf
  g.ellipse(12.5, 7 + b, 4, 3.5, C.steelL);
  // Blitz-Haare nach hinten gestrichen
  g.poly([8, 6 + b, 4, 2 + b, 10, 4 + b, 9, 2 + b, 13, 4 + b, 15, 2 + b, 16, 5 + b, 13, 5 + b], C.yellow);
  // Arm mit Pol
  g.line(16, 12 + b, 19, 11 + b - (f === 0 ? 1 : 0), C.steel);
  finish(g, () => {
    for (let y = 12; y < 18; y += 2) g.line(9, y + b, 15, y + b, C.sand);
    g.line(13, 11 + b, 13, 17 + b, C.brown);
    g.line(7, 3 + b, 9, 4 + b, C.sky).px(11, 3 + b, C.sky).px(14, 3 + b, C.ice);
    g.px(12, 3 + b, C.cream);
    g.rect(13, 7 + b, 1, 2, C.sky).rect(15, 7 + b, 1, 2, C.sky);
    g.px(14, 9 + b, C.dusk);
  });
  // Funken je Frame
  const r = artRng(11 + f * 7);
  for (let k = 0; k < 3; k++) {
    const x = 18 + Math.floor(r() * 4), y = 7 + Math.floor(r() * 8);
    if (g.get(x, y) === 0) g.px(x, y, k % 2 ? C.cream : C.yellow);
  }
  const sx = 4 + (f % 2) * 2, sy = 12 + f;
  if (g.get(sx, sy) === 0) g.px(sx, sy, C.ice);
}

/** Jackpot: Würfel-Kopf, Anzug mit Fliege, Münze */
function jackpot(g: Pix, f: number): void {
  const b = bobOf(f);
  legs(g, 10, 18 + b, f, C.dusk, C.night);
  // Anzug
  g.rect(8, 12 + b, 8, 7, C.red);
  // Arm mit Münze
  g.line(15, 13 + b, 18, 15 + b, C.red);
  // Würfel
  g.rect(6, 2 + b, 10, 10, C.white);
  g.rect(16, 3 + b, 2, 8, C.grey);
  g.px(6, 2 + b, 0).px(15, 2 + b, 0).px(6, 11 + b, 0).px(15, 11 + b, 0);
  finish(g, () => {
    // Augen-Punkte (Fünf), die oberen zwei sind die Augen
    for (const [x, y] of [[7, 3], [13, 3], [10, 6], [7, 9], [13, 9]]) g.rect(x, y + b, 2, 2, C.night);
    g.px(14, 3 + b, C.slate).px(8, 3 + b, C.slate);
    g.px(17, 6 + b, C.night);
    // Hemd, Fliege, goldene Knöpfe
    g.poly([10, 12 + b, 14, 12 + b, 12, 16 + b], C.white);
    g.px(11, 12 + b, C.yellow).px(13, 12 + b, C.yellow).px(12, 13 + b, C.orange).px(10, 13 + b, C.yellow).px(14, 13 + b, C.yellow);
    g.px(12, 17 + b, C.yellow);
    g.line(8, 18 + b, 15, 18 + b, C.crimson);
  });
  // Münze dreht sich und blitzt
  const cx = 19, cy = 15 + b;
  const wds = [1.5, 1, 0.3, 1];
  g.ellipse(cx, cy, wds[f], 1.5, C.yellow);
  if (f !== 2) g.px(cx, cy, C.ochre);
  g.outline();
  if (f === 0) g.px(cx - 1, cy - 1, C.cream).px(21, 12 + b, C.cream);
  if (f === 3) g.px(cx, cy - 1, C.cream);
}

/** Kelvin: runder Kühlschrank-Roboter mit Frost-Lüfter */
function kelvin(g: Pix, f: number): void {
  const b = bobOf(f);
  legs(g, 10, 19 + b, f, C.steel, C.steelD);
  g.rect(6, 4 + b, 12, 15, C.white);
  for (const [x, y] of [[6, 4], [17, 4], [6, 18], [17, 18]]) g.px(x, y + b, 0);
  // Eiskristall oben
  g.poly([7, 4 + b, 9, 1 + b, 10, 4 + b], C.ice);
  g.poly([10, 4 + b, 12, 2 + b, 13, 4 + b], C.sky);
  finish(g, () => {
    g.line(7, 9 + b, 16, 9 + b, C.grey);
    g.line(17, 11 + b, 17, 15 + b, C.steel);
    // Gesicht auf der Gefrierklappe
    g.rect(10, 5 + b, 7, 3, C.navy);
    g.px(12, 6 + b, C.ice).px(15, 6 + b, C.ice);
    // Frost-Lüfter, dreht je Frame
    g.circle(11.5, 13.5 + b, 3, C.blue);
    const blades = f % 2 === 0
      ? [[11, 11], [12, 11], [11, 16], [12, 16], [9, 13], [9, 14], [14, 13], [14, 14]]
      : [[10, 12], [13, 12], [10, 15], [13, 15], [9, 12], [14, 15], [10, 11], [13, 16]];
    for (const [x, y] of blades) g.px(x + (f >= 2 ? 0 : 0), y + b, C.sky);
    g.rect(11, 13 + b, 2, 2, f % 2 ? C.white : C.ice);
    g.px(9, 2 + b, C.white).px(9, 3 + b, C.neon);
  });
}

/** Nox: Schatten-Programm im Kapuzenumhang, glitchiger Saum */
function nox(g: Pix, f: number): void {
  const fl = [0, -1, 0, 1][f];
  const y0 = 1 + fl;
  // Umhang
  g.poly([7, 8 + y0, 16, 8 + y0, 20, 19 + y0, 4, 19 + y0], C.purple);
  // Kapuze mit Zipfel nach hinten
  g.ellipse(12, 7 + y0, 5, 5, C.purple);
  g.poly([8, 4 + y0, 3, 2 + y0, 9, 9 + y0], C.purple);
  // Klauen-Hand vorn
  g.rect(18, 12 + y0, 2, 2, C.plum);
  finish(g, () => {
    // Faltenwurf
    g.line(9, 11 + y0, 7, 19 + y0, C.plum).line(12, 12 + y0, 12, 19 + y0, C.plum);
    g.line(15, 11 + y0, 17, 18 + y0, C.violet);
    // Gesicht im Dunkeln
    g.ellipse(14, 7 + y0, 3, 2.5, C.ink);
    const blink = f === 3;
    if (!blink) g.px(13, 7 + y0, C.pink).px(16, 7 + y0, C.pink);
    else g.px(13, 7 + y0, C.purple).px(16, 7 + y0, C.purple);
    g.px(19, 12 + y0, C.pink);
  });
  // Glitch-Saum: Spalten-Stücke versetzt
  const r = artRng(31 + f * 13);
  const by = 19 + y0;
  for (let x = 4; x <= 20; x++) {
    const v = r();
    if (v < 0.25) { g.px(x, by, C.plum); g.px(x, by + 1, C.ink); }
    else if (v < 0.35) { g.px(x, by, 0); g.px(x, by - 1, C.ink); g.px(x, by - 2, C.plum); }
  }
  const gx = 5 + Math.floor(r() * 12), gy = 14 + y0 + Math.floor(r() * 4);
  for (let i = 0; i < 3; i++) g.px(gx + i + 2, gy, g.get(gx + i, gy) ? C.pink : 0);
  g.px(gx + 6, gy, f % 2 ? C.neon : C.pink);
}

const CHARS: Record<string, (g: Pix, f: number) => void> = { bit, bulwark, prisma, nanna, volta, jackpot, kelvin, nox };

/**
 * Vier Frames registrieren. Alle Frames werden einmal vorgezeichnet; ragt die gemeinsame Fläche an einen Rand,
 * wird jedes Frame um denselben Betrag nach innen geschoben (1 px Rand, kein Zittern zwischen Frames).
 */
export function regAnim(reg: Reg, key: string, w: number, h: number, draw: (g: Pix, f: number) => void): void {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let f = 0; f < 4; f++) {
    const p = new Pix(w, h);
    draw(p, f);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
      if (p.get(x, y)) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  }
  const fit = (a: number, b: number, n: number) => (a < 1 ? 1 - a : b > n - 2 ? n - 2 - b : 0);
  const dx = fit(x0, x1, w), dy = fit(y0, y1, h);
  for (let f = 0; f < 4; f++)
    reg(`${key}_${f}`, w, h, (g) => { draw(g, f); if (dx || dy) g.shift(dx, dy); });
}

export function artCharacters(reg: Reg): void {
  for (const [id, draw] of Object.entries(CHARS)) regAnim(reg, `char_${id}`, 24, 24, draw);
}
