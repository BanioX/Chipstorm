/** Werte-Anzeige für Pause und Figurenwahl */
import type { Stats, StatKey } from '../../core/types';

export const STAT_ORDER: StatKey[] = ['maxHp', 'regen', 'armor', 'move', 'might', 'area', 'speed', 'duration', 'amount', 'cooldown', 'crit', 'status', 'magnet', 'luck', 'growth', 'greed', 'revive'];
const MULT: StatKey[] = ['might', 'area', 'speed', 'duration', 'cooldown', 'move', 'magnet', 'luck', 'growth', 'greed', 'status'];

export function fmtStat(k: StatKey, v: number): string {
  if (MULT.includes(k)) return Math.round(v * 100) + ' %';
  if (k === 'crit') return Math.round(v * 100) + ' %';
  if (k === 'regen') return (Math.round(v * 100) / 100).toLocaleString(document.documentElement.lang) + '/s';
  return String(Math.round(v * 10) / 10);
}
export const statDiff = (s: Stats, base: Stats, k: StatKey): number => s[k] - base[k];
