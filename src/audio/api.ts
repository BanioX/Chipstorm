/** Schnittstelle der Audio-Schicht. Umsetzung in src/audio/audio.ts (WebAudio, alles prozedural). */
export type Sfx =
  | 'hit' | 'crit' | 'enemyDie' | 'gem' | 'coin' | 'pickup' | 'levelup' | 'chest' | 'chestOpen' | 'evolve'
  | 'boss' | 'bossHit' | 'bossDie' | 'death' | 'hurt' | 'explosion' | 'shatter' | 'freeze' | 'heal' | 'magnet'
  | 'bomb' | 'relic' | 'warn' | 'victory' | 'unlock' | 'click' | 'hover' | 'back' | 'error'
  | 'shotPulse' | 'shotLaser' | 'shotZap' | 'shotThrow' | 'shotFire' | 'shotIce' | 'shotShadow' | 'shotWind'
  | 'shotVirus' | 'shotStrike' | 'enemyShot' | 'teleport' | 'telegraph';
export type Track = 'none' | 'title' | 'hall' | 'cooling' | 'voltage' | 'neural' | 'boss' | 'victory' | 'gameover';
export interface SfxOpts { pitch?: number; vol?: number; }
export interface AudioApi {
  /** Bei der ersten Nutzergeste aufrufen (AudioContext anlegen/fortsetzen). Mehrfach aufrufbar. */
  unlock(): void;
  sfx(name: Sfx, opts?: SfxOpts): void;
  /** Musik wechseln (weich überblenden). Gleicher Track = nichts tun. */
  music(track: Track): void;
  /** 0..1: Intensität der Stage-Musik (wächst mit der Spielzeit: mehr Spuren, dichter, schneller) */
  setIntensity(v: number): void;
  /** Lautstärken 0..1 */
  setVolumes(music: number, sfx: number): void;
  /** Pausiert/fortsetzt alles (z. B. Tab versteckt) */
  setPaused(p: boolean): void;
  /** Musik gedämpft (Pausenmenü, Level-up) */
  setDucked(d: boolean): void;
}
