/**
 * Soundeffekte, alle prozedural. Jeder Effekt hat eine Mindestpause, ein Limit gleichzeitiger
 * Instanzen und (außer wichtigen Signalen und UI) einen Platz im globalen Stimmen-Pool.
 * Der Aufruf prüft die Drosselung zuerst und legt erst danach Knoten an.
 */
import type { Sfx, SfxOpts } from './api';
import type { Synth } from './synth';

/** Spielt den Effekt ab Zeit t, liefert die Dauer in s */
type Play = (s: Synth, o: AudioNode, t: number, p: number, v: number) => number;

interface Def {
  /** Mindestpause in ms */
  gap: number;
  /** gleichzeitige Instanzen */
  max: number;
  /** wichtig: zählt nicht gegen den globalen Pool */
  vip?: boolean;
  /** zufällige Tonhöhen-Variation (± Anteil) */
  vr: number;
  play: Play;
}

const GLOBAL_VOICES = 16;
const VR = 0.05;
const VR_SOFT = 0.03;

/** Halbtöne in Frequenzfaktor */
const st = (n: number): number => Math.pow(2, n / 12);

const DEFS: Record<Sfx, Def> = {
  // ---------- Kampf ----------
  hit: {
    gap: 35, max: 4, vr: VR,
    play(s, o, t, p, v) {
      s.tone(o, t, { type: 'square', f: 1700 * p, f2: 650 * p, dur: 0.035, vol: 0.075 * v, a: 0.001, fl: 'lowpass', fq: 5000 });
      s.noise(o, t, { dur: 0.02, vol: 0.045 * v, fl: 'highpass', fq: 4000 });
      return 0.05;
    },
  },
  crit: {
    gap: 45, max: 3, vr: VR,
    play(s, o, t, p, v) {
      s.tone(o, t, { type: 'square', f: 2300 * p, f2: 1300 * p, dur: 0.03, vol: 0.075 * v, a: 0.001 });
      s.tone(o, t + 0.045, { type: 'square', f: 3000 * p, f2: 1700 * p, dur: 0.035, vol: 0.075 * v, a: 0.001 });
      s.tone(o, t + 0.045, { type: 'triangle', f: 4200 * p, dur: 0.09, vol: 0.04 * v });
      return 0.14;
    },
  },
  enemyDie: {
    gap: 40, max: 4, vr: VR,
    play(s, o, t, p, v) {
      s.tone(o, t, { type: 'square', f: 600 * p, f2: 90 * p, dur: 0.13, vol: 0.06 * v, fl: 'lowpass', fq: 3000 });
      s.noise(o, t, { dur: 0.14, vol: 0.06 * v, fl: 'lowpass', fq: 3500, fq2: 300 });
      return 0.16;
    },
  },
  hurt: {
    gap: 120, max: 1, vr: VR,
    play(s, o, t, p, v) {
      s.tone(o, t, { type: 'sawtooth', f: 240 * p, f2: 105 * p, dur: 0.13, vol: 0.1 * v, fl: 'lowpass', fq: 1500 });
      s.tone(o, t, { type: 'square', f: 78 * p, dur: 0.11, vol: 0.06 * v, fl: 'lowpass', fq: 600 });
      return 0.15;
    },
  },
  explosion: {
    gap: 60, max: 3, vr: VR,
    play(s, o, t, p, v) {
      s.noise(o, t, { dur: 0.6, vol: 0.12 * v, a: 0.003, fl: 'lowpass', fq: 5000 * p, fq2: 150, rate: 0.8 });
      s.tone(o, t, { type: 'sine', f: 100 * p, f2: 35 * p, dur: 0.35, vol: 0.13 * v });
      return 0.62;
    },
  },
  shatter: {
    gap: 50, max: 3, vr: VR,
    play(s, o, t, p, v) {
      s.noise(o, t, { dur: 0.25, vol: 0.07 * v, fl: 'highpass', fq: 5000 });
      for (let i = 0; i < 4; i++) {
        s.tone(o, t + i * 0.03, { type: 'sine', f: (3000 + Math.random() * 3000) * p, dur: 0.12, vol: 0.028 * v });
      }
      return 0.3;
    },
  },
  freeze: {
    gap: 120, max: 2, vr: VR_SOFT,
    play(s, o, t, p, v) {
      const sc = [0, 3, 5, 7, 10, 12, 15];
      for (let i = 0; i < 5; i++) {
        const n = sc[Math.floor(Math.random() * sc.length)];
        s.tone(o, t + i * 0.05, { type: 'sine', f: 2093 * p * st(n), dur: 0.2, vol: 0.032 * v });
      }
      s.noise(o, t, { dur: 0.4, vol: 0.03 * v, a: 0.06, fl: 'highpass', fq: 8000 });
      return 0.48;
    },
  },
  bomb: {
    gap: 150, max: 2, vr: VR,
    play(s, o, t, p, v) {
      s.tone(o, t, { type: 'sine', f: 90 * p, f2: 28 * p, dur: 0.9, vol: 0.34 * v });
      s.noise(o, t, { dur: 1.0, vol: 0.28 * v, fl: 'lowpass', fq: 2500 * p, fq2: 60, rate: 0.6 });
      s.tone(o, t, { type: 'square', f: 60 * p, f2: 30 * p, dur: 0.3, vol: 0.07 * v, fl: 'lowpass', fq: 300 });
      return 1.0;
    },
  },
  bossHit: {
    gap: 60, max: 2, vr: VR,
    play(s, o, t, p, v) {
      s.tone(o, t, { type: 'sine', f: 130 * p, f2: 48 * p, dur: 0.18, vol: 0.13 * v });
      s.noise(o, t, { dur: 0.08, vol: 0.06 * v, fl: 'lowpass', fq: 900 });
      return 0.2;
    },
  },
  // ---------- Beute ----------
  gem: {
    gap: 25, max: 4, vr: VR,
    play(s, o, t, p, v) {
      s.tone(o, t, { type: 'triangle', f: 1500 * p, f2: 2000 * p, dur: 0.045, vol: 0.05 * v });
      s.tone(o, t + 0.03, { type: 'sine', f: 3000 * p, dur: 0.08, vol: 0.035 * v });
      return 0.11;
    },
  },
  coin: {
    gap: 40, max: 3, vr: VR_SOFT,
    play(s, o, t, p, v) {
      s.tone(o, t, { type: 'p25', f: 1175 * p, dur: 0.05, vol: 0.045 * v, sus: 1, rel: 0.01 });
      s.tone(o, t + 0.05, { type: 'p25', f: 1568 * p, dur: 0.16, vol: 0.045 * v });
      return 0.21;
    },
  },
  pickup: {
    gap: 60, max: 3, vr: VR,
    play(s, o, t, p, v) {
      s.tone(o, t, { type: 'triangle', f: 520 * p, f2: 1040 * p, dur: 0.1, vol: 0.07 * v });
      s.tone(o, t + 0.06, { type: 'sine', f: 1560 * p, dur: 0.08, vol: 0.035 * v });
      return 0.14;
    },
  },
  heal: {
    gap: 150, max: 2, vr: VR_SOFT,
    play(s, o, t, p, v) {
      s.tone(o, t, { type: 'sine', f: 440 * p, f2: 880 * p, dur: 0.45, vol: 0.07 * v, a: 0.06 });
      s.tone(o, t + 0.05, { type: 'triangle', f: 660 * p, f2: 1320 * p, dur: 0.4, vol: 0.03 * v, a: 0.06 });
      return 0.47;
    },
  },
  magnet: {
    gap: 250, max: 1, vr: VR,
    play(s, o, t, p, v) {
      s.tone(o, t, { type: 'sawtooth', f: 180 * p, f2: 620 * p, dur: 0.5, vol: 0.12 * v, a: 0.3, fl: 'bandpass', fq: 400, fq2: 3200, Q: 4 });
      s.noise(o, t, { dur: 0.5, vol: 0.1 * v, a: 0.3, fl: 'bandpass', fq: 500, fq2: 4000, Q: 3 });
      return 0.52;
    },
  },
  relic: {
    gap: 400, max: 1, vip: true, vr: VR_SOFT,
    play(s, o, t, p, v) {
      const ch = [0, 3, 7, 14];
      for (let i = 0; i < ch.length; i++) {
        const f = 440 * p * st(ch[i]);
        const ti = t + i * 0.08;
        s.tone(o, ti, { type: 'sine', f, dur: 2.0, vol: 0.045 * v, a: 0.004 });
        s.tone(o, ti, { type: 'sine', f: f * 2.76, dur: 0.6, vol: 0.014 * v, a: 0.002 });
        s.tone(o, ti, { type: 'sine', f: f * 5.4, dur: 0.25, vol: 0.007 * v, a: 0.002 });
      }
      return 2.3;
    },
  },
  chest: {
    gap: 400, max: 1, vip: true, vr: VR_SOFT,
    play(s, o, t, p, v) {
      const n = 18;
      for (let i = 0; i < n; i++) {
        s.noise(o, t + i * 0.055, { dur: 0.05, vol: (0.015 + 0.055 * (i / n)) * v, fl: 'bandpass', fq: (1200 + i * 60) * p, Q: 1.2 });
      }
      s.tone(o, t, { type: 'triangle', f: 180 * p, f2: 720 * p, dur: 1.02, vol: 0.06 * v, a: 0.92 });
      return 1.05;
    },
  },
  chestOpen: {
    gap: 300, max: 1, vip: true, vr: VR_SOFT,
    play(s, o, t, p, v) {
      const ch = [0, 4, 7, 11, 14];
      for (let i = 0; i < ch.length; i++) {
        s.tone(o, t + i * 0.02, { type: 'p25', f: 523 * p * st(ch[i]), dur: 1.2, vol: 0.03 * v, a: 0.01 });
        s.tone(o, t + i * 0.02, { type: 'triangle', f: 1046 * p * st(ch[i]), dur: 0.9, vol: 0.02 * v, a: 0.01 });
      }
      const sp = [24, 28, 31, 36];
      for (let i = 0; i < sp.length; i++) {
        s.tone(o, t + 0.1 + i * 0.06, { type: 'sine', f: 523 * p * st(sp[i]), dur: 0.3, vol: 0.025 * v });
      }
      s.noise(o, t, { dur: 0.6, vol: 0.03 * v, a: 0.02, fl: 'highpass', fq: 6000 });
      return 1.25;
    },
  },
  evolve: {
    gap: 500, max: 1, vip: true, vr: VR_SOFT,
    play(s, o, t, p, v) {
      const lyd = [0, 2, 4, 6, 7, 9, 11, 12, 14, 16, 18, 19, 21, 23, 24];
      const b = 392 * p;
      for (let i = 0; i < lyd.length; i++) {
        const ti = t + i * 0.05;
        s.tone(o, ti, { type: 'p25', f: b * st(lyd[i]), dur: 0.22, vol: 0.04 * v });
        s.tone(o, ti, { type: 'triangle', f: b * 0.5 * st(lyd[i]), dur: 0.2, vol: 0.03 * v });
      }
      const ch = [0, 4, 7, 11, 14, 18];
      for (let i = 0; i < ch.length; i++) {
        const f = b * 2 * st(ch[i]);
        s.tone(o, t + 0.78 + i * 0.015, { type: 'sine', f, dur: 1.5, vol: 0.035 * v, a: 0.01 });
        s.tone(o, t + 0.78 + i * 0.015, { type: 'sine', f: f * 2, dur: 0.7, vol: 0.012 * v, a: 0.01 });
      }
      s.tone(o, t + 0.78, { type: 'triangle', f: b * 0.25, dur: 1.4, vol: 0.09 * v, a: 0.02 });
      s.noise(o, t, { dur: 1.0, vol: 0.04 * v, a: 0.75, fl: 'highpass', fq: 5000 });
      return 2.3;
    },
  },
  unlock: {
    gap: 200, max: 2, vip: true, vr: VR_SOFT,
    play(s, o, t, p, v) {
      const f = [1047, 1568, 2093];
      for (let i = 0; i < f.length; i++) s.tone(o, t + i * 0.06, { type: 'sine', f: f[i] * p, dur: 0.7, vol: 0.045 * v, a: 0.003 });
      s.tone(o, t, { type: 'triangle', f: 523 * p, dur: 0.4, vol: 0.03 * v });
      return 0.85;
    },
  },
  levelup: {
    gap: 200, max: 1, vip: true, vr: VR_SOFT,
    play(s, o, t, p, v) {
      const b = 523 * p;
      const arp = [0, 4, 7, 12, 16];
      for (let i = 0; i < arp.length; i++) s.tone(o, t + i * 0.07, { type: 'p25', f: b * st(arp[i]), dur: 0.12, vol: 0.06 * v });
      const ch = [12, 16, 19];
      for (let i = 0; i < ch.length; i++) s.tone(o, t + 0.36, { type: 'triangle', f: b * st(ch[i]), dur: 0.5, vol: 0.05 * v, a: 0.01 });
      s.tone(o, t + 0.36, { type: 'sine', f: b * 4, dur: 0.4, vol: 0.02 * v });
      return 0.9;
    },
  },
  // ---------- Bosse, Warnungen, Ende ----------
  boss: {
    gap: 800, max: 1, vip: true, vr: VR_SOFT,
    play(s, o, t, p, v) {
      for (let i = 0; i < 3; i++) {
        const ti = t + i * 0.5;
        s.tone(o, ti, { type: 'sawtooth', f: 110 * p, f2: 70 * p, dur: 0.45, vol: 0.11 * v, a: 0.02, fl: 'lowpass', fq: 700, fq2: 250 });
        s.tone(o, ti, { type: 'square', f: 55 * p, dur: 0.45, vol: 0.06 * v, a: 0.02, fl: 'lowpass', fq: 400 });
      }
      s.tone(o, t, { type: 'sine', f: 41 * p, dur: 1.7, vol: 0.16 * v, a: 0.3 });
      return 1.75;
    },
  },
  bossDie: {
    gap: 1000, max: 1, vip: true, vr: VR_SOFT,
    play(s, o, t, p, v) {
      s.noise(o, t, { dur: 2.6, vol: 0.24 * v, a: 0.01, fl: 'lowpass', fq: 5000, fq2: 80, rate: 0.7 });
      s.tone(o, t, { type: 'square', f: 880 * p, f2: 40 * p, dur: 2.2, vol: 0.05 * v, fl: 'lowpass', fq: 2200 });
      for (let i = 0; i < 5; i++) {
        s.tone(o, t + i * 0.32 + Math.random() * 0.08, { type: 'sine', f: 120 * p, f2: 40 * p, dur: 0.32, vol: 0.22 * v });
      }
      return 2.7;
    },
  },
  death: {
    gap: 1000, max: 1, vip: true, vr: VR_SOFT,
    play(s, o, t, p, v) {
      const line = [0, -2, -3, -5, -7, -8, -12];
      const b = 659 * p;
      for (let i = 0; i < line.length; i++) {
        const ti = t + i * 0.2;
        s.tone(o, ti, { type: 'triangle', f: b * st(line[i]), dur: 0.3, vol: 0.1 * v, a: 0.005 });
        // Glitch zwischen den Tönen
        s.tone(o, ti + 0.12, { type: 'square', f: 200 + Math.random() * 1800, dur: 0.025, vol: 0.022 * v, a: 0.001 });
      }
      s.tone(o, t + 1.4, { type: 'square', f: 110 * p, f2: 52 * p, dur: 0.8, vol: 0.06 * v, fl: 'lowpass', fq: 900, fq2: 200, vib: 40 });
      return 2.25;
    },
  },
  warn: {
    gap: 300, max: 1, vip: true, vr: VR_SOFT,
    play(s, o, t, p, v) {
      for (let i = 0; i < 4; i++) {
        s.tone(o, t + i * 0.14, { type: 'square', f: (i % 2 ? 660 : 880) * p, dur: 0.12, vol: 0.07 * v, sus: 0.9, rel: 0.02, fl: 'lowpass', fq: 2500 });
      }
      return 0.6;
    },
  },
  victory: {
    gap: 1000, max: 1, vip: true, vr: VR_SOFT,
    play(s, o, t, p, v) {
      const b = 523 * p;
      const up = [-5, 0, 4, 7];
      for (let i = 0; i < up.length; i++) s.tone(o, t + i * 0.1, { type: 'p25', f: b * st(up[i]), dur: 0.12, vol: 0.055 * v, sus: 0.8, rel: 0.03 });
      const ch = [12, 16, 19];
      for (let i = 0; i < ch.length; i++) s.tone(o, t + 0.45, { type: 'p25', f: b * st(ch[i]), dur: 0.9, vol: 0.04 * v, sus: 0.7, rel: 0.4 });
      s.tone(o, t + 0.45, { type: 'triangle', f: b / 4, dur: 0.9, vol: 0.09 * v, sus: 0.8, rel: 0.4 });
      return 1.4;
    },
  },
  // ---------- UI ----------
  click: {
    gap: 30, max: 3, vip: true, vr: VR_SOFT,
    play(s, o, t, p, v) {
      s.tone(o, t, { type: 'triangle', f: 1300 * p, dur: 0.035, vol: 0.05 * v });
      return 0.04;
    },
  },
  hover: {
    gap: 40, max: 2, vip: true, vr: VR_SOFT,
    play(s, o, t, p, v) {
      s.tone(o, t, { type: 'sine', f: 1900 * p, dur: 0.025, vol: 0.02 * v });
      return 0.03;
    },
  },
  back: {
    gap: 40, max: 2, vip: true, vr: VR_SOFT,
    play(s, o, t, p, v) {
      s.tone(o, t, { type: 'triangle', f: 900 * p, f2: 600 * p, dur: 0.07, vol: 0.05 * v });
      return 0.08;
    },
  },
  error: {
    gap: 100, max: 1, vip: true, vr: VR_SOFT,
    play(s, o, t, p, v) {
      s.tone(o, t, { type: 'square', f: 196 * p, dur: 0.08, vol: 0.04 * v, sus: 0.9, rel: 0.02, fl: 'lowpass', fq: 900 });
      s.tone(o, t + 0.1, { type: 'square', f: 165 * p, dur: 0.1, vol: 0.04 * v, sus: 0.9, rel: 0.03, fl: 'lowpass', fq: 900 });
      return 0.22;
    },
  },
  // ---------- Waffen (leise, laufen ständig) ----------
  shotPulse: {
    gap: 50, max: 3, vr: VR,
    play(s, o, t, p, v) {
      s.tone(o, t, { type: 'p25', f: 900 * p, f2: 450 * p, dur: 0.05, vol: 0.022 * v, fl: 'lowpass', fq: 3500 });
      return 0.06;
    },
  },
  shotLaser: {
    gap: 50, max: 3, vr: VR,
    play(s, o, t, p, v) {
      s.tone(o, t, { type: 'square', f: 1600 * p, f2: 900 * p, dur: 0.07, vol: 0.018 * v, fl: 'lowpass', fq: 3000 });
      return 0.08;
    },
  },
  shotZap: {
    gap: 50, max: 3, vr: VR,
    play(s, o, t, p, v) {
      s.noise(o, t, { dur: 0.04, vol: 0.03 * v, fl: 'bandpass', fq: 3200 * p, Q: 2 });
      s.tone(o, t, { type: 'square', f: 1400 * p, f2: 2200 * p, dur: 0.03, vol: 0.012 * v, fl: 'lowpass', fq: 4000 });
      return 0.05;
    },
  },
  shotThrow: {
    gap: 55, max: 3, vr: VR,
    play(s, o, t, p, v) {
      s.noise(o, t, { dur: 0.09, vol: 0.055 * v, a: 0.02, fl: 'bandpass', fq: 600 * p, fq2: 1600 * p, Q: 1.5 });
      return 0.1;
    },
  },
  shotFire: {
    gap: 55, max: 3, vr: VR,
    play(s, o, t, p, v) {
      s.noise(o, t, { dur: 0.12, vol: 0.035 * v, a: 0.01, fl: 'lowpass', fq: 1400 * p, fq2: 400, rate: 0.7 });
      return 0.13;
    },
  },
  shotIce: {
    gap: 50, max: 3, vr: VR,
    play(s, o, t, p, v) {
      s.tone(o, t, { type: 'sine', f: 2600 * p, f2: 3300 * p, dur: 0.05, vol: 0.022 * v });
      s.tone(o, t + 0.015, { type: 'triangle', f: 5200 * p, dur: 0.03, vol: 0.008 * v });
      return 0.06;
    },
  },
  shotShadow: {
    gap: 55, max: 3, vr: VR,
    play(s, o, t, p, v) {
      s.tone(o, t, { type: 'sine', f: 320 * p, f2: 120 * p, dur: 0.12, vol: 0.03 * v, a: 0.005 });
      s.noise(o, t, { dur: 0.08, vol: 0.015 * v, fl: 'lowpass', fq: 500 });
      return 0.13;
    },
  },
  shotWind: {
    gap: 60, max: 3, vr: VR,
    play(s, o, t, p, v) {
      s.noise(o, t, { dur: 0.15, vol: 0.045 * v, a: 0.04, fl: 'bandpass', fq: 700 * p, fq2: 2200 * p, Q: 1.2 });
      return 0.16;
    },
  },
  shotVirus: {
    gap: 55, max: 3, vr: VR,
    play(s, o, t, p, v) {
      s.tone(o, t, { type: 'square', f: 420 * p, dur: 0.03, vol: 0.016 * v, sus: 1, rel: 0.005, fl: 'lowpass', fq: 2000 });
      s.tone(o, t + 0.03, { type: 'square', f: 300 * p, f2: 360 * p, dur: 0.04, vol: 0.016 * v, fl: 'lowpass', fq: 2000 });
      return 0.075;
    },
  },
  shotStrike: {
    gap: 55, max: 3, vr: VR,
    play(s, o, t, p, v) {
      s.noise(o, t, { dur: 0.04, vol: 0.03 * v, fl: 'highpass', fq: 2500 });
      s.tone(o, t, { type: 'triangle', f: 170 * p, f2: 90 * p, dur: 0.08, vol: 0.028 * v });
      return 0.09;
    },
  },
  enemyShot: {
    gap: 50, max: 3, vr: VR,
    play(s, o, t, p, v) {
      s.tone(o, t, { type: 'square', f: 1300 * p, f2: 480 * p, dur: 0.07, vol: 0.022 * v, fl: 'lowpass', fq: 3500 });
      return 0.08;
    },
  },
  teleport: {
    gap: 120, max: 2, vr: VR,
    play(s, o, t, p, v) {
      s.tone(o, t, { type: 'sawtooth', f: 220 * p, f2: 1800 * p, dur: 0.4, vol: 0.13 * v, a: 0.02, fl: 'bandpass', fq: 300, fq2: 4000, Q: 6 });
      s.tone(o, t, { type: 'sawtooth', f: 226 * p, f2: 1830 * p, dur: 0.4, vol: 0.13 * v, a: 0.02, fl: 'bandpass', fq: 4000, fq2: 300, Q: 6 });
      return 0.42;
    },
  },
  telegraph: {
    gap: 100, max: 3, vr: VR,
    play(s, o, t, p, v) {
      s.tone(o, t, { type: 'triangle', f: 180 * p, f2: 560 * p, dur: 0.42, vol: 0.03 * v, a: 0.36 });
      return 0.44;
    },
  },
};

