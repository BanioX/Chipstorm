/** Gemeinsame Typen für Daten und Kern. Keine Abhängigkeit zu Phaser oder DOM. */

export type Element = 'none' | 'fire' | 'ice' | 'volt' | 'virus' | 'light' | 'shadow' | 'wind';
export const ELEMENTS: Element[] = ['none', 'fire', 'ice', 'volt', 'virus', 'light', 'shadow', 'wind'];

export type StatKey =
  | 'might' | 'area' | 'speed' | 'duration' | 'amount' | 'cooldown' | 'move' | 'maxHp' | 'regen' | 'armor'
  | 'magnet' | 'luck' | 'growth' | 'greed' | 'crit' | 'revive' | 'status';
export type Stats = Record<StatKey, number>;

/** Grundwerte jedes Laufs, bevor Figur, Passive und Shop wirken */
export const BASE_STATS: Stats = {
  might: 1, area: 1, speed: 1, duration: 1, amount: 0, cooldown: 1, move: 1, maxHp: 100, regen: 0, armor: 0,
  magnet: 1, luck: 1, growth: 1, greed: 1, crit: 0.05, revive: 0, status: 1,
};

/** Bewegungs-/Verhaltensmuster eines Waffen-Geschosses */
export type Behavior =
  | 'projectile' | 'orbit' | 'aura' | 'beam' | 'chain' | 'boomerang' | 'trap' | 'summon' | 'zone' | 'strike'
  | 'rear' | 'cone' | 'homing' | 'ring' | 'slash' | 'lob' | 'spiral' | 'helix'
  | 'plasmanet' | 'thermo' | 'eclipse' | 'botnet' | 'moebius';

export interface WeaponStats {
  dmg: number; cooldown: number; amount: number; area: number; speed: number; duration: number;
  pierce: number; knock: number; extra: number; crit: number;
}
export type WeaponLevel = Partial<WeaponStats>;

export interface WeaponDef {
  id: string;
  behavior: Behavior;
  element: Element;
  /** Atlas-Frame des Geschosses */
  sprite: string;
  /** Grundwerte auf Stufe 1 */
  base: WeaponStats;
  /** Änderungen je Stufe ab Stufe 2 (Index 0 = Stufe 2), additiv */
  levels: WeaponLevel[];
  /** Evolution: diese Passive besitzen + Maximalstufe + Boss-Truhe */
  evo?: { passive: string; into: string };
  /** true für Evolutionen und Fusionen (nicht als neue Waffe im Level-up) */
  special?: 'evo' | 'fusion';
  /** Geräusch beim Auslösen */
  sfx: string;
  /** Gewicht in der Level-up-Auswahl */
  weight: number;
  /** Freischaltung über Erfolg (sonst von Anfang an verfügbar) */
  unlock?: string;
}

export interface FusionDef { id: string; a: string; b: string; into: string; }

export interface PassiveDef { id: string; stat: StatKey; /** Wert je Stufe (kumulativ addiert) */ per: number[]; weight: number; unlock?: string; }

export type EnemyAI =
  | 'chase' | 'tank' | 'ranged' | 'explode' | 'split' | 'teleport' | 'heal' | 'shield' | 'charge' | 'orbit'
  | 'summon' | 'thief' | 'phase' | 'mirror';

export interface EnemyDef {
  id: string;
  ai: EnemyAI;
  hp: number;
  speed: number;
  /** Kontaktschaden je Treffer */
  dmg: number;
  /** Kollisionsradius */
  radius: number;
  /** Sprite-Kantenlänge */
  size: number;
  /** Erfahrung (bestimmt die Kristallgröße) */
  xp: number;
  /** 0 = fliegt bei Rückstoß weit, 1 = unbeweglich */
  mass: number;
  armor?: number;
  /** Zusatzwerte je Verhalten (Reichweite, Takt, Geschoss, Kinder …) */
  p?: Record<string, number | string>;
  /** Farbe der Splitter beim Zerfall (Palettenindex) */
  shard: number;
}

