/**
 * Prozeduraler Chiptune/Synthwave-Sequencer.
 *
 * Jeder Track wird einmal deterministisch aus seinem Seed komponiert (Akkordfolge je Abschnitt,
 * Motiv mit Wiederholung und Variation, Gegenstimme, Arpeggio, Bass-Figur) und dann in einer
 * Schleife gespielt. Ein Lookahead-Scheduler plant Sechzehntel über ctx.currentTime voraus.
 * Die Intensität wird je Takt übernommen und blendet Spuren über Bus-Gains weich ein und aus.
 */
import type { Track } from './api';
import { mtof, type Synth, type Wave } from './synth';

// ---------------------------------------------------------------- Zufall (deterministisch)

type Rng = () => number;

function rngOf(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wpick<T>(r: Rng, items: readonly (readonly [T, number])[]): T {
  let sum = 0;
  for (const it of items) sum += it[1];
  let x = r() * sum;
  for (const it of items) {
    x -= it[1];
    if (x <= 0) return it[0];
  }
  return items[items.length - 1][0];
}

const mod = (a: number, n: number): number => ((a % n) + n) % n;
const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (a: number, b: number, x: number): number => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// ---------------------------------------------------------------- Tonleitern

const AEOL = [0, 2, 3, 5, 7, 8, 10];
const DOR = [0, 2, 3, 5, 7, 9, 10];
const PHRY = [0, 1, 3, 5, 7, 8, 10];
const LYD = [0, 2, 4, 6, 7, 9, 11];
const WHOLE = [0, 2, 4, 6, 8, 10];
const HARM = [0, 2, 3, 5, 7, 8, 11];
const ION = [0, 2, 4, 5, 7, 9, 11];

/** Stufe d (beliebig, auch negativ/über der Oktave) der Tonleiter über root als MIDI */
function dm(root: number, sc: readonly number[], d: number): number {
  const L = sc.length;
  return root + sc[mod(d, L)] + 12 * Math.floor(d / L);
}

/** Vermindert? (nur bei siebenstufigen Leitern meiden) */
function isDim(sc: readonly number[], c: number): boolean {
  if (sc.length !== 7) return false;
  return dm(0, sc, c + 4) - dm(0, sc, c) === 6;
}

function nearestChordTone(c: number, d: number, L: number): number {
  let best = c;
  let bd = 1e9;
  for (let k = -3; k <= 4; k++) {
    for (const o of [0, 2, 4]) {
      const x = c + o + k * L;
      const dd = Math.abs(x - d);
      if (dd < bd || (dd === bd && x < best)) { bd = dd; best = x; }
    }
  }
  return best;
}

function nearestRoot(c: number, d: number, L: number): number {
  let best = c;
  for (let k = -3; k <= 4; k++) {
    const x = c + k * L;
    if (Math.abs(x - d) < Math.abs(best - d)) best = x;
  }
  return best;
}

// ---------------------------------------------------------------- Stile

type BassStyle = 'pulse8' | 'drive16' | 'gallop' | 'float' | 'synco' | 'long' | 'hold';
type DrumStyle = 'four' | 'half' | 'break' | 'boss' | 'soft';

/** [Schritt, Länge, Ton] Ton: 0 Grundton, 1 Oktave, 2 Quinte */
const BASS: Record<BassStyle, readonly (readonly [number, number, number])[]> = {
  pulse8: [[0, 2, 0], [2, 2, 0], [4, 2, 1], [6, 2, 0], [8, 2, 0], [10, 2, 0], [12, 2, 1], [14, 2, 2]],
  drive16: Array.from({ length: 16 }, (_, i) => [i, 1, i % 8 === 6 ? 1 : i % 8 === 7 ? 2 : 0] as const),
  gallop: [[0, 1, 0], [2, 1, 0], [3, 1, 0], [4, 1, 1], [6, 1, 0], [7, 1, 0], [8, 1, 0], [10, 1, 0], [11, 1, 0], [12, 1, 1], [14, 1, 2], [15, 1, 0]],
  float: [[0, 8, 0], [8, 4, 2], [12, 4, 1]],
  synco: [[0, 3, 0], [3, 3, 1], [6, 2, 2], [8, 3, 0], [11, 3, 1], [14, 2, 0]],
  long: [[0, 8, 0], [8, 8, 2]],
  hold: [[0, 16, 0]],
};

interface DrumPat { k: boolean[]; s: boolean[]; hl: boolean[]; hf: boolean[]; kd: boolean[]; sd: boolean[] }
const pat = (x: string): boolean[] => Array.from({ length: 16 }, (_, i) => x[i] === 'x');
const drum = (k: string, s: string, hl: string, hf: string, kd: string, sd: string): DrumPat =>
  ({ k: pat(k), s: pat(s), hl: pat(hl), hf: pat(hf), kd: pat(kd), sd: pat(sd) });

const DRUMS: Record<DrumStyle, DrumPat> = {
  four: drum('x...x...x...x...', '....x.......x...', '..x...x...x...x.', 'x.x.x.x.x.x.x.x.', '..........x...x.', '............x.xx'),
  half: drum('x.........x.....', '........x.......', '....x.......x...', '..x...x...x...x.', '......x.......x.', '.............x.x'),
  break: drum('x.....x...x.....', '....x.......x..x', 'x...x...x...x...', 'x.x.x.xxx.x.x.x.', '...x.......x....', '..........x.x.xx'),
  boss: drum('x...x...x...x...', '....x..x....x...', 'x.x.x.x.x.x.x.x.', 'xxxxxxxxxxxxxxxx', '..x.......x...x.', '..........xxxxxx'),
  soft: drum('x.......x.......', '................', '..x...x...x...x.', 'x.x.x.x.x.x.x.x.', '................', '................'),
};

// ---------------------------------------------------------------- Track-Definitionen

export interface Layers { bass: number; pad: number; hat: number; drums: number; lead: number; arp: number; counter: number; dense: number }
type Bus = Exclude<keyof Layers, 'dense'>;
const BUSES: readonly Bus[] = ['bass', 'pad', 'hat', 'drums', 'lead', 'arp', 'counter'];

const L0: Layers = { bass: 0, pad: 0, hat: 0, drums: 0, lead: 0, arp: 0, counter: 0, dense: 0 };

interface Def {
  seed: number;
  bpm: number;
  /** MIDI-Grundton (Pad-Lage), Lead eine Oktave höher, Bass eine tiefer */
  root: number;
  scale: readonly number[];
  scaleB?: readonly number[];
  bars: number;
  form: string;
  /** rhythmische Dichte der Melodie 0..1 */
  density: number;
  lead: Wave;
  leadVol: number;
  glide?: boolean;
  bass: BassStyle;
  bassWave: Wave;
  bassVol: number;
  dist?: number;
  drums: DrumStyle;
  pad: Wave;
  padCut: number;
  arp: Wave;
  /** Arpeggio: 1 = Sechzehntel, 2 = Achtel */
  arpRate: 1 | 2;
  echo: number;
  fb: number;
  swing?: number;
  /** Intensität steuert Spuren und Tempo */
  stage: boolean;
  fixed?: Layers;
  intro?: 'fanfare' | 'lament';
  introLay?: Layers;
  vol: number;
}

const DEFS: Record<Exclude<Track, 'none'>, Def> = {
  title: {
    seed: 0x51c0a7, bpm: 96, root: 57, scale: AEOL, bars: 4, form: 'AABA', density: 0.1,
    lead: 'triangle', leadVol: 0.12, bass: 'long', bassWave: 'triangle', bassVol: 0.18,
    drums: 'soft', pad: 'sawtooth', padCut: 900, arp: 'p125', arpRate: 2, echo: 0.35, fb: 0.45,
    stage: false, fixed: { bass: 0.8, pad: 1, hat: 0.5, drums: 0, lead: 0.9, arp: 0.55, counter: 0.5, dense: 0 }, vol: 0.85,
  },
  hall: {
    seed: 0x4a11c0de, bpm: 118, root: 52, scale: AEOL, bars: 4, form: 'AABA', density: 0.5,
    lead: 'p25', leadVol: 0.07, bass: 'pulse8', bassWave: 'triangle', bassVol: 0.2,
    drums: 'four', pad: 'sawtooth', padCut: 1100, arp: 'p125', arpRate: 1, echo: 0.18, fb: 0.3,
    stage: true, vol: 0.8,
  },
  cooling: {
    seed: 0xc0011e, bpm: 104, root: 50, scale: DOR, bars: 4, form: 'AABB', density: 0.3,
    lead: 'triangle', leadVol: 0.12, bass: 'float', bassWave: 'triangle', bassVol: 0.2,
    drums: 'half', pad: 'sawtooth', padCut: 1500, arp: 'sine', arpRate: 2, echo: 0.5, fb: 0.52,
    stage: true, vol: 0.85,
  },
  voltage: {
    seed: 0x7017a6e, bpm: 132, root: 53, scale: PHRY, bars: 4, form: 'AABB', density: 0.65,
    lead: 'p125', leadVol: 0.065, bass: 'drive16', bassWave: 'triangle', bassVol: 0.13, dist: 6,
    drums: 'four', pad: 'sawtooth', padCut: 800, arp: 'square', arpRate: 1, echo: 0.12, fb: 0.25,
    stage: true, vol: 0.78,
  },
  neural: {
    seed: 0x0e0a1, bpm: 124, root: 55, scale: LYD, scaleB: WHOLE, bars: 4, form: 'AB', density: 0.45,
    lead: 'p25', leadVol: 0.065, glide: true, bass: 'synco', bassWave: 'triangle', bassVol: 0.2,
    drums: 'break', pad: 'sawtooth', padCut: 1300, arp: 'p125', arpRate: 1, echo: 0.28, fb: 0.38, swing: 0.14,
    stage: true, vol: 0.8,
  },
  boss: {
    seed: 0xb055, bpm: 150, root: 49, scale: HARM, bars: 4, form: 'AABA', density: 0.7,
    lead: 'square', leadVol: 0.055, bass: 'gallop', bassWave: 'triangle', bassVol: 0.15, dist: 3,
    drums: 'boss', pad: 'sawtooth', padCut: 1000, arp: 'p125', arpRate: 1, echo: 0.1, fb: 0.25,
    stage: false, fixed: { bass: 1, pad: 0.6, hat: 1, drums: 1, lead: 1, arp: 0.9, counter: 0.8, dense: 0.7 }, vol: 0.8,
  },
  victory: {
    seed: 0x71c7, bpm: 120, root: 48, scale: ION, bars: 4, form: 'A', density: 0.3,
    lead: 'p25', leadVol: 0.07, bass: 'long', bassWave: 'triangle', bassVol: 0.18,
    drums: 'four', pad: 'sawtooth', padCut: 1000, arp: 'sine', arpRate: 2, echo: 0.3, fb: 0.4,
    stage: false, intro: 'fanfare',
    introLay: { bass: 1, pad: 1, hat: 1, drums: 1, lead: 1, arp: 0, counter: 0, dense: 0 },
    fixed: { bass: 0.5, pad: 0.8, hat: 0, drums: 0, lead: 0, arp: 0.45, counter: 0, dense: 0 }, vol: 0.8,
  },
  gameover: {
    seed: 0x6a3e, bpm: 68, root: 57, scale: AEOL, bars: 4, form: 'A', density: 0.2,
    lead: 'triangle', leadVol: 0.12, bass: 'hold', bassWave: 'triangle', bassVol: 0.16,
    drums: 'soft', pad: 'sawtooth', padCut: 700, arp: 'sine', arpRate: 2, echo: 0.4, fb: 0.45,
    stage: false, intro: 'lament',
    introLay: { bass: 1, pad: 1, hat: 0, drums: 0, lead: 1, arp: 0, counter: 0, dense: 0 },
    fixed: { bass: 0.5, pad: 0.7, hat: 0, drums: 0, lead: 0, arp: 0, counter: 0, dense: 0 }, vol: 0.75,
  },
};

/** Spuren je Intensität (Stage-Tracks) */
function stageLayers(i: number): Layers {
  return {
    bass: 1,
    pad: 1 - 0.35 * smooth(0.55, 1, i),
    hat: 0.75 + 0.25 * smooth(0, 0.5, i),
    lead: smooth(0.14, 0.26, i),
    drums: smooth(0.38, 0.5, i),
    arp: smooth(0.62, 0.75, i),
    counter: smooth(0.66, 0.78, i),
    dense: smooth(0.86, 1, i),
  };
}

// ---------------------------------------------------------------- Komposition

interface Ev { len: number; m: number; v: number }
type Line = (Ev | undefined)[];

interface Bar {
  chord: number[];
  arp: number[];
  bass: Line;
  lead: Line;
  counter: Line;
  fill: boolean;
  lay?: Layers;
}

interface Song { intro: Bar[]; loop: Bar[]; arpPat: readonly number[] }

interface Motif { on: { s: number; len: number }[]; cont: number[] }

/** Rhythmus-Zellen je Viertel: [Versatz, Länge] in Sechzehnteln */
const CELLS: readonly (readonly [number, number])[][] = [
  [[0, 4]],
  [[0, 2], [2, 2]],
  [[0, 3], [3, 1]],
  [[0, 1], [1, 1], [2, 2]],
  [[0, 2], [2, 1], [3, 1]],
  [[2, 2]],
  [],
  [[0, 1], [1, 1], [2, 1], [3, 1]],
];
const CELL_W = [2, 3, 1.4, 1, 1, 1, 0.7, 0.6];

const STEPS: readonly (readonly [number, number])[] = [[1, 3], [-1, 3], [2, 1.6], [-2, 1.6], [0, 0.8], [3, 0.6], [-3, 0.6], [4, 0.3]];

function randomWalk(r: Rng, n: number, start: number): number[] {
  const out: number[] = [];
  let d = start;
  for (let i = 0; i < n; i++) {
    let s = wpick(r, STEPS);
    if (d + s > 5 || d + s < -4) s = -s;
    d += s;
    out.push(d);
  }
  return out;
}

function makeMotif(r: Rng, density: number): Motif {
  const w = CELLS.map((c, i): readonly [number, number] => [i, CELL_W[i] * (c.length >= 4 ? density * density * 2 : c.length >= 2 ? 0.3 + density * 1.7 : 1.7 - density)]);
  for (let tries = 0; ; tries++) {
    const beats: number[] = [];
    const rep = r() < 0.5;
    for (let b = 0; b < 4; b++) beats.push(b >= 2 && rep ? beats[b - 2] : wpick(r, w));
    if (CELLS[beats[0]].length === 0 || (CELLS[beats[0]][0][0] !== 0 && r() < 0.7)) beats[0] = 1;
    const on: { s: number; len: number }[] = [];
    beats.forEach((ci, b) => { for (const [o, l] of CELLS[ci]) on.push({ s: b * 4 + o, len: l }); });
    if (on.length < 3 && tries < 6) continue;
    if (r() < 0.35 && on.length) { const last = on[on.length - 1]; last.len = 16 - last.s; }
    const cont = [0, ...randomWalk(r, on.length - 1, 0)];
    return { on, cont };
  }
}

type Vary = 'same' | 'tail' | 'inv' | 'cad' | 'open';

function makeProg(r: Rng, sc: readonly number[], n: number, start: number, end: readonly number[]): number[] {
  const L = sc.length;
  const out = [start];
  const moves: readonly (readonly [number, number])[] = [[3, 3], [4, 3], [5, 2.5], [-1, 1.5], [1, 1.2], [2, 1], [-2, 1.5]];
  for (let i = 1; i < n; i++) {
    const prev = out[i - 1];
    let c = moves.map(([m, w]): readonly [number, number] => [mod(prev + m, L), w]).filter(([d]) => d !== prev && !isDim(sc, d));
    if (i === n - 1) {
      const e = c.filter(([d]) => end.includes(d));
      if (e.length) c = e;
    }
    out.push(wpick(r, c));
  }
  return out;
}

function compose(def: Def): Song {
  const r = rngOf(def.seed);
  const lead0 = def.root + 12;
  const sections = new Map<string, Bar[]>();
  const arpPat = wpick(r, [[[0, 1, 2, 3], 2], [[0, 1, 2, 3, 2, 1], 2], [[0, 2, 1, 3], 1.5], [[3, 2, 1, 0], 1], [[0, 1, 2, 1, 3, 1], 1]] as const);

  const bassLine = (sc: readonly number[], c: number, fill: boolean): Line => {
    const line: Line = new Array(16).fill(undefined);
    const rootM = dm(def.root - 12, sc, mod(c, sc.length));
    const fifth = dm(def.root - 12, sc, mod(c, sc.length) + 4);
    for (const [s, len, tok0] of BASS[def.bass]) {
      const tok = fill && s >= 12 ? (s % 4 === 0 ? 1 : 2) : tok0;
      const m = tok === 1 ? rootM + 12 : tok === 2 ? fifth : rootM;
      line[s] = { len, m, v: s % 4 === 0 ? 1 : 0.85 };
    }
    return line;
  };

  const barOf = (sc: readonly number[], c0: number, lead: Line, counter: Line, fill: boolean, lay?: Layers): Bar => {
    // Akkorde eng um den Grundton legen (Stufen über der Hälfte eine Oktave tiefer)
    const c = mod(c0, sc.length) > sc.length / 2 ? mod(c0, sc.length) - sc.length : mod(c0, sc.length);
    return {
    chord: [0, 2, 4].map((o) => dm(def.root, sc, c + o)),
    arp: [0, 2, 4, 7].map((o) => dm(lead0, sc, c + o)),
    bass: bassLine(sc, c, fill),
    lead, counter, fill, lay,
    };
  };

  const section = (letter: string, variant: number): Bar[] => {
    const key = letter + variant;
    const hit = sections.get(key);
    if (hit) return hit;
    const isB = letter === 'B';
    const sc = isB && def.scaleB ? def.scaleB : def.scale;
    const L = sc.length;
    // Akkorde und Motiv hängen nur vom Abschnitt ab, die Variationen auch von der Wiederholung
    const rs = rngOf(def.seed ^ (isB ? 0x9e3779b9 : 0x85ebca6b));
    const rv = rngOf((def.seed ^ (isB ? 0xb5297a4d : 0x68e31da4)) + variant * 7919);
    const n = def.bars;
    const end = L === 7 ? [4, 6] : [L - 1, 3];
    const prog = makeProg(rs, sc, n, isB ? wpick(rs, [[3, 2], [5, 2], [2, 1]] as const) % L : 0, end);
    const motif = makeMotif(rs, clamp01(def.density + (isB ? (rs() < 0.5 ? -0.2 : 0.2) : 0)));
    const tail = randomWalk(rs, motif.cont.length, 1);
    const home = isB ? 6 : 4;
    const plan: Vary[] = [];
    for (let i = 0; i < n; i++) {
      if (i === n - 1) plan.push('cad');
      else if (i % 4 === 3) plan.push('open');
      else if (i % 4 === 0) plan.push(i === 0 || rv() < 0.7 ? 'same' : 'tail');
      else plan.push(wpick(rv, [['same', 2], ['tail', 2], ['inv', 1.2]] as const));
    }
    const bars: Bar[] = [];
    let cnt = nearestChordTone(prog[0], home - 3, L);
    for (let i = 0; i < n; i++) {
      const c = prog[i];
      const v = plan[i];
      const lead: Line = new Array(16).fill(undefined);
      const base = nearestChordTone(c, home, L);
      let lastD = base;
      motif.on.forEach((ev, j) => {
        if ((v === 'cad' || v === 'open') && ev.s >= 8) return;
        let off = motif.cont[j];
        if (v === 'inv') off = -off;
        else if (v === 'tail' && ev.s >= 8) off = tail[j];
        let d = base + off;
        if (ev.s % 8 === 0) d = nearestChordTone(c, d, L);
        // Lage begrenzen: nicht schrill über ~1,75 Oktaven, nicht unter den Lead-Grundton
        if (dm(lead0, sc, d) > lead0 + 21) d -= L;
        else if (dm(lead0, sc, d) < lead0 - 3) d += L;
        lastD = d;
        lead[ev.s] = { len: ev.len, m: dm(lead0, sc, d), v: ev.s % 4 === 0 ? 1 : 0.8 };
      });
      if (v === 'cad' || v === 'open') {
        // Kadenz: auf dem Grundton (Ende) oder einem anderen Akkordton (offen) ausklingen
        const d = v === 'cad' ? nearestRoot(c, lastD, L) : nearestChordTone(c, lastD + (variant ? -1 : 1), L);
        const s = lead.slice(0, 8).some((e) => e && e.len > 0) ? 8 : 0;
        for (let k = 0; k < 8; k++) { const e = lead[k]; if (e && k + e.len > 8) e.len = 8 - k; }
        lead[s] = { len: 16 - s, m: dm(lead0, sc, d), v: 1 };
      }
      // Gegenstimme: zwei halbe Noten, Akkordtöne mit kleinem Schritt, unter der Melodie
      const counter: Line = new Array(16).fill(undefined);
      for (let h = 0; h < 2; h++) {
        // erste Hälfte: nächster Akkordton (Stimmführung), zweite: Gegenbewegung zur Melodie
        const tgt = h === 0 ? cnt : cnt + (lastD > base ? -2 : 2);
        cnt = nearestChordTone(c, tgt, L);
        if (cnt > home - 1) cnt -= L;
        if (cnt < home - L - 2) cnt += L;
        counter[h * 8] = { len: 8, m: dm(lead0, sc, cnt), v: h === 0 ? 1 : 0.85 };
      }
      bars.push(barOf(sc, c, lead, counter, i === n - 1));
    }
    sections.set(key, bars);
    return bars;
  };

  const seen: Record<string, number> = {};
  const loop: Bar[] = [];
  for (const ch of def.form) {
    const k = seen[ch] ?? 0;
    seen[ch] = k + 1;
    loop.push(...section(ch, k % 2));
  }

  const intro: Bar[] = [];
  const sc = def.scale;
  const mk = (notes: readonly (readonly [number, number, number])[]): Line => {
    const line: Line = new Array(16).fill(undefined);
    for (const [s, len, d] of notes) line[s] = { len, m: dm(lead0 - 12, sc, d), v: 1 };
    return line;
  };
  const none: Line = new Array(16).fill(undefined);
  if (def.intro === 'fanfare') {
    const lay = def.introLay;
    intro.push(barOf(sc, 0, mk([[0, 2, 7], [2, 2, 9], [4, 2, 11], [6, 2, 14], [8, 2, 11], [10, 6, 14]]), none, false, lay));
    intro.push(barOf(sc, 3, mk([[0, 2, 14], [2, 2, 15], [4, 2, 17], [6, 2, 15], [8, 8, 16]]), none, true, lay));
    intro.push(barOf(sc, 0, mk([[0, 16, 14]]), none, false, lay && { ...lay, drums: 0, hat: 0 }));
  } else if (def.intro === 'lament') {
    const lay = def.introLay;
    intro.push(barOf(sc, 0, mk([[0, 6, 11], [6, 2, 10], [8, 8, 9]]), none, false, lay));
    intro.push(barOf(sc, 5, mk([[0, 6, 9], [6, 2, 8], [8, 8, 7]]), none, false, lay));
    intro.push(barOf(sc, 3, mk([[0, 4, 7], [4, 4, 6], [8, 8, 5]]), none, false, lay));
    intro.push(barOf(sc, 0, mk([[0, 4, 4], [4, 4, 2], [8, 8, 0]]), none, false, lay));
  }
  return { intro, loop, arpPat };
}

// ---------------------------------------------------------------- Abspielen

function distCurve(k: number): Float32Array<ArrayBuffer> {
  const n = 1024;
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    c[i] = Math.tanh(k * x) / Math.tanh(k);
  }
  return c;
}

