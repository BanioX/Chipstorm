/** Debug-Anzeige (F3 / Select): Bildrate, Objektzahlen, Rechenzeit je Bild */
import type { World } from '../../core/world';
import { h } from '../dom';

export class Debug {
  private el = h('pre.debug');
  private on = false;
  private fps = 60; private minFps = 60; private acc = 0; private frames = 0; private worst = 0; private t = 0;
  /** gemessene Werte für Tests (window.sn.debug) */
  readonly stats = { fps: 60, minFps: 60, worstMs: 0, enemies: 0, proj: 0, shots: 0, gems: 0 };
  constructor(private host: { stepMs: number; view: { parts: { count: number }; partsAdd: { count: number }; nums: { count: number } } }) {
    (window as unknown as { snDebug: unknown }).snDebug = this.stats;
  }
  setVisible(v: boolean): void { this.on = v; if (v) document.getElementById('ui')!.appendChild(this.el); else this.el.remove(); }
  toggle(): void { this.setVisible(!this.on); }
  update(w: World, deltaMs: number): void {
    this.acc += deltaMs; this.frames++; this.worst = Math.max(this.worst, deltaMs); this.t += deltaMs;
    if (this.acc >= 500) {
      this.fps = (this.frames * 1000) / this.acc;
      if (this.t > 3000) this.minFps = Math.min(this.minFps, this.fps);
      const s = this.stats;
      s.fps = Math.round(this.fps); s.minFps = Math.round(this.minFps); s.worstMs = Math.round(this.worst);
      s.enemies = w.eCount; s.proj = w.pCount; s.shots = w.qCount; s.gems = w.gCount;
      if (this.on) {
        const v = this.host.view;
        this.el.textContent = `FPS ${s.fps}  (min ${s.minFps}, worst ${s.worstMs} ms)\n` +
          `Sim ${this.host.stepMs.toFixed(2)} ms\n` +
          `Gegner ${w.eCount}  Geschosse ${w.pCount}  Gegnerschüsse ${w.qCount}\n` +
          `Kristalle ${w.gCount}  Partikel ${v.parts.count + v.partsAdd.count}  Zahlen ${v.nums.count}`;
      }
      this.acc = 0; this.frames = 0; this.worst = 0;
    }
  }
}
