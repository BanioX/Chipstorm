/** Farben der Darstellung als Zahlen (0xRRGGBB): Elemente, Chips, Palette. Farbenblind-Variante mit klaren Helligkeitsstufen. */
import { PALETTE } from '../art/palette';

export const pal = (i: number): number => parseInt(PALETTE[i].slice(1, 7), 16);

/** Index = Element (0 neutral, 1 Hitze, 2 Kryo, 3 Strom, 4 Virus, 5 Photon, 6 Null, 7 Luftstrom) */
const ELEM_NORMAL = [0xe0e0ee, 0xe68a5a, 0x9ad6e6, 0xe8cf66, 0xa9d97a, 0xf0e6b8, 0x9a74d6, 0x8ad8c0];
const ELEM_CB = [0xffffff, 0xff9d2e, 0x36c5ff, 0xffff66, 0x2e7dff, 0xfff8d8, 0xb060ff, 0xbfbfbf];
export const COL = {
  elem: ELEM_NORMAL.slice(),
  crit: 0xe9c160, dot: 0xb0a8c8, heal: 0x6fd08a, hurt: 0xd86a6a,
  gem: [0x4fba80, 0x4a97d6, 0x9369d4], gold: 0xe9c160, danger: 0xff3355, tele: 0xff5070,
};
export function setColorblind(on: boolean): void {
  const src = on ? ELEM_CB : ELEM_NORMAL;
  for (let i = 0; i < src.length; i++) COL.elem[i] = src[i];
  COL.gem = on ? [0x36c5ff, 0xffffff, 0xff9d2e] : [0x4fba80, 0x4a97d6, 0x9369d4];
  COL.danger = on ? 0xff9d2e : 0xff3355; COL.tele = on ? 0xffb050 : 0xff5070;
}

/** Farbe abschwächen: Anteil k Richtung ruhiges Grau (für Effekte, die nicht grell sein sollen) */
export function soft(col: number, k = 0.4): number {
  const g = [0x8c, 0x8a, 0x98];
  const r = ((col >> 16) & 255) * (1 - k) + g[0] * k, gg = ((col >> 8) & 255) * (1 - k) + g[1] * k, b = (col & 255) * (1 - k) + g[2] * k;
  return (Math.round(r) << 16) | (Math.round(gg) << 8) | Math.round(b);
}

/** Zwei Farben mischen, t = 0 → a, t = 1 → b */
export function mix(a: number, b: number, t: number): number {
  const r = ((a >> 16) & 255) + ((((b >> 16) & 255) - ((a >> 16) & 255)) * t), g = ((a >> 8) & 255) + ((((b >> 8) & 255) - ((a >> 8) & 255)) * t), c = (a & 255) + (((b & 255) - (a & 255)) * t);
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(c);
}
