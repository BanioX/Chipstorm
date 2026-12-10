/**
 * Figurenwahl: Raster der Programme (laufende Sprites), gesperrte als Silhouette mit Bedingung und Kaufknopf,
 * daneben (oder darunter) die Details der gewählten Figur mit Startwaffe, wachsendem Bonus und Werten.
 * Exportiert die Formatierung von Spielerwerten (auch für den Shop).
 */
import { registerScreen } from '../../app';
import { h, icon, iconFit } from '../dom';
import { getLang, t } from '../../i18n';
import { CHARACTERS, CHAR_BY_ID } from '../../data/characters';
import { WEAPON_BY_ID } from '../../data/weapons';
import { ACH_BY_ID } from '../../data/achievements';
import { BASE_STATS, type StatKey, type CharacterDef } from '../../core/types';
import { computeStats } from '../../core/stats';
import { buyChar } from '../../core/save';
import { Anim, goldTag, header, num } from './title';
import { achDesc, achBar, announceNew } from './achievements';
import { weaponIcon } from './codex';

// ---------- Werte formatieren ----------
const sign = (v: number): string => (v > 0 ? '+' : v < 0 ? '−' : '±');
const pctSym = (): string => (getLang() === 'de' ? ' %' : '%');
/** Werte, die als Prozent angezeigt werden */
const PCT: Partial<Record<StatKey, true>> = { might: true, area: true, speed: true, duration: true, cooldown: true, move: true, magnet: true, luck: true, growth: true, greed: true, status: true, crit: true };

/** Änderung eines Werts, z. B. „+5 %“, „+10“, „+0,15/s“ */
export function statDelta(k: StatKey, d: number): string {
  if (PCT[k]) return sign(d) + num(Math.abs(d * 100), 1) + pctSym();
  if (k === 'regen') return sign(d) + num(Math.abs(d), 2) + '/s';
  return sign(d) + num(Math.abs(d), 1);
}
/** Endwert eines Spielerwerts gegenüber dem Grundwert (Leben absolut, Krit absolut, Rest als Änderung) */
export function statValue(k: StatKey, v: number): string {
  if (k === 'maxHp') return num(Math.round(v));
  if (k === 'crit') return num(v * 100, 1) + pctSym();
  return statDelta(k, v - BASE_STATS[k]);
}
/** Ist v besser als der Grundwert? */
export const statBetter = (k: StatKey, v: number): boolean => (k === 'cooldown' ? v < BASE_STATS[k] : v > BASE_STATS[k]);

/** Icon zu einem Spielerwert */
export const STAT_ICON: Record<StatKey, string> = {
  might: 'icon_p_overclock', area: 'icon_p_broadband', speed: 'icon_p_fiber', duration: 'icon_p_cache', amount: 'icon_p_threads',
  cooldown: 'icon_p_pipeline', move: 'icon_p_fan', maxHp: 'icon_p_psu', regen: 'icon_p_repair', armor: 'icon_p_firewall',
  magnet: 'icon_p_signal', luck: 'icon_p_rng', growth: 'icon_ui_xp', greed: 'icon_ui_gold', crit: 'icon_ui_star',
  revive: 'icon_ui_heart', status: 'icon_el_volt',
};

/** Text des wachsenden Bonus */
export function bonusText(c: CharacterDef): string {
  const b = c.bonus;
  const p = { v: statDelta(b.stat, b.per), s: t('stat.' + b.stat), e: b.every, m: statDelta(b.stat, b.max) };
  return t(b.every === 1 ? 'menu.bonusEach' : 'menu.bonusEvery', p);
}

