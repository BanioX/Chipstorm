/**
 * Mitwirkende: Logo, wer was gemacht hat, Technik und der Hinweis, dass alles aus Code entsteht.
 */
import { registerScreen } from '../../app';
import { h, icon } from '../dom';
import { t } from '../../i18n';
import { CHARACTERS } from '../../data/characters';
import { Anim, header } from './title';

registerScreen('credits', (app) => {
  const anim = new Anim();
  const back = () => app.show('title');
  const el = h('div',
    header(t('menu.credits'), back),
    h('div.body', h('div.cr-wrap',
      h('div.cr-logo', icon('logo', Math.max(1, Math.min(3, Math.floor((innerWidth - 48) / 194))))),
      h('p.cr-tag.dim', t('game.tagline')),
      h('div.cr-crew', ...CHARACTERS.map((c) => anim.sprite('char_' + c.id, 2, { sil: !app.save.chars.includes(c.id) }))),
      h('section.panel.cr-panel',
        h('p', t('cred.text')),
        h('dl.cr-list',
          h('dt.dim.small', t('cred.made')), h('dd', t('cred.team')),
          h('dt.dim.small', t('cred.codeTitle')), h('dd', t('cred.code'))),
        h('p.small.dim.cr-tech', t('cred.tech'))),
      h('p.cr-thanks.neon', t('cred.thanks')),
      h('button.btn.back', { 'data-autofocus': true, onclick: back }, icon('icon_ui_back', 2), t('menu.back')),
      h('p.small.dim', t('menu.version', { n: __VERSION__ })))));
  return { el, onBack: back, music: 'title', onShow: () => anim.start(180), onHide: () => anim.stop() };
});
