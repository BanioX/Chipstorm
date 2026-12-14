import { Pix, type SpriteDef } from '../src/art/pix';
import { rgba } from '../src/art/palette';
import { allArt } from '../src/art/index';

/** Alle Sprites einsammeln und zeichnen */
export function collect(filter?: (key: string) => boolean): { def: SpriteDef; pix: Pix }[] {
  const out: { def: SpriteDef; pix: Pix }[] = [];
  const seen = new Set<string>();
  allArt((key, w, h, draw) => {
    if (seen.has(key)) throw new Error('Sprite doppelt: ' + key);
    seen.add(key);
    if (filter && !filter(key)) return;
    const pix = new Pix(w, h);
    draw(pix);
    out.push({ def: { key, w, h, draw }, pix });
  });
  return out;
}

export function toRgba(p: Pix, scale = 1, col: (i: number) => [number, number, number, number] = rgba): Uint8Array {
  const W = p.w * scale, H = p.h * scale, out = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const [r, g, b, a] = col(p.data[Math.floor(y / scale) * p.w + Math.floor(x / scale)]);
    const o = (y * W + x) * 4; out[o] = r; out[o + 1] = g; out[o + 2] = b; out[o + 3] = a;
  }
  return out;
}

/** Regal-Packer: sortiert nach Höhe, 2 px Abstand mit ausgezogenen Rändern gegen Ausbluten */
export function pack(items: { w: number; h: number; key: string }[], maxW = 2048): { w: number; h: number; pos: Map<string, { x: number; y: number }> } {
  const PAD = 2;
  const sorted = [...items].sort((a, b) => b.h - a.h || b.w - a.w);
  const pos = new Map<string, { x: number; y: number }>();
  let x = PAD, y = PAD, rowH = 0, W = 0;
  for (const it of sorted) {
    if (x + it.w + PAD > maxW) { x = PAD; y += rowH + PAD; rowH = 0; }
    pos.set(it.key, { x, y });
    x += it.w + PAD; rowH = Math.max(rowH, it.h); W = Math.max(W, x);
  }
  const H = y + rowH + PAD;
  const pow = (n: number) => { let p = 64; while (p < n) p *= 2; return p; };
  return { w: pow(W), h: pow(H), pos };
}
