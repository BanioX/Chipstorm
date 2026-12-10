/** Boss-Truhe: Öffnungs-Animation, dann 1/3/5 Belohnungen nacheinander, alles übernehmen */
import type { App } from '../../app';
import type { World } from '../../core/world';
import { rollChest, applyOption } from '../../core/upgrades';
import { h, icon, iconFit } from '../dom';
import { nav, type NavScope } from '../nav';
import { describe } from './describe';
import { audio } from '../../audio/audio';
import { t } from '../../i18n';

export function openChest(app: App, w: World, done: () => void): void {
  const opts = rollChest(w);
  let chest: HTMLElement = icon('chest_0', 6, { cls: 'chestspr' });
  const rays = h('div.rays');
  const list = h('div.chestlist');
  const title = h('div.uptitle', icon('icon_ui_chest', 2), h('span', t('chest.title')));
  const btn = h<'button'>('button.btn.primary.big', { 'data-autofocus': true, onclick: () => step() }, t('chest.open'));
  const el = h('div.overlay.chest', h('div.chestbox', title, h('div.chestwrap', rays, chest), list, h('div.row.center', btn)));
  let stage = 0, ready = false;
  const scope: NavScope = { root: el, onNav: (e) => e === 'pause' || e === 'back' };

  const frames = ['chest_0', 'chest_1', 'chest_2', 'chest_3'];
  const setFrame = (k: number) => { const n = icon(frames[k], 6, { cls: 'chestspr' }); chest.replaceWith(n); chest = n; };

  const reveal = () => {
    el.classList.add('open');
    audio.sfx('chestOpen');
    if (opts.length >= 3) el.classList.add('rich');
    if (opts.length >= 5) el.classList.add('jackpot');
    let k = 0;
    const next = () => {
      if (k >= opts.length) { btn.textContent = t('chest.take'); btn.disabled = false; btn.focus(); ready = true; return; }
      const d = describe(opts[k], w);
      list.appendChild(h('div.chestitem.' + (d.badgeCls || 'plain'), iconFit(d.icon, 36), h('div', h('div.upname', d.name), d.badge ? h('span.badge.' + (d.badgeCls || 'lv'), d.badge) : null)));
      audio.sfx(opts[k].kind === 'evo' || opts[k].kind === 'fusion' ? 'evolve' : 'pickup', { pitch: 1 + k * 0.12 });
      k++;
      setTimeout(next, 360);
    };
    setTimeout(next, 500);
  };
  const step = () => {
    if (stage === 0) {
      stage = 1; btn.disabled = true;
      el.classList.add('shake');
      let f = 0;
      const anim = setInterval(() => { f++; setFrame(Math.min(3, f)); if (f >= 3) { clearInterval(anim); reveal(); } }, 170);
      if (opts.length > 1) title.querySelector('span')!.textContent = t('chest.count', { n: opts.length });
    } else if (ready) {
      for (const o of opts) applyOption(w, o);
      el.classList.add('out'); nav.pop(scope); setTimeout(() => el.remove(), 160); done();
    }
  };
  app.ui.appendChild(el);
  nav.push(scope);
}