class Player {
  readonly out: GainNode;
  private readonly bus = {} as Record<Bus, GainNode>;
  private readonly nodes: AudioNode[] = [];
  private lay: Layers = { ...L0 };
  private prev: Layers = { ...L0 };
  private barNo = 0;
  private step = 16;
  private stepDur: number;
  private bar!: Bar;
  private lastLead = 0;
  nextT: number;

  constructor(
    private readonly s: Synth,
    private readonly def: Def,
    private readonly song: Song,
    dest: AudioNode,
    private readonly intensity: () => number,
    t0: number,
    fadeIn: number,
  ) {
    const c = s.ctx;
    this.nextT = t0;
    this.stepDur = 15 / def.bpm;
    this.out = c.createGain();
    this.out.gain.setValueAtTime(0.0001, t0 - 0.02 > 0 ? t0 - 0.02 : 0);
    this.out.gain.linearRampToValueAtTime(def.vol, t0 + fadeIn);
    this.out.connect(dest);
    this.nodes.push(this.out);
    for (const b of BUSES) {
      const g = c.createGain();
      g.gain.value = 0;
      this.bus[b] = g;
      this.nodes.push(g);
    }
    const into = (from: AudioNode, ...chain: AudioNode[]): void => {
      let n = from;
      for (const x of chain) { n.connect(x); n = x; this.nodes.push(x); }
      n.connect(this.out);
    };
    const filt = (type: BiquadFilterType, f: number, q?: number): BiquadFilterNode => {
      const fl = c.createBiquadFilter();
      fl.type = type;
      fl.frequency.value = f;
      if (q !== undefined) fl.Q.value = q;
      return fl;
    };
    const pan = (p: number): AudioNode => {
      if (typeof c.createStereoPanner === 'function') {
        const sp = c.createStereoPanner();
        sp.pan.value = p;
        return sp;
      }
      return c.createGain();
    };
    // Bass: optional verzerrt
    if (def.dist) {
      const ws = c.createWaveShaper();
      ws.curve = distCurve(def.dist);
      ws.oversample = '2x';
      into(this.bus.bass, ws, filt('lowpass', 1800, 0.8));
    } else {
      into(this.bus.bass);
    }
    into(this.bus.pad, filt('lowpass', def.padCut, 0.7));
    into(this.bus.hat, filt('highpass', 7000));
    into(this.bus.drums);
    into(this.bus.lead);
    const arpPan = pan(0.35);
    into(this.bus.arp, arpPan);
    const cntPan = pan(-0.3);
    into(this.bus.counter, cntPan);
    // Echo (punktierte Achtel) mit gedämpfter Rückkopplung
    if (def.echo > 0) {
      const send = c.createGain();
      send.gain.value = def.echo;
      const dl = c.createDelay(2);
      dl.delayTime.value = (3 * 60) / def.bpm / 4;
      const lp = filt('lowpass', 2600);
      const fb = c.createGain();
      fb.gain.value = def.fb;
      this.bus.lead.connect(send);
      arpPan.connect(send);
      cntPan.connect(send);
      send.connect(dl);
      dl.connect(lp);
      lp.connect(fb);
      fb.connect(dl);
      lp.connect(this.out);
      this.nodes.push(send, dl, lp, fb);
    }
  }

