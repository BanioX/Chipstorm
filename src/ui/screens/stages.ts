/**
 * Sektorwahl: vier Sektoren mit Boden-Vorschau, Besonderheit, Geschafft-Marken und Relikt-Hinweis,
 * darunter der Hart-Modus (erst nach einem normalen Sieg) und der Startknopf.
 */
import { registerScreen } from '../../app';
import { h, icon, hasFrame } from '../dom';
import { t } from '../../i18n';
import { STAGES, STAGE_BY_ID, HARD } from '../../data/stages';
import { RELICS } from '../../data/relics';
import { ACH_BY_ID } from '../../data/achievements';
import { relicFor } from '../../core/save';
import type { StageDef } from '../../core/types';
import { Anim, header } from './title';
import { achDesc, achBar } from './achievements';
import { statDelta } from './chars';

registerScreen('stages', (app) => {
  const s = app.save;
  const anim = new Anim();
  const open = (id: string) => s.stages.includes(id);
  let sel = STAGE_BY_ID[app.pick.stage] && open(app.pick.stage) ? app.pick.stage : 'hall';
  const back = () => app.show('chars');
  const cards: Record<string, HTMLButtonElement> = {};

  const hardBtn = h<'button'>('button.btn.st-hard', { onclick: () => { app.pick.hard = !app.pick.hard; syncFoot(); } });
  const startBtn = h<'button'>('button.btn.primary.big.st-start', { onclick: () => start() }, icon('icon_ui_play', 2), h('span', t('menu.start')));
  const hardNote = h('span.small.dim.st-hardnote');

  const start = () => {
    if (!open(sel)) return;
    app.pick.stage = sel;
    if (!s.cleared.includes(sel)) app.pick.hard = false;
    app.startRun();
  };

  function syncFoot(): void {
    const cleared = s.cleared.includes(sel);
    if (!cleared) app.pick.hard = false;
    hardBtn.disabled = !cleared;
    hardBtn.classList.toggle('on', app.pick.hard);
    hardBtn.replaceChildren(icon('icon_ui_hard', 2), h('span', t('menu.hard')), h('span.st-onoff', app.pick.hard ? t('set.on') : t('set.off')));
    hardNote.textContent = cleared ? (app.pick.hard ? t('menu.hardInfo', { n: statDelta('greed', HARD.gold - 1) }) : '') : t('menu.hardLocked');
    startBtn.disabled = !open(sel);
    startBtn.classList.toggle('hard', app.pick.hard);
  }

  const relicLine = (st: StageDef) => {
    const list = RELICS.filter((r) => r.stage === st.id);
    const next = relicFor(s, st.id);
    const found = list.filter((r) => s.relics.includes(r.id)).length;
    return h('div.st-relics.small',
      h('span.dim', t('menu.relics', { a: found, b: list.length })),
      ...list.map((r) => s.relics.includes(r.id)
        ? h('span.st-relic.got', { title: t(`r.${r.id}.name`) }, icon(`icon_r_${r.id}`, 2))
        : h('span.st-relic', icon(`icon_r_${r.id}`, 2, { sil: true }), h('i', '?'))),
      next ? h('span.st-hint', t('menu.relicHidden')) : found < list.length ? h('span.dim', t('menu.relicLater')) : null);
  };

  const buildCard = (st: StageDef) => {
    const has = open(st.id);
    const ach = st.unlock ? ACH_BY_ID[st.unlock] : undefined;
    let wasSel = false;
    const tile = hasFrame('tile_' + st.id) ? icon('tile_' + st.id, 3, { cls: 'st-tile' + (has ? '' : ' dim') }) : h('span.st-tile');
    const card = h<'button'>('button.card.st-card' + (has ? '' : '.locked') + (st.id === sel ? '.sel' : ''), {
      'data-id': st.id, 'data-autofocus': st.id === sel,
      style: `--accent:#${st.accent.toString(16).padStart(6, '0')};--bg:${st.bg}`,
      onpointerdown: () => { wasSel = sel === st.id; },
      onfocus: () => select(st.id),
      onclick: (e: Event) => {
        if ((e as MouseEvent).detail > 0 && !wasSel) { select(st.id); wasSel = true; return; }
        if (has) start();
      },
    },
    h('span.st-prev', tile,
      h('span.st-marks',
        s.cleared.includes(st.id) ? h('span.st-mark', { title: t('menu.cleared') }, icon('icon_ui_check', 2)) : null,
        s.hardCleared.includes(st.id) ? h('span.st-mark.hard', { title: t('menu.clearedHard') }, icon('icon_ui_hard', 2)) : null),
      has ? h('span.st-boss', anim.sprite(`boss_${st.bosses[2]}`, 1, { sil: !s.codex.bosses.includes(st.bosses[2]) })) : h('span.st-lockico', icon('icon_ui_lock', 3))),
    h('span.st-info',
      h('span.st-name', t(`s.${st.id}.name`)),
      has ? h('span.small.st-desc', t(`s.${st.id}.desc`)) : null,
      has ? h('span.small.st-feat', icon('icon_ui_star', 1), h('span', t(`s.${st.id}.feature`))) : null,
      has ? relicLine(st) : null,
      !has && ach ? h('span.small.st-unlock', t('menu.unlockBy', { n: achDesc(ach) })) : null,
      !has && ach ? achBar(app, ach) : null,
      has ? h('span.st-tags',
        s.cleared.includes(st.id) ? h('span.badge.new', t('menu.cleared')) : null,
        s.hardCleared.includes(st.id) ? h('span.badge.evo', t('menu.clearedHard')) : null) : null));
    cards[st.id] = card;
    return card;
  };

  function select(id: string): void {
    cards[sel]?.classList.remove('sel');
    sel = id;
    cards[sel]?.classList.add('sel');
    if (open(id)) app.pick.stage = id;
    syncFoot();
  }

  const grid = h('div.st-grid', ...STAGES.map(buildCard));
  syncFoot();
  const charName = t(`c.${app.pick.char}.name`);
  const el = h('div',
    header(t('menu.chooseStage'), back, h('span.st-who', anim.sprite('char_' + app.pick.char, 2), h('span', charName))),
    h('div.body', grid),
    h('div.st-foot', h('div.st-hardbox', hardBtn, hardNote), startBtn));
  return {
    el, onBack: back, music: 'title',
    onShow: () => anim.start(200),
    onHide: () => anim.stop(),
  };
});
