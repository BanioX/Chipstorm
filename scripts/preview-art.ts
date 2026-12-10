/**
 * Kontaktbogen zum Ansehen: npx tsx scripts/preview-art.ts <präfix,präfix2> <ausgabe.png> [skalierung]
 * Jedes Sprite auf karierter Fläche, Reihenfolge wie in der Konsole aufgelistet.
 */
import { writeFileSync } from 'node:fs';
import { encodePng } from './png';
import { collect } from './artlib';
import { rgba } from '../src/art/palette';

const prefixes = (process.argv[2] ?? '').split(',').filter(Boolean);
const file = process.argv[3] ?? 'preview.png';
const scale = Number(process.argv[4] ?? 4);
const list = collect((k) => !prefixes.length || prefixes.some((p) => k.startsWith(p)));
const cell = Math.max(...list.map((s) => Math.max(s.pix.w, s.pix.h))) * scale + 8;
const cols = Math.max(1, Math.min(list.length, Math.floor(1600 / cell)));
const rows = Math.ceil(list.length / cols);
const W = cols * cell, H = rows * cell, buf = new Uint8Array(W * H * 4);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const o = (y * W + x) * 4, v = ((x >> 3) + (y >> 3)) % 2 ? 58 : 44;
  buf[o] = v; buf[o + 1] = v; buf[o + 2] = v + 8; buf[o + 3] = 255;
}
list.forEach(({ pix, def }, i) => {
  const cx = (i % cols) * cell + 4, cy = Math.floor(i / cols) * cell + 4;
  console.log(`${i}: ${def.key} (${pix.w}×${pix.h})`);
  for (let y = 0; y < pix.h * scale; y++) for (let x = 0; x < pix.w * scale; x++) {
    const c = pix.data[Math.floor(y / scale) * pix.w + Math.floor(x / scale)];
    if (!c) continue; const [r, g, b] = rgba(c); const o = ((cy + y) * W + cx + x) * 4;
    buf[o] = r; buf[o + 1] = g; buf[o + 2] = b;
  }
});
writeFileSync(file, encodePng(W, H, buf));
console.log(`${list.length} Sprites → ${file}`);
