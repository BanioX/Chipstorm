/**
 * Erfolge: Liste aller Erfolge mit Fortschritt, Belohnung und Freischaltung.
 * Exportiert die Texte zu Erfolgen, die auch Figuren- und Sektorwahl brauchen.
 */
import { registerScreen, type App } from '../../app';
import { h, icon, iconFit, fmtNum, toast } from '../dom';
import { t } from '../../i18n';
import { audio } from '../../audio/audio';
import { ACHIEVEMENTS, ACH_BY_ID } from '../../data/achievements';
import { progress } from '../../core/save';
import type { AchievementDef } from '../../core/types';
import { header, goldTag, num } from './title';

/** Name eines freischaltbaren Dings */
export function unlockName(type: string, id: string): string {
  const pre = type === 'char' ? 'c' : type === 'weapon' ? 'w' : type === 'stage' ? 's' : type === 'relic' ? 'r' : 'p';
  return t(`${pre}.${id}.name`);
}
/** Icon eines freischaltbaren Dings */
export function unlockIcon(type: string, id: string): string {
  return type === 'char' ? `char_${id}_0` : type === 'weapon' ? `icon_w_${id}` : type === 'stage' ? 'icon_ui_play' : type === 'relic' ? `icon_r_${id}` : `icon_p_${id}`;
}

/** Bedingung eines Erfolgs als Satz (z. B. „Besiege insgesamt 1.000 Gegner.“) */
export function achDesc(a: AchievementDef): string {
  const n = num(a.target);
  if (a.kind === 'codex') return t('ach.codex.' + (a.arg ?? 'all'), { n });
  if (a.kind === 'clear' || a.kind === 'clearHard') return t('ach.' + a.kind, { n, s: t(`s.${a.arg}.name`) });
  return t('ach.' + a.kind, { n });
}
export const achDescById = (id: string): string => (ACH_BY_ID[id] ? achDesc(ACH_BY_ID[id]) : id);

/** „Schaltet frei: …“ oder leer */
export function unlockText(a: AchievementDef): string {
  return a.unlocks ? t('unlock.' + a.unlocks.type, { n: unlockName(a.unlocks.type, a.unlocks.id) }) : '';
}

/** Fortschrittsbalken eines Erfolgs (Wert / Ziel) */
export function achBar(app: App, a: AchievementDef): HTMLElement {
  const v = Math.min(a.target, progress(app.save, a));
  const done = app.save.achievements.includes(a.id);
  const f = done ? 1 : v / a.target;
  return h('div.ach-prog',
    h('div.bar', h('i', { style: `width:${(f * 100).toFixed(1)}%` })),
    h('span.small.dim', t('ach.progress', { a: num(done ? a.target : v), b: num(a.target) })));
}

/**
 * Nach einem Kauf: Erfolge, die der Kauf schon im Spielstand abgehakt hat (buyShop/buyChar prüfen selbst),
 * melden wie app.checkAch(). `before` = Liste der Erfolge vor dem Kauf.
 */
export function announceNew(app: App, before: string[]): void {
  const old = new Set(before);
  let any = false;
  for (const id of app.save.achievements) {
    if (old.has(id)) continue;
    any = true;
    toast(t('ach.unlocked', { n: t('achn.' + id) }), 'icon_ui_trophy', 3200);
  }
  if (any) audio.sfx('unlock');
  app.checkAch();
  app.persist();
}

registerScreen('achievements', (app) => {
  const s = app.save;
  const done = ACHIEVEMENTS.filter((a) => s.achievements.includes(a.id)).length;
  const back = () => app.show('title');

  const rows = ACHIEVEMENTS.map((a, i) => {
    const got = s.achievements.includes(a.id);
    const unl = unlockText(a);
    return h('div.card.ach' + (got ? '.got' : ''), { 'data-nav': true, tabindex: 0, 'data-autofocus': i === 0 },
      h('div.ach-ico', icon('icon_ui_trophy', 3, { cls: got ? '' : 'dim' }), got ? icon('icon_ui_check', 1, { cls: 'ach-check' }) : null),
      h('div.ach-main',
        h('div.ach-name', t('achn.' + a.id)),
        h('div.small.ach-desc', achDesc(a)),
        achBar(app, a)),
      h('div.ach-reward',
        h('span.goldtag.small', icon('icon_ui_gold', 1), fmtNum(a.gold)),
        unl ? h('span.ach-unl.small', iconFit(unlockIcon(a.unlocks!.type, a.unlocks!.id), 16, { sil: !got && a.unlocks!.type !== 'stage' }), h('span', unl)) : null));
  });

  const el = h('div',
    header(t('menu.achievements'), back, goldTag(app)),
    h('div.body',
      h('div.ach-head', h('span.ach-count', icon('icon_ui_trophy', 2), h('span', `${done} / ${ACHIEVEMENTS.length}`)),
        h('div.bar.big', h('i', { style: `width:${(done / ACHIEVEMENTS.length * 100).toFixed(1)}%` }))),
      h('div.ach-list', ...rows)),
  );
  return { el, onBack: back, music: 'title' };
});
