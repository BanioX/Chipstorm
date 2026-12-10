/** Level-up: 3 Karten (selten 4), Neu würfeln / Überspringen / Verbannen mit begrenzten Ladungen */
import type { App } from '../../app';
import type { World } from '../../core/world';
import { rollOptions, applyOption, banish, type Option } from '../../core/upgrades';
import { h, iconFit, icon } from '../dom';
import { nav, type NavScope } from '../nav';
import { describe } from './describe';
import { audio } from '../../audio/audio';
import { t } from '../../i18n';
import { input } from '../../input/input';

export function optionCard(o: Option, w: World, i: number, onPick: () => void): HTMLButtonElement {
  const d = describe(o, w);
  const el = h<'button'>('button.upcard.' + (d.badgeCls || 'plain'), { onclick: onPick, 'data-i': i },
    h('div.upicon', iconFit(d.icon, 48), d.elem && d.elem !== 'none' ? h('span.el', icon('icon_el_' + d.elem, 1)) : null),
    h('div.uptext',
      h('div.uphead', h('span.upname', d.name), d.badge ? h('span.badge.' + (d.badgeCls || 'lv'), d.badge) : null),
      d.desc ? h('div.updesc', d.desc) : null,
      d.lines.length ? h('div.uplines', ...d.lines.map((l) => h('span', l))) : null),
    h('span.key', String(i + 1)));
  return el;
}

export function openLevelUp(app: App, w: World, done: () => void): void {
  let opts = rollOptions(w);
  let banishMode = false;
  let ready = false;
  const cards = h('div.upcards');
  const hint = h('div.uphint');
  const btnReroll = h<'button'>('button.btn.small', { onclick: () => reroll() });
  const btnSkip = h<'button'>('button.btn.small', { onclick: () => skip() });
  const btnBanish = h<'button'>('button.btn.small', { onclick: () => toggleBanish() });
  const el = h('div.overlay.levelup',
    h('div.uppanel',
      h('div.uptitle', icon('icon_ui_level', 2), h('span', t('lvl.title', { n: w.level - w.pendingLevels }))),
      hint, cards,
      h('div.row.upbtns', btnReroll, btnSkip, btnBanish)));

  const close = () => { el.classList.add('out'); nav.pop(scope); setTimeout(() => el.remove(), 160); done(); };
  const pick = (o: Option) => {
    if (!ready) return;
    if (banishMode) {
      if (banish(w, o)) { audio.sfx('back'); banishMode = false; opts = rollOptions(w); render(); }
      else audio.sfx('error');
      return;
    }
    applyOption(w, o);
    audio.sfx(o.kind === 'evo' || o.kind === 'fusion' ? 'evolve' : 'pickup');
    close();
  };
  const reroll = () => { if (!ready || w.charges.reroll <= 0) return audio.sfx('error'); w.charges.reroll--; opts = rollOptions(w); banishMode = false; render(); };
  const skip = () => { if (!ready || w.charges.skip <= 0) return audio.sfx('error'); w.charges.skip--; close(); };
  const toggleBanish = () => { if (!ready || w.charges.banish <= 0) return audio.sfx('error'); banishMode = !banishMode; render(); };

  const label = (b: HTMLButtonElement, ic: string, text: string, n: number, key: string) => {
    b.replaceChildren(icon(ic, 1), h('span', text), h('b.cnt', String(n)), h('span.key', key));
    b.disabled = n <= 0;
    b.style.display = n <= 0 && (ic === 'icon_ui_reroll' || ic === 'icon_ui_banish') && !w.hasRelic(ic === 'icon_ui_reroll' ? 'reroll' : 'banish') ? 'none' : '';
  };
  const render = () => {
    const focusI = Number((document.activeElement as HTMLElement)?.dataset?.i ?? 0);
    cards.replaceChildren(...opts.map((o, i) => optionCard(o, w, i, () => pick(o))));
    cards.classList.toggle('banish', banishMode);
    hint.textContent = banishMode ? t('lvl.banishMode') : t('lvl.choose');
    const pad = input.device === 'pad';
    label(btnReroll, 'icon_ui_reroll', t('lvl.reroll'), w.charges.reroll, pad ? 'X' : 'R');
    label(btnSkip, 'icon_ui_skip', t('lvl.skip'), w.charges.skip, pad ? 'Y' : 'Q');
    label(btnBanish, 'icon_ui_banish', t('lvl.banish'), w.charges.banish, pad ? 'LB' : 'B');
    btnBanish.classList.toggle('on', banishMode);
    const c = cards.children[Math.min(focusI, cards.children.length - 1)] as HTMLElement | undefined;
    requestAnimationFrame(() => c?.focus());
  };
  const scope: NavScope = {
    root: el,
    onNav: (e) => {
      if (e === 'alt1') { reroll(); return true; }
      if (e === 'alt2') { skip(); return true; }
      if (e === 'alt3') { toggleBanish(); return true; }
      if (e === 'back') { if (banishMode) { banishMode = false; render(); } return true; }
      if (e === 'pause') return true;
      return false;
    },
  };
  const onKey = (ev: KeyboardEvent) => {
    const n = Number(ev.key);
    if (n >= 1 && n <= opts.length && el.isConnected) { ev.preventDefault(); pick(opts[n - 1]); }
  };
  window.addEventListener('keydown', onKey);
  const obs = new MutationObserver(() => { if (!el.isConnected) { window.removeEventListener('keydown', onKey); obs.disconnect(); } });
  app.ui.appendChild(el);
  obs.observe(app.ui, { childList: true });
  render();
  nav.push(scope, false);
  // kurze Sperre gegen versehentliches Durchklicken
  el.classList.add('arming');
  setTimeout(() => { ready = true; el.classList.remove('arming'); }, 380);
}