registerScreen('chars', (app) => {
  const s = app.save;
  const anim = new Anim();
  let sel = CHAR_BY_ID[app.pick.char] ? app.pick.char : 'bit';
  const owned = (id: string) => s.chars.includes(id);
  const back = () => app.show('title');
  const go = (id: string) => {
    if (!owned(id)) return;
    app.pick.char = id;
    app.show('stages');
  };

  const gold = goldTag(app);
  const grid = h('div.ch-grid');
  const detail = h('div.ch-detail.panel');
  const cards: Record<string, HTMLButtonElement> = {};

  const buildCard = (c: CharacterDef) => {
    const has = owned(c.id);
    let wasSel = false;
    const card = h<'button'>('button.card.ch-card' + (has ? '' : '.locked') + (c.id === sel ? '.sel' : ''), {
      'data-id': c.id, 'data-autofocus': c.id === sel,
      'aria-label': has ? t(`c.${c.id}.name`) : t('menu.locked'),
      onpointerdown: () => { wasSel = sel === c.id; },
      onfocus: () => select(c.id),
      onclick: (e: Event) => {
        const pointer = (e as MouseEvent).detail > 0;
        if (pointer && !wasSel) { select(c.id); wasSel = true; return; }
        if (has) go(c.id);
        else detail.querySelector<HTMLButtonElement>('.ch-buy:not([disabled])')?.focus();
      },
    },
    h('span.ch-spr', anim.sprite('char_' + c.id, 3, { sil: !has })),
    h('span.ch-name', has ? t(`c.${c.id}.name`) : t('codex.unknown')),
    has ? h('span.ch-style.small.dim', t(`c.${c.id}.style`)) : h('span.ch-style.small.dim', icon('icon_ui_lock', 1), t('menu.locked')));
    cards[c.id] = card;
    return card;
  };

  const statRows = (c: CharacterDef) => {
    const st = computeStats(c, 1, [], s.shop);
    const keys = (Object.keys(BASE_STATS) as StatKey[]).filter((k) => Math.abs(st[k] - BASE_STATS[k]) > 1e-6);
    if (!keys.length) return h('p.small.dim', t('menu.statsBase'));
    return h('div.ch-stats', ...keys.map((k) => h('div.ch-stat' + (statBetter(k, st[k]) ? '.up' : '.down'),
      iconFit(STAT_ICON[k], 16), h('span.ch-stat-k', t('stat.' + k)), h('b', statValue(k, st[k])))));
  };

  const renderDetail = () => {
    const c = CHAR_BY_ID[sel];
    const has = owned(c.id);
    const w = WEAPON_BY_ID[c.weapon];
    const portrait = anim.sprite('char_' + c.id, 5, { sil: !has });
    let lockBox: HTMLElement | null = null;
    if (!has) {
      const ach = c.unlock ? ACH_BY_ID[c.unlock] : undefined;
      const can = s.gold >= c.price;
      lockBox = h('div.ch-lock',
        ach ? h('p', icon('icon_ui_lock', 2), h('span', t('menu.unlockBy', { n: achDesc(ach) }))) : null,
        ach ? achBar(app, ach) : null,
        h('p.small.dim', t('menu.orBuy', { n: num(c.price) })),
        h('button.btn.primary.ch-buy', {
          disabled: !can, onclick: () => {
            const before = [...s.achievements];
            if (!buyChar(s, c.id)) return;
            app.persist();
            announceNew(app, before);
            gold.update();
            rebuild(c.id);
            requestAnimationFrame(() => detail.querySelector<HTMLButtonElement>('.ch-go')?.focus());
          },
        }, icon('icon_ui_gold', 2), t('menu.buy', { n: num(c.price) })),
        can ? null : h('p.small.ch-poor', t('menu.notEnough')));
    }
    detail.replaceChildren(...[
      h('div.ch-hero', h('div.ch-portrait', portrait),
        h('div.ch-title', h('h2', has ? t(`c.${c.id}.name`) : t('codex.unknown')), h('span.badge', has ? t(`c.${c.id}.style`) : t('menu.locked')))),
      has ? h('p.ch-bio', t(`c.${c.id}.bio`)) : null,
      lockBox,
      has ? h('div.ch-sec', h('h3', t('menu.startWeapon')),
        h('div.ch-weapon', iconFit(weaponIcon(w.id), 32), h('div', h('b', t(`w.${w.id}.name`), ' ', w.element !== 'none' ? icon('icon_el_' + w.element, 1, { cls: 'ch-el' }) : null), h('div.small.dim', t(`w.${w.id}.desc`))))) : null,
      has ? h('div.ch-sec', h('h3', t('menu.bonus')), h('div.ch-bonus', iconFit(STAT_ICON[c.bonus.stat], 16), h('span', bonusText(c)))) : null,
      has ? h('div.ch-sec', h('h3', t('menu.stats')), statRows(c)) : null,
      has ? h('button.btn.primary.big.ch-go', { onclick: () => go(c.id) }, icon('icon_ui_play', 2), t('menu.continue')) : null,
    ].filter((x): x is HTMLElement => !!x));
  };

  function select(id: string): void {
    if (sel === id && detail.childElementCount) return;
    cards[sel]?.classList.remove('sel');
    sel = id;
    cards[sel]?.classList.add('sel');
    if (owned(id)) app.pick.char = id;
    anim.clear();
    for (const c of CHARACTERS) { const sp = cards[c.id]?.querySelector<HTMLElement>('.spr'); if (sp) anim.add(sp, 'char_' + c.id, 3); }
    renderDetail();
  }

  function rebuild(focusId?: string): void {
    anim.clear();
    grid.replaceChildren(...CHARACTERS.map(buildCard));
    detail.replaceChildren();
    select(sel);
    if (focusId) cards[focusId]?.focus({ preventScroll: true });
  }
  rebuild();

  const el = h('div',
    header(t('menu.chooseChar'), back, gold),
    h('div.body.ch-body', grid, detail));
  return {
    el, onBack: back, music: 'title',
    onShow: () => anim.start(),
    onHide: () => anim.stop(),
  };
});
