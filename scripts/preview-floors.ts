/** Böden ansehen: npx tsx scripts/preview-floors.ts <ausgabe.png> [skalierung] [etage]. Zwei mal zwei Kacheln je Sektor, LEDs an. */
import { writeFileSync } from 'node:fs';
import { encodePng } from './png';
import { floorArt, FLOOR, ledOn } from '../src/art/floors';

const file = process.argv[2] ?? 'floors.png';
const sc = Number(process.argv[3] ?? 1);
const level = Number(process.argv[4] ?? 0);
const stages = ['hall', 'cooling', 'voltage', 'neural'];
const T = FLOOR * 2 * sc, W = T * 2 + 8, H = T * 2 + 8;
const buf = new Uint8Array(W * H * 4);
stages.forEach((st, i) => {
  const a = floorArt(st, level), pix = a.pix.clone();
  for (const l of a.leds) pix.px(l.x, l.y, ledOn(l, 0) ? l.on : l.off);
  const ox = (i % 2) * (T + 8), oy = Math.floor(i / 2) * (T + 8);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const c = pix.data[(Math.floor(y / sc) % FLOOR) * FLOOR + (Math.floor(x / sc) % FLOOR)];
    const hex = a.colors[c] || '#000000', o = ((oy + y) * W + ox + x) * 4;
    buf[o] = parseInt(hex.slice(1, 3), 16); buf[o + 1] = parseInt(hex.slice(3, 5), 16); buf[o + 2] = parseInt(hex.slice(5, 7), 16); buf[o + 3] = 255;
  }
});
writeFileSync(file, encodePng(W, H, buf));
console.log('→', file);