  private barAt(n: number): Bar {
    const { intro, loop } = this.song;
    return n < intro.length ? intro[n] : loop[(n - intro.length) % loop.length];
  }

  private startBar(t: number): void {
    const def = this.def;
    const bar = this.barAt(this.barNo++);
    this.bar = bar;
    const lay = bar.lay ?? (def.stage ? stageLayers(clamp01(this.intensity())) : def.fixed ?? stageLayers(0.5));
    this.prev = this.lay;
    this.lay = lay;
    const tempo = def.stage ? 1 + 0.08 * lay.dense : 1;
    this.stepDur = 15 / (def.bpm * tempo);
    const beat = this.stepDur * 4;
    for (const b of BUSES) {
      if (this.prev[b] !== lay[b]) {
        const g = this.bus[b].gain;
        g.setValueAtTime(this.prev[b], t);
        g.linearRampToValueAtTime(lay[b], t + beat);
      }
    }
    if (this.on('pad')) {
      const dur = this.stepDur * 16 + 0.3;
      for (let i = 0; i < bar.chord.length; i++) {
        const f = mtof(bar.chord[i]);
        this.s.tone(this.bus.pad, t, { type: def.pad, f, dur, vol: 0.03, a: 0.25, sus: 0.8, rel: 0.35, det: i % 2 ? 7 : -7 });
      }
    }
  }

