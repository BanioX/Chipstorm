/**
 * Feste Palette (32 Farben + transparent). Alle Sprites zeichnen nur mit diesen Indizes.
 * Stil: dunkle Konturen (1), kühle Metalltöne, kristalline Neon-Akzente (21, 24, 25, 32).
 */
export const PALETTE: readonly string[] = [
  '#00000000', // 0  transparent
  '#0b0a12', // 1  Kontur
  '#1c1a2b', // 2  Nachtblau
  '#2d2a45', // 3
  '#45406b', // 4
  '#6b6791', // 5  Grauviolett
  '#a3a3c2', // 6  Hellgrau
  '#e8e8f5', // 7  Weiß
  '#3b1d2e', // 8  Weinrot dunkel
  '#7a2337', // 9  Karmin
  '#d6304a', // 10 Rot
  '#ff7a45', // 11 Orange
  '#ffc847', // 12 Gelb
  '#fff3a8', // 13 Hellgelb
  '#14332b', // 14 Dunkelgrün
  '#1e6b4a', // 15 Grün
  '#3fd17a', // 16 Hellgrün
  '#b6ff6e', // 17 Limette
  '#0f2a44', // 18 Tiefblau
  '#1d5aa6', // 19 Blau
  '#36a3ff', // 20 Himmelblau
  '#8fe8ff', // 21 Eiscyan
  '#2a1748', // 22 Tiefviolett
  '#5b2ca0', // 23 Violett
  '#a35cff', // 24 Lila
  '#ff6be6', // 25 Magenta
  '#4a2f1f', // 26 Braun
  '#8a5a32', // 27 Ocker
  '#c99a5b', // 28 Sand
  '#233038', // 29 Stahl dunkel
  '#4f6672', // 30 Stahl
  '#8aa3ad', // 31 Stahl hell
  '#00ffd0', // 32 Neon-Türkis (Kristall)
];

/** Benannte Indizes, damit Zeichen-Code lesbar bleibt */
export const C = {
  _: 0, ink: 1, night: 2, dusk: 3, slate: 4, mauve: 5, grey: 6, white: 7,
  wine: 8, crimson: 9, red: 10, orange: 11, yellow: 12, cream: 13,
  forest: 14, green: 15, mint: 16, lime: 17,
  navy: 18, blue: 19, sky: 20, ice: 21,
  plum: 22, purple: 23, violet: 24, pink: 25,
  brown: 26, ochre: 27, sand: 28, steelD: 29, steel: 30, steelL: 31, neon: 32,
} as const;

export function rgba(i: number): [number, number, number, number] {
  const h = PALETTE[i];
  if (!h || i === 0) return [0, 0, 0, 0];
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 255];
}

/** Farbrampen (dunkel → hell) für Schattierung */
export const RAMPS: Record<string, number[]> = {
  grey: [2, 3, 4, 5, 6, 7],
  red: [8, 9, 10, 11, 12, 13],
  green: [14, 15, 16, 17],
  blue: [18, 19, 20, 21, 7],
  violet: [22, 23, 24, 25],
  brown: [26, 27, 28, 13],
  steel: [29, 30, 31, 7],
};

/** Ein Ton dunkler / heller innerhalb seiner Rampe */
export function darker(c: number): number {
  for (const r of Object.values(RAMPS)) { const i = r.indexOf(c); if (i > 0) return r[i - 1]; }
  return c === 32 ? 20 : c <= 2 ? 1 : c;
}
export function lighter(c: number): number {
  for (const r of Object.values(RAMPS)) { const i = r.indexOf(c); if (i >= 0 && i < r.length - 1) return r[i + 1]; }
  return c === 32 ? 21 : c;
}
