/** Farben der Darstellung als Zahlen (0xRRGGBB): Elemente, Kristalle, Palette. Farbenblind-Variante mit klaren Helligkeitsstufen. */
import { PALETTE } from '../art/palette';

export const pal = (i: number): number => parseInt(PALETTE[i].slice(1, 7), 16);

/** Index = Element (0 neutral, 1 Hitze, 2 Kryo, 3 Strom, 4 Virus, 5 Photon, 6 Null, 7 Luftstrom) */
const ELEM_NORMAL = [0xe8e8f5, 0xff7a45, 0x8fe8ff, 0xffe14a, 0xb6ff6e, 0xfff3a8, 0xa35cff, 0x7dffd8];
const ELEM_CB = [0xffffff, 0xff9d2e, 0x36c5ff, 0xffff66, 0x2e7dff, 0xfff8d8, 0xb060ff, 0xbfbfbf];
export const COL = {
  elem: ELEM_NORMAL.slice(),
  crit: 0xffd23f, dot: 0xb0a8c8, heal: 0x5cff7a, hurt: 0xff4a4a,
  gem: [0x36a3ff, 0x3fd17a, 0xff6be6], gold: 0xffd23f, danger: 0xff3355, tele: 0xff5070,
};
export function setColorblind(on: boolean): void {
  const src = on ? ELEM_CB : ELEM_NORMAL;
  for (let i = 0; i < src.length; i++) COL.elem[i] = src[i];
  COL.gem = on ? [0x36c5ff, 0xffffff, 0xff9d2e] : [0x36a3ff, 0x3fd17a, 0xff6be6];
  COL.danger = on ? 0xff9d2e : 0xff3355; COL.tele = on ? 0xffb050 : 0xff5070;
}