  private on(b: Bus): boolean {
    return this.lay[b] > 0.001 || this.prev[b] > 0.001;
  }

  private doStep(k: number, t: number): void {
    const s = this.s;
    const def = this.def;
    const bar = this.bar;
    const sd = this.stepDur;
    const lay = this.lay;
    const D = DRUMS[def.drums];
    const dense = lay.dense > 0.5;
    // Hihat
    if (this.on('hat')) {
      const full = lay.drums > 0.5;
      if (dense ? true : full ? D.hf[k] : D.hl[k]) {
        const open = !dense && full && k === 14 && bar.fill;
        s.noise(this.bus.hat, t, { dur: open ? 0.16 : 0.035, vol: (k % 4 === 0 ? 0.05 : k % 2 === 0 ? 0.04 : 0.026) });
      }
    }
    // Kick und Snare
    if (this.on('drums')) {
      if (D.k[k] || (dense && D.kd[k])) {
        s.tone(this.bus.drums, t, { type: 'sine', f: 150, f2: 42, glide: 0.1, dur: 0.26, vol: 0.42, a: 0.002 });
      }
      if (D.s[k] || ((dense || bar.fill) && D.sd[k] && lay.drums > 0.5)) {
        const ghost = !D.s[k];
        s.noise(this.bus.drums, t, { dur: 0.15, vol: ghost ? 0.08 : 0.15, fl: 'bandpass', fq: 1900, Q: 0.8 });
        if (!ghost) s.tone(this.bus.drums, t, { type: 'triangle', f: 190, f2: 140, dur: 0.08, vol: 0.12 });
      }
    }
    // Bass
    const be = bar.bass[k];
    if (be && this.on('bass')) {
      s.tone(this.bus.bass, t, {
        type: def.bassWave, f: mtof(be.m), dur: Math.max(0.06, be.len * sd * 0.9),
        vol: def.bassVol * be.v, a: 0.004, sus: 0.75, rel: 0.03,
      });
    }
    // Lead
    const le = bar.lead[k];
    if (le && this.on('lead')) {
      const f = mtof(le.m);
      const dur = Math.max(0.06, le.len * sd * 0.92);
      const f0 = def.glide && this.lastLead > 0 ? this.lastLead : f;
      s.tone(this.bus.lead, t, { type: def.lead, f: f0, f2: f, glide: 0.06, dur, vol: def.leadVol * le.v, a: 0.006, sus: 0.65, rel: 0.05, vib: le.len >= 6 ? 14 : 0 });
      if (lay.dense > 0.3) {
        s.tone(this.bus.lead, t, { type: 'p125', f: f * 2, dur, vol: def.leadVol * 0.4 * lay.dense, a: 0.006, sus: 0.5, rel: 0.05 });
      }
      this.lastLead = f;
    }
    // Gegenstimme
    const ce = bar.counter[k];
    if (ce && this.on('counter')) {
      s.tone(this.bus.counter, t, { type: 'triangle', f: mtof(ce.m), dur: ce.len * sd * 0.95, vol: 0.06 * ce.v, a: 0.03, sus: 0.7, rel: 0.12 });
    }
    // Arpeggio
    const rate = dense ? 1 : def.arpRate;
    if (k % rate === 0 && this.on('arp')) {
      const pa = this.song.arpPat;
      const idx = (k / rate + ((this.barNo & 1) ? 2 : 0)) % pa.length;
      const m = bar.arp[pa[idx]];
      s.tone(this.bus.arp, t, { type: def.arp, f: mtof(m), dur: sd * rate * 0.8, vol: def.arp === 'sine' ? 0.06 : 0.032, a: 0.003, sus: 0.4, rel: 0.03 });
    }
  }

