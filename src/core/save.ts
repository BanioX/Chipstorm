/**
 * Spielstand: versioniert, mit Migration. Rein (keine Speicher-API) – lesen/schreiben macht platform/storage.ts.
 * Neues Feld: Standardwert in fresh() und, falls nötig, Umzug in migrate() mit neuer SAVE_VERSION.
 */
import { ACHIEVEMENTS, ACH_BY_ID } from '../data/achievements';
import { CHARACTERS } from '../data/characters';
import { SHOP, SHOP_BY_ID, shopPrice } from '../data/shop';
import { WEAPONS } from '../data/weapons';
import { PASSIVES } from '../data/passives';
import { ENEMIES } from '../data/enemies';
import { BOSSES } from '../data/bosses';
import { RELICS } from '../data/relics';
import type { AchievementDef } from './types';
import type { RunStats } from './world';

export const SAVE_VERSION = 3;
export type Action = 'up' | 'down' | 'left' | 'right' | 'pause' | 'confirm' | 'debug';
export const DEFAULT_KEYS: Record<Action, string[]> = {
  up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  pause: ['Escape', 'KeyP'], confirm: ['Enter', 'Space'], debug: ['F3', 'Backquote'],
};
export interface Settings {
  music: number; sfx: number; shake: boolean; dmgNumbers: boolean; enemyBars: boolean; reduceFlash: boolean; colorblind: boolean;
  uiScale: number; lang: 'auto' | 'de' | 'en'; keys: Record<Action, string[]>; showFps: boolean;
}
export interface Codex { weapons: string[]; passives: string[]; enemies: string[]; bosses: string[]; relics: string[]; items: string[]; }
export interface LifeStats {
  kills: number; runs: number; bosses: number; evolutions: number; fusions: number; elites: number; items: number; combos: number; chests: number;
  damage: number; timePlayed: number; bestTime: number; bestKills: number; bestLevel: number; bestGold: number; bestNoHit: number; weaponMax: number;
}
export interface SaveData {
  version: number;
  gold: number; goldTotal: number;
  shop: Record<string, number>;
  chars: string[]; stages: string[]; cleared: string[]; hardCleared: string[];
  weapons: string[]; passives: string[]; relicsUnlocked: string[]; relics: string[];
  achievements: string[];
  codex: Codex; stats: LifeStats; settings: Settings;
  tutorialDone: boolean; lastChar: string; lastStage: string;
}

export function freshSettings(): Settings {
  return { music: 0.7, sfx: 0.8, shake: true, dmgNumbers: true, enemyBars: true, reduceFlash: false, colorblind: false, uiScale: 1, lang: 'auto', keys: structuredClone(DEFAULT_KEYS), showFps: false };
}
export function fresh(): SaveData {
  return {
    version: SAVE_VERSION, gold: 0, goldTotal: 0, shop: {},
    chars: ['bit'], stages: ['hall'], cleared: [], hardCleared: [],
    weapons: [], passives: [], relicsUnlocked: [], relics: [], achievements: [],
    codex: { weapons: [], passives: [], enemies: [], bosses: [], relics: [], items: [] },
    stats: { kills: 0, runs: 0, bosses: 0, evolutions: 0, fusions: 0, elites: 0, items: 0, combos: 0, chests: 0, damage: 0, timePlayed: 0, bestTime: 0, bestKills: 0, bestLevel: 0, bestGold: 0, bestNoHit: 0, weaponMax: 0 },
    settings: freshSettings(), tutorialDone: false, lastChar: 'bit', lastStage: 'hall',
  };
}

/**
 * Alte Stände auf die aktuelle Version bringen.
 * v1: hatte `coins` statt `gold` und keine Einstellungen.
 * v2: Kodex als ein flaches Array `seen`; Tasten als einzelner String je Aktion.
 * v3: aktuelle Form.
 */