export type BossAttack =
  | { t: 'ring'; n: number; speed: number; dmg: number; sprite?: string }
  | { t: 'spiral'; arms: number; rate: number; time: number; speed: number; dmg: number; turn: number }
  | { t: 'aimed'; n: number; spread: number; speed: number; dmg: number; volleys: number }
  | { t: 'charge'; speed: number; time: number; dmg: number }
  | { t: 'slam'; n: number; radius: number; dmg: number; delay: number }
  | { t: 'summon'; enemy: string; n: number }
  | { t: 'beam'; n: number; len: number; width: number; dmg: number; time: number; sweep: number }
  | { t: 'mines'; n: number; radius: number; dmg: number; delay: number; spread: number }
  | { t: 'teleport' }
  | { t: 'nova'; speed: number; dmg: number; gap: number };

export interface BossPhase { below: number; every: number; speed: number; attacks: BossAttack[]; }
export interface BossDef {
  id: string; hp: number; speed: number; dmg: number; radius: number; w: number; h: number;
  phases: BossPhase[]; shard: number; final?: boolean; telegraph: number;
}

export interface WaveSeg {
  /** Minuten */ from: number; to: number;
  /** Spawns pro Sekunde (Anfang → Ende des Abschnitts) */ rate: [number, number];
  /** Obergrenze gleichzeitig lebender Gegner */ max: number;
  /** Leben-Faktor */ hp: number;
  /** Elite-Chance je Spawn */ elite: number;
  mix: [string, number][];
}
export type StageEventType = 'encircle' | 'rush' | 'elitehunt' | 'formation';
export interface StageEvent { at: number; type: StageEventType; enemy: string; n: number; }

export type StageFeature = 'pillars' | 'fog' | 'cracks' | 'portals';
export interface StageDef {
  id: string; music: string; feature: StageFeature; bosses: [string, string, string];
  waves: WaveSeg[]; events: StageEvent[]; relics: string[];
  /** Hintergrundfarbe (CSS) und Grundlicht für die Darstellung */
  bg: string; ambient: number; accent: number;
  unlock?: string;
}

export interface CharacterDef {
  id: string; weapon: string;
  stats: Partial<Stats>;
  /** wachsender Bonus: alle `every` Stufen +`per` auf `stat`, höchstens `max` */
  bonus: { stat: StatKey; per: number; every: number; max: number };
  price: number; unlock?: string; color: number;
}

export type RelicEffect = 'reroll' | 'banish' | 'fourth' | 'revive' | 'coins' | 'hints' | 'timestop' | 'pulse';
export interface RelicDef { id: string; effect: RelicEffect; stage: string; unlock?: string; }

export type ItemId = 'heal' | 'magnet' | 'bomb' | 'freeze' | 'gold' | 'chest' | 'coin';
export interface ItemDef { id: ItemId; sprite: string; chance: number; requires?: RelicEffect; }

export interface ShopDef { id: string; stat?: StatKey; special?: 'reroll' | 'skip' | 'banish'; per: number; max: number; cost: number; growth: number; }

export type AchievementKind =
  | 'kills' | 'killsRun' | 'time' | 'level' | 'bosses' | 'clear' | 'clearHard' | 'evolve' | 'fusion' | 'gold'
  | 'goldRun' | 'runs' | 'relics' | 'weaponMax' | 'chars' | 'shop' | 'elites' | 'charTime' | 'noHit' | 'items'
  | 'combo' | 'chests' | 'codex' | 'damage';
export interface AchievementDef {
  id: string; kind: AchievementKind; target: number;
  /** z. B. Stage-ID bei clear, Figur bei charTime */
  arg?: string;
  unlocks?: { type: 'char' | 'weapon' | 'stage' | 'relic' | 'passive'; id: string };
  gold: number;
}