  /** Plant alle Schritte bis horizon */
  tick(now: number, horizon: number): void {
    // Zu weit zurückgefallen (gedrosselte Timer): ohne Nachholen ab jetzt weiter
    if (this.nextT < now - 0.02) this.nextT = now + 0.03;
    while (this.nextT < horizon) {
      if (this.step >= 16) {
        this.step = 0;
        this.startBar(this.nextT);
      }
      const sw = this.def.swing && this.step % 2 === 1 ? this.def.swing * this.stepDur : 0;
      this.doStep(this.step, this.nextT + sw);
      this.nextT += this.stepDur;
      this.step++;
    }
  }

  fadeOut(now: number, dur: number): void {
    const g = this.out.gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(0.0001, now + dur);
  }

  dispose(): void {
    for (const n of this.nodes) n.disconnect();
    for (const b of BUSES) this.bus[b].disconnect();
    this.nodes.length = 0;
  }
}

const FADE = 0.6;

export class Music {
  private cur: Player | null = null;
  private track: Track = 'none';
  private timer: ReturnType<typeof setInterval> | null = null;
  private lastTick = 0;
  private look = 0.12;
  private readonly songs = new Map<Track, Song>();
  private readonly dying = new Set<Player>();
  intensity = 0;

  constructor(private readonly s: Synth, private readonly dest: AudioNode) {}