export function migrate(raw: unknown): SaveData {
  const base = fresh();
  if (!raw || typeof raw !== 'object') return base;
  const s = { ...(raw as Record<string, unknown>) };
  let v = Number(s.version ?? 1);
  if (v < 2) {
    if (typeof s.coins === 'number') { s.gold = s.coins; delete s.coins; }
    s.settings = s.settings ?? {};
    v = 2;
  }
  if (v < 3) {
    const seen = Array.isArray(s.seen) ? (s.seen as string[]) : [];
    const codex = base.codex;
    for (const id of seen) {
      if (WEAPONS.some((w) => w.id === id)) codex.weapons.push(id);
      else if (PASSIVES.some((p) => p.id === id)) codex.passives.push(id);
      else if (ENEMIES.some((e) => e.id === id)) codex.enemies.push(id);
      else if (BOSSES.some((b) => b.id === id)) codex.bosses.push(id);
      else if (RELICS.some((r) => r.id === id)) codex.relics.push(id);
    }
    s.codex = codex; delete s.seen;
    const st = (s.settings ?? {}) as Record<string, unknown>;
    if (st.keys && typeof st.keys === 'object') {
      const k = st.keys as Record<string, unknown>;
      for (const a in k) if (typeof k[a] === 'string') k[a] = [k[a]];
    }
    v = 3;
  }
  // Mit Standardwerten zusammenführen (neue Felder bekommen Defaults)
  const out: SaveData = {
    ...base, ...(s as Partial<SaveData>),
    codex: { ...base.codex, ...((s.codex as Partial<Codex>) ?? {}) },
    stats: { ...base.stats, ...((s.stats as Partial<LifeStats>) ?? {}) },
    settings: { ...base.settings, ...((s.settings as Partial<Settings>) ?? {}), keys: { ...base.settings.keys, ...(((s.settings as Partial<Settings>)?.keys) ?? {}) } },
    version: SAVE_VERSION,
  };
  if (!out.chars.includes('bit')) out.chars.unshift('bit');
  if (!out.stages.includes('hall')) out.stages.unshift('hall');
  if (typeof out.gold !== 'number' || !isFinite(out.gold)) out.gold = 0;
  return out;
}

// ---------- Erfolge ----------
const codexTotal = (): number => WEAPONS.length + PASSIVES.length + ENEMIES.length + BOSSES.length + RELICS.length + 6;
export function codexCount(s: SaveData, what: string): number {
  const c = s.codex;
  if (what === 'evo') return c.weapons.filter((w) => w.endsWith('_evo')).length;
  if (what === 'fusion') return c.weapons.filter((w) => WEAPONS.find((x) => x.id === w)?.special === 'fusion').length;
  return c.weapons.length + c.passives.length + c.enemies.length + c.bosses.length + c.relics.length + c.items.length;
}
export { codexTotal };

/** Fortschritt eines Erfolgs (aktueller Wert) */
export function progress(s: SaveData, a: AchievementDef): number {
  const st = s.stats;
  switch (a.kind) {
    case 'kills': return st.kills;
    case 'killsRun': return st.bestKills;
    case 'time': return Math.floor(st.bestTime / 60);
    case 'level': return st.bestLevel;
    case 'bosses': return st.bosses;
    case 'clear': return s.cleared.includes(a.arg ?? '') ? 1 : 0;
    case 'clearHard': return s.hardCleared.includes(a.arg ?? '') ? 1 : 0;
    case 'evolve': return st.evolutions;
    case 'fusion': return st.fusions;
    case 'gold': return s.goldTotal;
    case 'goldRun': return st.bestGold;
    case 'runs': return st.runs;
    case 'relics': return s.relics.length;
    case 'weaponMax': return st.weaponMax;
    case 'chars': return s.chars.length;
    case 'shop': return Object.values(s.shop).reduce((a, b) => a + b, 0);
    case 'elites': return st.elites;
    case 'noHit': return Math.floor(st.bestNoHit / 60);
    case 'items': return st.items;
    case 'combo': return st.combos;
    case 'chests': return st.chests;
    case 'codex': return codexCount(s, a.arg ?? 'all');
    case 'damage': return st.damage;
    case 'charTime': return 0;
  }
}

/** Neue Erfolge abhaken, Belohnungen und Freischaltungen anwenden. Gibt neu erreichte zurück. */
export function checkAchievements(s: SaveData): AchievementDef[] {
  const out: AchievementDef[] = [];
  let again = true;
  while (again) {
    again = false;
    for (const a of ACHIEVEMENTS) {
      if (s.achievements.includes(a.id)) continue;
      if (progress(s, a) < a.target) continue;
      s.achievements.push(a.id);
      s.gold += a.gold; s.goldTotal += a.gold;
      applyUnlock(s, a);
      out.push(a);
      again = true; // Freischaltungen können weitere Erfolge auslösen (z. B. Figurenzahl)
    }
  }
  return out;
}

