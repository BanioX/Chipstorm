import { darker, lighter } from './palette';

/** Kleiner Pixel-Zeichner auf Palettenindizes. Wird nur beim Build benutzt (scripts/build-art.ts). */
export class Pix {
  readonly data: Uint8Array;
  constructor(readonly w: number, readonly h: number) { this.data = new Uint8Array(w * h); }

  in(x: number, y: number): boolean { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  get(x: number, y: number): number { x |= 0; y |= 0; return this.in(x, y) ? this.data[y * this.w + x] : 0; }
  px(x: number, y: number, c: number): this { x = Math.round(x); y = Math.round(y); if (this.in(x, y)) this.data[y * this.w + x] = c; return this; }

  rect(x: number, y: number, w: number, h: number, c: number): this {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c);
    return this;
  }
  /** Rechteck nur als Rahmen */
  box(x: number, y: number, w: number, h: number, c: number): this {
    for (let i = 0; i < w; i++) { this.px(x + i, y, c); this.px(x + i, y + h - 1, c); }
    for (let j = 0; j < h; j++) { this.px(x, y + j, c); this.px(x + w - 1, y + j, c); }
    return this;
  }
  /** Gefüllte Ellipse, Mittelpunkt darf halbe Pixel haben (z. B. 7.5 für 16 breite Sprites) */
  ellipse(cx: number, cy: number, rx: number, ry: number, c: number): this {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - (cx + 0.5)) / (rx + 0.25), dy = (y + 0.5 - (cy + 0.5)) / (ry + 0.25);
        if (dx * dx + dy * dy <= 1) this.px(x, y, c);
      }
    return this;
  }
  circle(cx: number, cy: number, r: number, c: number): this { return this.ellipse(cx, cy, r, r, c); }
  /** Kreisring der Dicke t */
  ring(cx: number, cy: number, r: number, c: number, t = 1): this {
    for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r + 1); y++)
      for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d <= r + 0.5 && d > r - t + 0.5 - 1e-6) this.px(x, y, c);
      }
    return this;
  }
  line(x0: number, y0: number, x1: number, y1: number, c: number): this {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.px(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
    return this;
  }
  /** Gefülltes Polygon (Scanline, gerade/ungerade Regel) */
  poly(pts: number[], c: number): this {
    const n = pts.length / 2;
    let minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < n; i++) { minY = Math.min(minY, pts[i * 2 + 1]); maxY = Math.max(maxY, pts[i * 2 + 1]); }
    for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
      const yc = y + 0.5, xs: number[] = [];
      for (let i = 0; i < n; i++) {
        const ax = pts[i * 2], ay = pts[i * 2 + 1], bx = pts[((i + 1) % n) * 2], by = pts[((i + 1) % n) * 2 + 1];
        if ((ay <= yc && by > yc) || (by <= yc && ay > yc)) xs.push(ax + ((yc - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) this.px(x, y, c);
    }
    return this;
  }
  /** Linke Hälfte auf die rechte spiegeln (symmetrische Figuren) */
  mirror(): this {
    const half = Math.floor(this.w / 2);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < half; x++) this.data[y * this.w + (this.w - 1 - x)] = this.data[y * this.w + x];
    return this;
  }
  /** Ganzes Bild horizontal spiegeln */
  flipX(): this {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w >> 1; x++) {
      const a = y * this.w + x, b = y * this.w + this.w - 1 - x, t = this.data[a];
      this.data[a] = this.data[b]; this.data[b] = t;
    }
    return this;
  }
  replace(from: number, to: number): this { for (let i = 0; i < this.data.length; i++) if (this.data[i] === from) this.data[i] = to; return this; }
  /** Dunkle Kontur um alle gefüllten Pixel (4er-Nachbarschaft, mit diag=true auch diagonal) */
  outline(c = 1, diag = false): this {
    const src = this.data.slice();
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (src[y * this.w + x] !== 0) continue;
      const at = (i: number, j: number) => (i >= 0 && j >= 0 && i < this.w && j < this.h ? src[j * this.w + i] : 0);
      let hit = at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1);
      if (!hit && diag) hit = at(x - 1, y - 1) || at(x + 1, y - 1) || at(x - 1, y + 1) || at(x + 1, y + 1);
      if (hit && hit !== c) this.data[y * this.w + x] = c;
    }
    return this;
  }
  /** Licht von oben links: Kanten unten/rechts eine Stufe dunkler, oben/links eine heller. Kontur (1) bleibt. */
  shade(): this {
    const src = this.data.slice(), w = this.w, h = this.h;
    const at = (i: number, j: number) => (i >= 0 && j >= 0 && i < w && j < h ? src[j * w + i] : 0);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = src[y * w + x];
      if (c <= 1) continue;
      const b = at(x, y + 1), r = at(x + 1, y), t = at(x, y - 1), l = at(x - 1, y);
      if (b <= 1 || r <= 1) this.data[y * w + x] = darker(c);
      else if (t <= 1 || l <= 1) this.data[y * w + x] = lighter(c);
    }
    return this;
  }
  /** Schachbrett-Dither einer Farbe innerhalb eines Bereichs (nur auf Pixeln der Farbe `on`) */
  dither(x: number, y: number, w: number, h: number, on: number, c: number): this {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if ((i + j) % 2 === 0 && this.get(x + i, y + j) === on) this.px(x + i, y + j, c);
    return this;
  }
  /** Anderes Bild hineinkopieren (0 = durchsichtig) */
  blit(o: Pix, dx: number, dy: number): this {
    for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { const c = o.data[y * o.w + x]; if (c) this.px(dx + x, dy + y, c); }
    return this;
  }
  /** Inhalt verschieben (für Lauf-Wippen) */
  shift(dx: number, dy: number): this {
    const src = this.data.slice(); this.data.fill(0);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const c = src[y * this.w + x]; if (c) this.px(x + dx, y + dy, c); }
    return this;
  }
  clone(): Pix { const p = new Pix(this.w, this.h); p.data.set(this.data); return p; }
}

/** Deterministischer Zufall für Zeichnungen (gleiche Grafik bei jedem Build) */
export function artRng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
}

/** Ein Sprite: Schlüssel, Größe, Zeichenfunktion */
export interface SpriteDef { key: string; w: number; h: number; draw: (g: Pix) => void; }
/** Registrierfunktion für Grafik-Module */
export type Reg = (key: string, w: number, h: number, draw: (g: Pix) => void) => void;
