/**
 * Audio-Schicht von Siliziumnacht: reine WebAudio-API, alles prozedural (keine Samples).
 *
 * Mischpult: Musik-Track-Busse → music → duck ─┐
 *                                 SFX → sfx ───┴→ master → Kompressor → Ausgang
 *
 * Der AudioContext entsteht erst in unlock() (Autoplay-Regeln). Vorher sind alle Aufrufe
 * No-ops; Einstellungen (Lautstärke, Track, Intensität, Pause, Dämpfung) werden gemerkt und
 * beim Entsperren übernommen. Ohne WebAudio (Node, SSR) wirft nichts.
 */
import type { AudioApi, Sfx, SfxOpts, Track } from './api';
import { Music } from './music';
import { SfxBank, SFX_NAMES } from './sfx';
import { Synth } from './synth';

interface Rig {
  ctx: AudioContext;
  synth: Synth;
  master: GainNode;
  comp: DynamicsCompressorNode;
  music: GainNode;
  duck: GainNode;
  sfx: GainNode;
  bank: SfxBank;
  seq: Music;
  an?: AnalyserNode;
}

let rig: Rig | null = null;
let failed = false;

const st = {
  music: 0.7,
  sfx: 0.8,
  ducked: false,
  paused: false,
  track: 'none' as Track,
  intensity: 0,
};

const DUCK = 0.35;
const noop = (): void => {};
const clamp01 = (x: number): number => (x > 0 ? (x < 1 ? x : 1) : 0);
/** Regler wirken quadratisch (gehörrichtiger als linear) */
const curve = (v: number): number => {
  const x = clamp01(v);
  return x * x;
};

function build(): Rig | null {
  const g = globalThis as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
  const AC = g.AudioContext ?? g.webkitAudioContext;
  if (typeof AC !== 'function') return null;
  let ctx: AudioContext;
  try {
    ctx = new AC({ latencyHint: 'interactive' });
  } catch {
    try { ctx = new AC(); } catch { return null; }
  }
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.knee.value = 10;
  comp.ratio.value = 3.5;
  comp.attack.value = 0.004;
  comp.release.value = 0.2;
  comp.connect(ctx.destination);
  const master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(comp);
  const duck = ctx.createGain();
  duck.gain.value = st.ducked ? DUCK : 1;
  duck.connect(master);
  const music = ctx.createGain();
  music.gain.value = curve(st.music);
  music.connect(duck);
  const sfx = ctx.createGain();
  sfx.gain.value = curve(st.sfx);
  sfx.connect(master);
  const synth = new Synth(ctx);
  const bank = new SfxBank(synth, sfx);
  const seq = new Music(synth, music);
  seq.intensity = st.intensity;
  return { ctx, synth, master, comp, music, duck, sfx, bank, seq };
}

/** iOS: ein stiller Puffer innerhalb der Nutzergeste schaltet die Ausgabe frei */
function kick(ctx: AudioContext): void {
  const b = ctx.createBufferSource();
  b.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
  b.connect(ctx.destination);
  b.onended = () => b.disconnect();
  b.start(0);
}

function ramp(p: AudioParam, ctx: AudioContext, v: number, tc = 0.06): void {
  const now = ctx.currentTime;
  p.cancelScheduledValues(now);
  p.setTargetAtTime(v, now, tc);
}

export const audio: AudioApi = {
  unlock(): void {
    try {
      if (!rig) {
        if (failed) return;
        rig = build();
        if (!rig) { failed = true; return; }
        if (st.track !== 'none') rig.seq.play(st.track);
        if (st.paused) { rig.ctx.suspend().catch(noop); return; }
      }
      if (st.paused) return;
      if (rig.ctx.state !== 'running') {
        kick(rig.ctx);
        rig.ctx.resume().catch(noop);
      }
    } catch {
      // nie werfen
    }
  },

  sfx(name: Sfx, opts?: SfxOpts): void {
    const r = rig;
    if (r === null || st.paused) return;
    try { r.bank.play(name, opts); } catch { /* nie werfen */ }
  },

  music(track: Track): void {
    st.track = track;
    const r = rig;
    if (r === null) return;
    try { r.seq.play(track); } catch { /* nie werfen */ }
  },

  setIntensity(v: number): void {
    st.intensity = clamp01(Number.isFinite(v) ? v : 0);
    if (rig) rig.seq.intensity = st.intensity;
  },

  setVolumes(music: number, sfx: number): void {
    if (Number.isFinite(music)) st.music = clamp01(music);
    if (Number.isFinite(sfx)) st.sfx = clamp01(sfx);
    const r = rig;
    if (r === null) return;
    try {
      ramp(r.music.gain, r.ctx, curve(st.music), 0.03);
      ramp(r.sfx.gain, r.ctx, curve(st.sfx), 0.03);
    } catch { /* nie werfen */ }
  },

  setPaused(p: boolean): void {
    if (st.paused === p) return;
    st.paused = p;
    const r = rig;
    if (r === null) return;
    try {
      if (p) r.ctx.suspend().catch(noop);
      else r.ctx.resume().catch(noop);
    } catch { /* nie werfen */ }
  },

  setDucked(d: boolean): void {
    if (st.ducked === d) return;
    st.ducked = d;
    const r = rig;
    if (r === null) return;
    try { ramp(r.duck.gain, r.ctx, d ? DUCK : 1, 0.15); } catch { /* nie werfen */ }
  },
};

/** Nur für Tests und Debug-Overlays, nicht Teil der AudioApi. */
export const audioDebug = {
  /** Zustand: Context, laufende Quellen, Player, belegter SFX-Pool */
  state(): { ctx: AudioContextState | 'none'; live: number; made: number; players: number; pool: number; track: Track; time: number } {
    const r = rig;
    if (!r) return { ctx: 'none', live: 0, made: 0, players: 0, pool: 0, track: st.track, time: 0 };
    return {
      ctx: r.ctx.state, live: r.synth.live, made: r.synth.made, players: r.seq.players(),
      pool: r.bank.busy(), track: r.seq.current, time: r.ctx.currentTime,
    };
  },
  /** Spitzenpegel (0..1) am Ausgang hinter dem Kompressor */
  level(): number {
    const r = rig;
    if (!r) return 0;
    if (!r.an) {
      r.an = r.ctx.createAnalyser();
      r.an.fftSize = 2048;
      r.comp.connect(r.an);
    }
    const buf = new Float32Array(r.an.fftSize);
    r.an.getFloatTimeDomainData(buf);
    let peak = 0;
    for (let i = 0; i < buf.length; i++) peak = Math.max(peak, Math.abs(buf[i]));
    return peak;
  },
  names: SFX_NAMES,
};