  get current(): Track { return this.track; }

  play(track: Track): void {
    if (track === this.track) return;
    this.track = track;
    const now = this.s.ctx.currentTime;
    const old = this.cur;
    this.cur = null;
    if (old) {
      old.fadeOut(now, FADE);
      this.dying.add(old);
      setTimeout(() => { old.dispose(); this.dying.delete(old); }, (FADE + 3) * 1000);
    }
    if (track === 'none') return;
    const def = DEFS[track];
    let song = this.songs.get(track);
    if (!song) { song = compose(def); this.songs.set(track, song); }
    this.cur = new Player(this.s, def, song, this.dest, () => this.intensity, now + 0.05, FADE);
    this.ensureTimer();
    this.tick();
  }

  private ensureTimer(): void {
    if (this.timer !== null) return;
    this.lastTick = performance.now();
    this.timer = setInterval(this.tick, 25);
  }

  private readonly tick = (): void => {
    const ms = performance.now();
    const gap = (ms - this.lastTick) / 1000;
    this.lastTick = ms;
    // Lookahead passt sich an gedrosselte Timer an (Hintergrund-Tab), sinkt dann langsam zurück
    if (gap > 0 && gap < 10) this.look = Math.min(1.5, Math.max(0.12, this.look * 0.97, gap * 1.4));
    const p = this.cur;
    if (!p) {
      if (this.timer !== null) { clearInterval(this.timer); this.timer = null; }
      return;
    }
    const now = this.s.ctx.currentTime;
    p.tick(now, now + this.look);
  };

