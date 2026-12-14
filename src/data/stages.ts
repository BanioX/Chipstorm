import type { StageDef, StageEvent, WaveSeg } from '../core/types';

/**
 * Stages mit Zeitachsen für den Wellen-Direktor (src/core/director.ts).
 * Spalten je Abschnitt: von–bis (Minuten), Spawns/s (Anfang, Ende), max. gleichzeitig, Leben-Faktor, Elite-Chance, Mischung.
 * Bosse kommen fest bei 10, 20 und 30 Minuten (bosses[0..2]); der dritte beendet den Lauf als Sieg.
 */
const seg = (from: number, to: number, r0: number, r1: number, max: number, hp: number, elite: number, mix: [string, number][]): WaveSeg =>
  ({ from, to, rate: [r0, r1], max, hp, elite, mix });

const ev = (min: number, type: StageEvent['type'], enemy: string, n: number): StageEvent => ({ at: Math.round(min * 60), type, enemy, n });

export const STAGES: StageDef[] = [
  {
    id: 'hall', music: 'hall', feature: 'pillars', bosses: ['rack', 'hydra', 'root'], relics: ['dice', 'bin'],
    bg: '#0d0f1a', ambient: 0x9fb4ff, accent: 0x00ffd0,
    waves: [
      seg(0, 1, 1.0, 1.6, 40, 1.0, 0, [['spam', 10], ['bug', 4]]),
      seg(1, 3, 1.6, 2.6, 80, 1.1, 0.002, [['spam', 8], ['bug', 6], ['drone', 4]]),
      seg(3, 5, 2.4, 3.2, 120, 1.25, 0.003, [['spam', 5], ['drone', 6], ['cookie', 3], ['printer', 2]]),
      seg(5, 7, 3.2, 4.0, 160, 1.55, 0.004, [['drone', 5], ['cookie', 4], ['printer', 3], ['popup', 3], ['battery', 3]]),
      seg(7, 10, 4.0, 4.8, 200, 2.1, 0.005, [['bug', 6], ['cable', 2], ['popup', 3], ['battery', 4], ['patch', 1], ['miner', 1]]),
      seg(10, 13, 4.6, 5.8, 240, 3.2, 0.006, [['drone', 6], ['cable', 3], ['proxy', 2], ['printer', 3], ['miner', 2]]),
      seg(13, 16, 5.8, 6.8, 300, 4.2, 0.007, [['spam', 6], ['captcha', 3], ['proxy', 3], ['battery', 4], ['patch', 2], ['trojan', 1]]),
      seg(16, 20, 6.8, 7.8, 360, 5.6, 0.008, [['bug', 8], ['cable', 3], ['loader', 1], ['popup', 4], ['trojan', 2], ['patch', 2]]),
      seg(20, 23, 7.2, 8.2, 420, 6.4, 0.009, [['drone', 6], ['captcha', 4], ['loader', 2], ['printer', 4], ['proxy', 3]]),
      seg(23, 26, 8.2, 9.2, 480, 7.8, 0.01, [['spam', 6], ['loader', 3], ['trojan', 3], ['battery', 5], ['patch', 2], ['captcha', 3]]),
      seg(26, 30, 9.2, 10.2, 560, 9.4, 0.012, [['bug', 8], ['loader', 4], ['cable', 4], ['proxy', 3], ['popup', 4], ['miner', 2]]),
      seg(30, 40, 8, 8, 560, 11, 0.012, [['bug', 6], ['loader', 4], ['captcha', 4]]),
    ],
    events: [ev(3.5, 'rush', 'bug', 40), ev(6, 'encircle', 'spam', 36), ev(8.5, 'elitehunt', 'cable', 3), ev(12.5, 'formation', 'drone', 24),
      ev(15, 'rush', 'drone', 60), ev(17.5, 'encircle', 'captcha', 30), ev(22.5, 'elitehunt', 'loader', 4), ev(25, 'formation', 'popup', 32), ev(27.5, 'rush', 'bug', 90)],
  },
  {
    id: 'cooling', music: 'cooling', feature: 'fog', bosses: ['compressor', 'leviathan', 'zero'], relics: ['lens', 'timecap'], unlock: 'a_clear_hall',
    bg: '#081626', ambient: 0x8fe8ff, accent: 0x8fe8ff,
    waves: [
      seg(0, 1, 1.1, 1.8, 50, 1.2, 0, [['drone', 8], ['crumb', 4]]),
      seg(1, 3, 1.8, 2.8, 90, 1.4, 0.002, [['drone', 6], ['spider', 4], ['cookie', 3]]),
      seg(3, 5, 2.8, 3.6, 130, 1.8, 0.003, [['spider', 5], ['vacuum', 3], ['fridge', 2], ['ghost', 2]]),
      seg(5, 7, 3.6, 4.4, 170, 2.3, 0.004, [['drone', 5], ['fridge', 3], ['ghost', 4], ['patch', 1], ['cookie', 3]]),
      seg(7, 10, 4.4, 5.3, 220, 3.0, 0.005, [['spider', 6], ['proxy', 2], ['vacuum', 4], ['dog', 2], ['fridge', 2]]),
      seg(10, 13, 5.0, 6.2, 260, 4.0, 0.006, [['ghost', 6], ['captcha', 3], ['dog', 3], ['patch', 2], ['banner', 1]]),
      seg(13, 16, 6.2, 7.2, 320, 5.3, 0.007, [['spider', 6], ['fridge', 4], ['proxy', 3], ['banner', 2], ['cookie', 3]]),
      seg(16, 20, 7.2, 8.2, 380, 7.0, 0.008, [['drone', 8], ['dog', 4], ['captcha', 3], ['ghost', 4], ['patch', 2]]),
      seg(20, 23, 7.6, 8.6, 440, 8.0, 0.009, [['spider', 6], ['fridge', 4], ['loader', 2], ['banner', 2], ['vacuum', 4]]),
      seg(23, 26, 8.6, 9.6, 500, 10, 0.01, [['ghost', 6], ['loader', 3], ['dog', 4], ['proxy', 3], ['patch', 2]]),
      seg(26, 30, 9.6, 10.8, 580, 12.5, 0.012, [['spider', 8], ['loader', 4], ['captcha', 4], ['fridge', 4], ['banner', 2]]),
      seg(30, 40, 8, 8, 580, 14, 0.012, [['spider', 6], ['loader', 4], ['fridge', 4]]),
    ],
    events: [ev(3, 'formation', 'vacuum', 20), ev(6, 'rush', 'spider', 50), ev(8.5, 'elitehunt', 'fridge', 3), ev(12, 'encircle', 'ghost', 36),
      ev(15, 'formation', 'vacuum', 32), ev(18, 'rush', 'dog', 30), ev(22.5, 'elitehunt', 'loader', 4), ev(25, 'encircle', 'captcha', 40), ev(27.5, 'formation', 'vacuum', 44)],
  },
  {
    id: 'voltage', music: 'voltage', feature: 'cracks', bosses: ['transformer', 'arc', 'moloch'], relics: ['revive', 'goldchip'], unlock: 'a_clear_cooling',
    bg: '#1a0b0c', ambient: 0xffb08a, accent: 0xff7a45,
    waves: [
      seg(0, 1, 1.2, 2.0, 60, 1.4, 0, [['bug', 8], ['battery', 3]]),
      seg(1, 3, 2.0, 3.0, 100, 1.7, 0.002, [['bug', 6], ['battery', 4], ['toaster', 2]]),
      seg(3, 5, 3.0, 3.8, 140, 2.2, 0.003, [['spider', 4], ['toaster', 3], ['dog', 3], ['battery', 3]]),
      seg(5, 7, 3.8, 4.6, 180, 2.8, 0.004, [['bug', 6], ['cable', 2], ['toaster', 3], ['trojan', 2], ['miner', 2]]),
      seg(7, 10, 4.6, 5.6, 230, 3.6, 0.005, [['spider', 5], ['dog', 4], ['battery', 5], ['proxy', 2], ['patch', 1]]),
      seg(10, 13, 5.4, 6.6, 280, 4.8, 0.006, [['bug', 8], ['loader', 2], ['toaster', 4], ['deepfake', 2], ['trojan', 2]]),
      seg(13, 16, 6.6, 7.6, 340, 6.3, 0.007, [['spider', 6], ['cable', 3], ['dog', 4], ['proxy', 3], ['miner', 2]]),
      seg(16, 20, 7.6, 8.6, 400, 8.3, 0.008, [['battery', 8], ['loader', 2], ['deepfake', 3], ['toaster', 4], ['patch', 2]]),
      seg(20, 23, 8.2, 9.4, 460, 11, 0.009, [['bug', 8], ['captcha', 3], ['dog', 4], ['trojan', 3], ['proxy', 3]]),
      seg(23, 26, 9.4, 10.6, 540, 14, 0.01, [['spider', 7], ['loader', 4], ['deepfake', 3], ['battery', 5], ['patch', 2]]),
      seg(26, 30, 10.6, 12, 600, 18, 0.012, [['bug', 9], ['loader', 4], ['cable', 4], ['toaster', 4], ['dog', 4]]),
      seg(30, 40, 9, 9, 600, 20, 0.012, [['bug', 6], ['loader', 4], ['dog', 4]]),
    ],
    events: [ev(3.5, 'rush', 'battery', 40), ev(6, 'encircle', 'bug', 44), ev(8.5, 'elitehunt', 'dog', 3), ev(12.5, 'rush', 'dog', 36),
      ev(15, 'encircle', 'battery', 40), ev(17.5, 'formation', 'spider', 30), ev(22.5, 'elitehunt', 'loader', 5), ev(25, 'rush', 'bug', 100), ev(27.5, 'encircle', 'cable', 36)],
  },
  {
    id: 'neural', music: 'neural', feature: 'portals', bosses: ['hallu', 'gradient', 'omni'], relics: ['codex', 'magnet'], unlock: 'a_clear_voltage',
    bg: '#12081e', ambient: 0xd7a8ff, accent: 0xff6be6,
    waves: [
      seg(0, 1, 1.3, 2.1, 60, 1.6, 0, [['ghost', 6], ['popup', 4]]),
      seg(1, 3, 2.1, 3.1, 110, 2.0, 0.002, [['ghost', 5], ['popup', 4], ['spider', 3]]),
      seg(3, 5, 3.1, 4.0, 150, 2.6, 0.003, [['spider', 4], ['deepfake', 2], ['vacuum', 3], ['banner', 1]]),
      seg(5, 7, 4.0, 4.8, 190, 3.3, 0.004, [['ghost', 5], ['popup', 4], ['patch', 2], ['deepfake', 2], ['dog', 2]]),
      seg(7, 10, 4.8, 5.8, 240, 4.3, 0.005, [['spider', 5], ['banner', 2], ['captcha', 2], ['vacuum', 4], ['trojan', 2]]),
      seg(10, 13, 5.6, 6.8, 290, 5.6, 0.006, [['ghost', 7], ['deepfake', 3], ['dog', 3], ['patch', 2], ['proxy', 2]]),
      seg(13, 16, 6.8, 7.8, 350, 7.4, 0.007, [['popup', 6], ['loader', 2], ['banner', 2], ['captcha', 3], ['trojan', 2]]),
      seg(16, 20, 7.8, 8.8, 410, 9.8, 0.008, [['spider', 7], ['deepfake', 4], ['dog', 4], ['patch', 2], ['vacuum', 4]]),
      seg(20, 23, 8.4, 9.6, 480, 13, 0.009, [['ghost', 7], ['loader', 3], ['banner', 3], ['proxy', 3], ['captcha', 3]]),
      seg(23, 26, 9.6, 10.8, 560, 17, 0.01, [['spider', 7], ['deepfake', 4], ['loader', 4], ['trojan', 3], ['patch', 2]]),
      seg(26, 30, 10.8, 12.5, 600, 22, 0.012, [['ghost', 9], ['loader', 5], ['dog', 4], ['deepfake', 4], ['banner', 2]]),
      seg(30, 40, 9, 9, 600, 24, 0.012, [['ghost', 6], ['loader', 4], ['deepfake', 4]]),
    ],
    events: [ev(3, 'encircle', 'ghost', 40), ev(6, 'formation', 'vacuum', 30), ev(8.5, 'elitehunt', 'deepfake', 3), ev(12, 'rush', 'spider', 70),
      ev(15, 'encircle', 'popup', 48), ev(17.5, 'formation', 'vacuum', 40), ev(22.5, 'elitehunt', 'loader', 5), ev(25, 'rush', 'ghost', 100), ev(27.5, 'encircle', 'deepfake', 36)],
  },
];
export const STAGE_BY_ID: Record<string, StageDef> = Object.fromEntries(STAGES.map((s) => [s.id, s]));

/** Hart-Modus: Faktoren auf Gegner, Belohnung */
export const HARD = { hp: 1.7, dmg: 1.5, speed: 1.1, rate: 1.3, gold: 1.6, xp: 1.0 };
/** Spielzeit bis zum Endboss in Sekunden */
export const RUN_LENGTH = 30 * 60;
/**
 * Stellschrauben des Direktors für alle Stages (Balance-Simulation: scripts/sim.ts, Ergebnis in docs/BALANCE.md).
 * rate/hp wachsen mit der Laufzeit t (Sekunden); max skaliert die Obergrenze gleichzeitiger Gegner der Abschnitte.
 */
export const DIRECTOR = {
  rate: (t: number): number => 1 + (t / 1800) * 1.2,
  hp: (t: number): number => 1 + (t / 1800) * 0.4,
  max: 1.5,
  cap: 640,
};
export const BOSS_TIMES = [10 * 60, 20 * 60, 30 * 60];