function applyUnlock(s: SaveData, a: AchievementDef): void {
  const u = a.unlocks;
  if (!u) return;
  const list = u.type === 'char' ? s.chars : u.type === 'stage' ? s.stages : u.type === 'weapon' ? s.weapons : u.type === 'passive' ? s.passives : s.relicsUnlocked;
  if (!list.includes(u.id)) list.push(u.id);
}

/** Ist ein Erfolg erfüllt? */
export const achieved = (s: SaveData, id: string): boolean => s.achievements.includes(id);

/** Ergebnis eines Laufs übernehmen */
export function applyRun(s: SaveData, run: RunStats, stage: string, hard: boolean, won: boolean, bossesSeen: string[], passivesSeen: string[], itemsSeen: string[]): { gold: number; achievements: AchievementDef[]; record: boolean } {
  const st = s.stats;
  const gold = Math.round(run.gold + run.kills * 0.08 + (run.time / 60) * 3);
  s.gold += gold; s.goldTotal += gold;
  st.kills += run.kills; st.runs++; st.bosses += run.bosses; st.evolutions += run.evolutions.length; st.fusions += run.fusions.length;
  st.elites += run.elites; st.items += run.items; st.combos += run.combos; st.chests += run.chests; st.damage += Math.round(run.damageTotal);
  st.timePlayed += run.time;
  const record = run.time > st.bestTime;
  st.bestTime = Math.max(st.bestTime, run.time); st.bestKills = Math.max(st.bestKills, run.kills); st.bestLevel = Math.max(st.bestLevel, run.level);
  st.bestGold = Math.max(st.bestGold, gold);
  st.bestNoHit = Math.max(st.bestNoHit, run.firstHit < 0 ? run.time : run.firstHit);
  st.weaponMax = Math.max(st.weaponMax, run.maxed);
  if (won && !s.cleared.includes(stage)) s.cleared.push(stage);
  if (won && hard && !s.hardCleared.includes(stage)) s.hardCleared.push(stage);
  if (run.relic && !s.relics.includes(run.relic)) s.relics.push(run.relic);
  const add = (list: string[], ids: Iterable<string>) => { for (const id of ids) if (!list.includes(id)) list.push(id); };
  add(s.codex.weapons, run.weaponsSeen); add(s.codex.enemies, run.enemiesSeen); add(s.codex.bosses, bossesSeen);
  add(s.codex.passives, passivesSeen); add(s.codex.items, itemsSeen); if (run.relic) add(s.codex.relics, [run.relic]);
  const achievements = checkAchievements(s);
  return { gold, achievements, record };
}

// ---------- Shop ----------
export function buyShop(s: SaveData, id: string): boolean {
  const def = SHOP_BY_ID[id];
  if (!def) return false;
  const lv = s.shop[id] ?? 0;
  if (lv >= def.max) return false;
  const price = shopPrice(def, lv);
  if (s.gold < price) return false;
  s.gold -= price; s.shop[id] = lv + 1;
  checkAchievements(s);
  return true;
}
export function refundShop(s: SaveData): number {
  let back = 0;
  for (const def of SHOP) { const lv = s.shop[def.id] ?? 0; for (let i = 0; i < lv; i++) back += shopPrice(def, i); }
  s.gold += back; s.shop = {};
  return back;
}
export function buyChar(s: SaveData, id: string): boolean {
  const c = CHARACTERS.find((x) => x.id === id);
  if (!c || s.chars.includes(id) || s.gold < c.price) return false;
  s.gold -= c.price; s.chars.push(id);
  checkAchievements(s);
  return true;
}
/** Relikt, das im nächsten Lauf der Stage auffindbar ist */
export function relicFor(s: SaveData, stage: string): string | null {
  for (const r of RELICS) {
    if (r.stage !== stage || s.relics.includes(r.id)) continue;
    if (r.unlock && !achieved(s, r.unlock)) continue;
    return r.id;
  }
  return null;
}
export const achDef = (id: string) => ACH_BY_ID[id];
