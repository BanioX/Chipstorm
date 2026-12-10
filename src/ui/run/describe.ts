/** Texte und Icons für Upgrade-Karten (Level-up und Truhe) */
import type { Option } from '../../core/upgrades';
import type { World } from '../../core/world';
import { weaponRaw } from '../../core/stats';
import { WEAPON_BY_ID } from '../../data/weapons';
import { PASSIVE_BY_ID } from '../../data/passives';
import type { WeaponStats } from '../../core/types';
import { t } from '../../i18n';

export function weaponIcon(id: string): string {
  const d = WEAPON_BY_ID[id];
  if (!d) return 'icon_ui_star';
  if (d.special === 'evo') return 'icon_e_' + id.replace(/_evo$/, '');
  if (d.special === 'fusion') return 'icon_f_' + id;
  return 'icon_w_' + id;
}

export interface OptView { icon: string; name: string; badge: string; badgeCls: string; desc: string; lines: string[]; elem?: string; }

const round = (v: number, d = 1) => Math.round(v * 10 ** d) / 10 ** d;
/** Was eine Waffenstufe ändert (Rohwerte) */
export function levelDelta(id: string, level: number): string[] {
  const d = WEAPON_BY_ID[id];
  if (!d || level < 2) return [];
  const a = weaponRaw(d, level - 1), b = weaponRaw(d, level);
  const out: string[] = [];
  const keys: (keyof WeaponStats)[] = ['dmg', 'cooldown', 'amount', 'area', 'speed', 'duration', 'pierce', 'knock', 'extra', 'crit'];
  for (const k of keys) {
    const dv = b[k] - a[k];
    if (Math.abs(dv) < 1e-6) continue;
    let n: number | string = round(dv);
    if (k === 'area' || k === 'crit') n = Math.round(dv * 100);
    if (k === 'cooldown') n = (dv > 0 ? '+' : '') + round(dv, 2);
    out.push(t('up.' + k, { n }));
  }
  return out;
}

export function describe(o: Option, w: World): OptView {
  switch (o.kind) {
    case 'weapon': {
      const d = WEAPON_BY_ID[o.id];
      return { icon: weaponIcon(o.id), name: t(`w.${o.id}.name`), badge: o.isNew ? t('lvl.new') : t('lvl.level', { n: o.level }), badgeCls: o.isNew ? 'new' : '',
        desc: o.isNew ? t(`w.${o.id}.desc`) : '', lines: o.isNew ? [] : levelDelta(o.id, o.level), elem: d?.element };
    }
    case 'passive': {
      const p = PASSIVE_BY_ID[o.id];
      return { icon: 'icon_p_' + o.id, name: t(`p.${o.id}.name`), badge: o.isNew ? t('lvl.new') : t('lvl.level', { n: o.level }), badgeCls: o.isNew ? 'new' : '',
        desc: t(`p.${o.id}.desc`), lines: p ? [] : [] };
    }
    case 'evo': return { icon: weaponIcon(o.into), name: t(`w.${o.into}.name`), badge: t('lvl.evo'), badgeCls: 'evo', desc: t(`w.${o.into}.desc`), lines: [t(`w.${o.weapon}.name`) + ' → ' + t(`w.${o.into}.name`)], elem: WEAPON_BY_ID[o.into]?.element };
    case 'fusion': return { icon: weaponIcon(o.into), name: t(`w.${o.into}.name`), badge: t('lvl.fusion'), badgeCls: 'fusion', desc: t(`w.${o.into}.desc`), lines: [t(`w.${o.a}.name`) + ' + ' + t(`w.${o.b}.name`)], elem: WEAPON_BY_ID[o.into]?.element };
    case 'gold': return { icon: 'item_gold', name: t('lvl.gold', { n: Math.round(o.amount * w.stats.greed) }), badge: '', badgeCls: '', desc: t('lvl.goldDesc'), lines: [] };
    case 'heal': return { icon: 'item_heal', name: t('lvl.heal', { n: o.amount }), badge: '', badgeCls: '', desc: t('lvl.healDesc'), lines: [] };
  }
}