  /** Für Tests: Anzahl Player (aktiv + ausblendend) */
  players(): number { return (this.cur ? 1 : 0) + this.dying.size; }
}

/**
 * Offline-Rendern (Trailer): Track von t0 bis t1 planen, Intensität je Takt aus intensityAt(t).
 * fadeOut > 0 blendet am Ende aus. Liefert nichts zurück, die Knoten hängen an dest.
 */
export function scheduleTrack(s: Synth, dest: AudioNode, track: Exclude<Track, 'none'>, t0: number, t1: number, intensityAt: (t: number) => number, fade = FADE, fadeOut = FADE): void {
  let cur = t0;
  const p = new Player(s, DEFS[track], compose(DEFS[track]), dest, () => intensityAt(cur), t0, fade);
  for (cur = t0; cur < t1; cur += 0.25) p.tick(cur, Math.min(t1, cur + 0.25));
  if (fadeOut > 0) {
    const g = p.out.gain, v = DEFS[track].vol;
    g.setValueAtTime(v, t1 - fadeOut);
    g.linearRampToValueAtTime(0.0001, t1);
  }
}

/** Für Tests: komponierten Song eines Tracks ansehen */
export function composeTrack(track: Exclude<Track, 'none'>): Song {
  return compose(DEFS[track]);
}