interface Slot { last: number; ends: Float64Array }

export class SfxBank {
  private readonly slots = new Map<string, Slot>();
  private readonly pool = new Float64Array(GLOBAL_VOICES);

  constructor(private readonly s: Synth, private readonly out: AudioNode) {
    for (const k of Object.keys(DEFS)) this.slots.set(k, { last: -1e9, ends: new Float64Array(DEFS[k as Sfx].max) });
  }

  play(name: Sfx, opts?: SfxOpts): void {
    if (this.s.ctx.state !== 'running') return;
    this.playAt(name, this.s.ctx.currentTime, performance.now(), opts);
  }

  /** Effekt zu einer festen Zeit planen (ms = Uhr für die Mindestpause); auch für Offline-Rendern (Trailer) */
  playAt(name: Sfx, now: number, ms: number, opts?: SfxOpts): void {
    const d = DEFS[name];
    if (d === undefined) return;
    const sl = this.slots.get(name)!;
    if (ms - sl.last < d.gap) return;
    const ends = sl.ends;
    let slot = -1;
    for (let i = 0; i < ends.length; i++) if (ends[i] <= now) { slot = i; break; }
    if (slot < 0) return;
    let g = -1;
    if (!d.vip) {
      const pool = this.pool;
      for (let i = 0; i < GLOBAL_VOICES; i++) if (pool[i] <= now) { g = i; break; }
      if (g < 0) return;
    }
    let v = opts?.vol ?? 1;
    if (!(v > 0)) return;
    if (v > 4) v = 4;
    let p = opts?.pitch ?? 1;
    if (!(p > 0)) p = 1;
    p = Math.min(4, Math.max(0.25, p)) * (1 + (Math.random() * 2 - 1) * d.vr);
    sl.last = ms;
    const dur = d.play(this.s, this.out, now, p, v);
    ends[slot] = now + dur;
    if (g >= 0) this.pool[g] = now + dur;
  }

  /** Belegte Plätze im globalen Pool (Debug) */
  busy(): number {
    const now = this.s.ctx.currentTime;
    let n = 0;
    for (let i = 0; i < GLOBAL_VOICES; i++) if (this.pool[i] > now) n++;
    return n;
  }
}

export const SFX_NAMES = Object.keys(DEFS) as Sfx[];
