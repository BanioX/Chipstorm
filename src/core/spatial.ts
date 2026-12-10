/**
 * Räumliches Hash-Raster für Kollisionen: feste Zellgröße, Raster folgt dem Spieler.
 * Aufbau per Zählsortierung in O(n), Abfragen ohne Allokation (Ergebnis in `out`).
 */
export class SpatialGrid {
  readonly cell: number; readonly gw: number;
  private ox = 0; private oy = 0;
  private readonly start: Int32Array; private readonly count: Int32Array; private readonly items: Int32Array;
  readonly out: Int32Array; outN = 0;
  constructor(cap: number, cell = 48, gw = 72) {
    this.cell = cell; this.gw = gw;
    this.start = new Int32Array(gw * gw + 1); this.count = new Int32Array(gw * gw);
    this.items = new Int32Array(cap); this.out = new Int32Array(cap);
  }
  private cellOf(x: number, y: number): number {
    let cx = Math.floor((x - this.ox) / this.cell), cy = Math.floor((y - this.oy) / this.cell);
    if (cx < 0) cx = 0; else if (cx >= this.gw) cx = this.gw - 1;
    if (cy < 0) cy = 0; else if (cy >= this.gw) cy = this.gw - 1;
    return cy * this.gw + cx;
  }
  /** Neu aufbauen: alive[i] != 0 zählt, Positionen aus xs/ys, n = höchster Index + 1 */
  build(cx: number, cy: number, alive: Uint8Array, xs: Float32Array, ys: Float32Array, n: number): void {
    const half = (this.cell * this.gw) / 2;
    this.ox = cx - half; this.oy = cy - half;
    const count = this.count, start = this.start;
    count.fill(0);
    for (let i = 0; i < n; i++) if (alive[i]) count[this.cellOf(xs[i], ys[i])]++;
    let acc = 0;
    for (let c = 0; c < count.length; c++) { start[c] = acc; acc += count[c]; count[c] = 0; }
    start[count.length] = acc;
    for (let i = 0; i < n; i++) if (alive[i]) { const c = this.cellOf(xs[i], ys[i]); this.items[start[c] + count[c]++] = i; }
  }
  /** Alle Einträge in Zellen, die den Kreis berühren (grob; Abstand prüft der Aufrufer). Gibt Anzahl zurück. */
  query(x: number, y: number, r: number): number {
    const c = this.cell, gw = this.gw;
    let x0 = Math.floor((x - r - this.ox) / c), x1 = Math.floor((x + r - this.ox) / c);
    let y0 = Math.floor((y - r - this.oy) / c), y1 = Math.floor((y + r - this.oy) / c);
    if (x1 < 0 || y1 < 0 || x0 >= gw || y0 >= gw) { this.outN = 0; return 0; }
    if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (x1 >= gw) x1 = gw - 1; if (y1 >= gw) y1 = gw - 1;
    let n = 0;
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
      const id = cy * gw + cx, s = this.start[id], e = s + this.count[id];
      for (let k = s; k < e; k++) this.out[n++] = this.items[k];
    }
    this.outN = n;
    return n;
  }
}
