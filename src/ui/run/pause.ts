/** Pause: Build (Waffen, Passive, Relikte), aktuelle Werte, Lautstärke, Lauf aufgeben */
import type { App } from '../../app';
import type { World } from '../../core/world';
import { BASE_STATS } from '../../core/types';
import { h, icon, iconFit, fmtTime, fmtNum } from '../dom';
import { nav, type NavScope } from '../nav';
import { weaponIcon } from './describe';
import { STAT_ORDER, fmtStat } from './statfmt';
import { RELIC_BY_ID } from '../../data/relics';
import { t } from '../../i18n';
import { input } from '../../input/input';

export function openPause(app: App, host: { setFps(on: boolean): void }, w: World, resume: () => void, quit: () => void): void {
  const st = w.stats;
  const weapons = h('div.pbuild', ...w.weapons.map((x) => h('div.pitem', iconFit(weaponIcon(x.def.id), 32),
    h('div', h('div.upname', t(`w.${x.def.id}.name`)), h('div.small.dim', x.def.special ? t(x.def.special === 'evo' ? 'lvl.evo' : 'lvl.fusion') : t('lvl.level', { n: x.level }))))));
  const passives = h('div.pbuild', ...w.passives.map((p) => h('div.pitem', iconFit('icon_p_' + p.id, 32),
    h('div', h('div.upname', t(`p.${p.id}.name`)), h('div.small.dim', t('lvl.level', { n: p.level }))))));
  const relics = w.cfg.relics.filter((id) => RELIC_BY_ID[id]);
  const stats = h('div.pstats', ...STAT_ORDER.map((k) => {
    const v = st[k], b = BASE_STATS[k];
    const cls = Math.abs(v - b) < 1e-6 ? '' : (k === 'cooldown' ? v < b : v > b) ? '.up' : '.down';
    return h('div.pstat' + cls, h('span', t('stat.' + k)), h('b', fmtStat(k, v)));
  }));
  const vol = (label: string, key: 'music' | 'sfx') => {
    const inp = h<'input'>('input', { type: 'range', min: 0, max: 1, step: 0.05, value: app.save.settings[key] });
    inp.addEventListener('input', () => { app.save.settings[key] = Number(inp.value); app.applySettings(); app.persist(); });
    return h('label.pvol', h('span', label), inp);
  };
  // FPS-Anzeige mitten im Lauf an- und ausschalten (gleiche Einstellung wie im Menü und F3)
  const fpsBtn = h<'button'>('button.btn.se-tog', { onclick: () => { app.save.settings.showFps = !app.save.settings.showFps; host.setFps(app.save.settings.showFps); app.persist(); syncFps(); } });
  const syncFps = () => { const on = app.save.settings.showFps; fpsBtn.classList.toggle('on', on); fpsBtn.replaceChildren(h('i.se-led'), h('span', on ? t('set.on') : t('set.off'))); fpsBtn.setAttribute('aria-pressed', String(on)); };
  syncFps();
  let el: HTMLElement;
  const close = () => { el.remove(); nav.pop(scope); };
  const doResume = () => { close(); resume(); };
  const doQuit = async () => { if (await app.confirm(t('menu.confirmQuit'))) { close(); quit(); } };
  el = h('div.overlay.pause',
    h('div.ppanel',
      h('div.top', h('h1', t('menu.pause')), h('div.pinfo', icon('icon_ui_clock', 1), fmtTime(w.time), icon('icon_ui_kill', 1), fmtNum(w.run.kills), icon('icon_ui_gold', 1), fmtNum(w.run.gold))),
      h('div.pbody',
        h('div.col',
          h('h3', t('menu.weapons')), weapons,
          h('h3', t('menu.passives')), w.passives.length ? passives : h('div.dim.small', '–'),
          relics.length ? h('h3', t('menu.relics')) : null,
          relics.length ? h('div.pbuild', ...relics.map((id) => h('div.pitem', iconFit('icon_r_' + id, 32), h('div', h('div.upname', t(`r.${id}.name`)), h('div.small.dim', t(`r.${id}.desc`)))))) : null),
        h('div.col', h('h3', t('menu.stats')), stats, vol(t('set.music'), 'music'), vol(t('set.sfx'), 'sfx'), h('div.pvol', h('span', t('set.fpsShort')), fpsBtn))),
      h('div.row.center',
        h('button.btn.primary.big', { 'data-autofocus': true, onclick: doResume }, icon('icon_ui_play', 2), t('menu.resume')),
        h('button.btn', { onclick: doQuit }, t('menu.quit')))));
  const openSeq = input.seq; // derselbe Tastendruck, der die Pause öffnet, schließt sie nicht
  const scope: NavScope = { root: el, onBack: () => { if (input.seq !== openSeq) doResume(); }, onNav: (e) => { if (e === 'pause') { if (input.seq !== openSeq) doResume(); return true; } return false; } };
  app.ui.appendChild(el);
  nav.push(scope);
}
