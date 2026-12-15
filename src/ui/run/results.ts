/** Ergebnis eines Laufs: Sieg/Niederlage, Kennzahlen, Schaden je Waffe als Balken, neue Freischaltungen */
import type { App } from '../../app';
import type { World } from '../../core/world';
import type { AchievementDef } from '../../core/types';
import { h, icon, iconFit, fmtTime, fmtNum } from '../dom';
import { nav, type NavScope } from '../nav';
import { weaponIcon } from './describe';
import { t } from '../../i18n';

function unlockText(a: AchievementDef): string | null {
  const u = a.unlocks;
  if (!u) return null;
  const name = u.type === 'char' ? t(`c.${u.id}.name`) : u.type === 'stage' ? t(`s.${u.id}.name`) : u.type === 'weapon' ? t(`w.${u.id}.name`) : u.type === 'passive' ? t(`p.${u.id}.name`) : t(`r.${u.id}.name`);
  return t('unlock.' + u.type, { n: name });
}

export function openResults(app: App, w: World, res: { gold: number; achievements: AchievementDef[]; record: boolean }, won: boolean, leave: (to: 'title' | 'chars' | 'again') => void): void {
  const dmg = Object.entries(w.run.damage).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const top = dmg.length ? dmg[0][1] : 1;
  const bars = h('div.dmgbars', ...dmg.map(([id, v]) => h('div.dmgrow',
    id === 'misc' ? icon('icon_ui_star', 2) : id === 'fab' ? iconFit('part_gpu', 24) : iconFit(weaponIcon(id), 24),
    h('div.dmgname', id === 'misc' ? t('run.misc') : id === 'fab' ? t('fab.nodes') : t(`w.${id}.name`)),
    h('div.bar', h('i', { style: `transform:scaleX(${v / top})` })),
    h('b', fmtNum(v)))));
  const kv = (ic: string, label: string, val: string) => h('div.kv', icon(ic, 2), h('span', label), h('b', val));
  const unlocks = res.achievements.map((a) => h('div.unl', icon('icon_ui_trophy', 2), h('div', h('div.upname', t('achn.' + a.id)), h('div.small.gold', '+' + a.gold + ' ' + t('menu.gold') + (unlockText(a) ? ' · ' + unlockText(a) : '')))));
  let el: HTMLElement;
  const go = (to: 'title' | 'chars' | 'again') => { el.remove(); nav.pop(scope); leave(to); };
  el = h('div.overlay.results' + (won ? '.won' : '.lost'),
    h('div.rpanel',
      h('h1.rtitle', won ? t('run.victory') : t('run.defeat')),
      res.record ? h('div.record', icon('icon_ui_star', 2), t('menu.newRecord')) : null,
      h('div.rbody',
        h('div.col',
          kv('icon_ui_clock', t('run.time'), fmtTime(w.run.time)),
          kv('icon_ui_kill', t('run.kills'), fmtNum(w.run.kills)),
          kv('icon_ui_level', t('run.level'), String(w.run.level)),
          kv('icon_ui_chest', t('run.bosses'), String(w.run.bosses)),
          kv('icon_ui_gold', t('run.gold'), '+' + fmtNum(res.gold)),
          h('h3', t('run.unlocks')),
          unlocks.length ? h('div.unls', ...unlocks) : h('div.dim.small', t('run.none'))),
        h('div.col', h('h3', t('run.damage')), bars)),
      h('div.row.center',
        h('button.btn.primary.big', { 'data-autofocus': true, onclick: () => go('again') }, icon('icon_ui_play', 2), t('run.again')),
        h('button.btn', { onclick: () => go('chars') }, t('run.chars')),
        h('button.btn.back', { onclick: () => go('title') }, t('run.menu')))));
  const scope: NavScope = { root: el, onBack: () => go('title'), onNav: (e) => e === 'pause' };
  app.ui.appendChild(el);
  nav.push(scope);
}
