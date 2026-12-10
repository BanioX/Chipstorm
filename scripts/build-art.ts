/**
 * Baut aus den Zeichnungen in src/art alle Bilddateien:
 *  - public/assets/atlas.png + atlas.json (Phaser-JSON-Hash, auch als CSS-Sprite für die Oberfläche)
 *  - App-Icons (PWA, Electron, Capacitor), Favicon, Splash
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { encodePng } from './png';
import { collect, pack, toRgba } from './artlib';
import { rgba } from '../src/art/palette';
import { Pix } from '../src/art/pix';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = (p: string, b: Buffer | string) => { mkdirSync(dirname(join(root, p)), { recursive: true }); writeFileSync(join(root, p), b); };

const sprites = collect();
const { w: AW, h: AH, pos } = pack(sprites.map((s) => ({ w: s.pix.w, h: s.pix.h, key: s.def.key })));
const atlas = new Uint8Array(AW * AH * 4);
const frames: Record<string, unknown> = {};
for (const { def, pix } of sprites) {
  const p = pos.get(def.key)!;
  const put = (x: number, y: number, c: number) => {
    if (x < 0 || y < 0 || x >= AW || y >= AH) return;
    const [r, g, b, a] = rgba(c); const o = (y * AW + x) * 4;
    atlas[o] = r; atlas[o + 1] = g; atlas[o + 2] = b; atlas[o + 3] = a;
  };
  // Kacheln (tile_*) bekommen ausgezogene Ränder, damit TileSprites nahtlos bleiben
  const extrude = def.key.startsWith('tile_');
  for (let y = -1; y <= pix.h; y++) for (let x = -1; x <= pix.w; x++) {
    const inside = x >= 0 && y >= 0 && x < pix.w && y < pix.h;
    if (!inside && !extrude) continue;
    const sx = Math.min(pix.w - 1, Math.max(0, x)), sy = Math.min(pix.h - 1, Math.max(0, y));
    put(p.x + x, p.y + y, pix.data[sy * pix.w + sx]);
  }
  frames[def.key] = { frame: { x: p.x, y: p.y, w: pix.w, h: pix.h }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w: pix.w, h: pix.h }, sourceSize: { w: pix.w, h: pix.h } };
}
out('public/assets/atlas.png', encodePng(AW, AH, atlas));
out('public/assets/atlas.json', JSON.stringify({ frames, meta: { app: 'siliziumnacht/build-art', image: 'atlas.png', size: { w: AW, h: AH }, scale: 1 } }));

// ---- Icons: das App-Zeichen (app_icon, 32×32) hochskaliert auf Hintergrund ----
const icon = sprites.find((s) => s.def.key === 'app_icon');
if (!icon) throw new Error('app_icon fehlt');
function scaled(src: Pix, size: number, bg: number | null, margin: number): Buffer {
  const buf = new Uint8Array(size * size * 4);
  const inner = size - margin * 2, sc = inner / src.w;
  const [br, bgc, bb] = bg === null ? [0, 0, 0] : rgba(bg);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const o = (y * size + x) * 4;
    if (bg !== null) { buf[o] = br; buf[o + 1] = bgc; buf[o + 2] = bb; buf[o + 3] = 255; }
    const sx = Math.floor((x - margin) / sc), sy = Math.floor((y - margin) / sc);
    if (sx < 0 || sy < 0 || sx >= src.w || sy >= src.h) continue;
    const c = src.data[sy * src.w + sx];
    if (!c) continue;
    const [r, g, b] = rgba(c); buf[o] = r; buf[o + 1] = g; buf[o + 2] = b; buf[o + 3] = 255;
  }
  return encodePng(size, size, buf);
}
for (const s of [16, 32, 48, 72, 96, 128, 144, 152, 167, 180, 192, 256, 384, 512, 1024]) out(`public/icons/icon-${s}.png`, scaled(icon.pix, s, 2, Math.round(s * 0.06)));
out('public/icons/maskable-512.png', scaled(icon.pix, 512, 2, 96));
out('public/favicon.png', scaled(icon.pix, 64, null, 0));
out('build/icon.png', scaled(icon.pix, 512, 2, 32)); // Electron-Builder
out('resources/icon.png', scaled(icon.pix, 1024, 2, 64)); // Capacitor-Assets
// Splash für Capacitor: Logo mittig auf Nachtblau
const logo = sprites.find((s) => s.def.key === 'logo');
if (logo) {
  const S = 2732, sc = Math.floor(1600 / logo.pix.w), buf = new Uint8Array(S * S * 4);
  const [r0, g0, b0] = rgba(2);
  for (let i = 0; i < S * S; i++) { buf[i * 4] = r0; buf[i * 4 + 1] = g0; buf[i * 4 + 2] = b0; buf[i * 4 + 3] = 255; }
  const ox = (S - logo.pix.w * sc) >> 1, oy = (S - logo.pix.h * sc) >> 1;
  for (let y = 0; y < logo.pix.h * sc; y++) for (let x = 0; x < logo.pix.w * sc; x++) {
    const c = logo.pix.data[Math.floor(y / sc) * logo.pix.w + Math.floor(x / sc)];
    if (!c) continue; const [r, g, b] = rgba(c); const o = ((oy + y) * S + ox + x) * 4;
    buf[o] = r; buf[o + 1] = g; buf[o + 2] = b;
  }
  out('resources/splash.png', encodePng(S, S, buf));
  out('public/assets/logo.png', encodePng(logo.pix.w * 4, logo.pix.h * 4, toRgba(logo.pix, 4)));
}
console.log(`Atlas ${AW}×${AH}, ${sprites.length} Sprites`);
