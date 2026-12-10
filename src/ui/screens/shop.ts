/**
 * Shop: dauerhafte Upgrades gegen Gold. Jede Karte ist ein Kaufknopf; nach dem Kauf wird in place neu gezeichnet
 * und der Fokus bleibt auf derselben Karte. „Zurücksetzen“ erstattet alles Gold (mit Rückfrage).
 */
import { registerScreen } from '../../app';
import { h, icon, iconFit, toast } from '../dom';
import { t } from '../../i18n';
import { audio } from '../../audio/audio';
import { SHOP, shopPrice } from '../../data/shop';
import { RELICS } from '../../data/relics';
import { buyShop, refundShop } from '../../core/save';
import type { ShopDef } from '../../core/types';
import { goldTag, header, num } from './title';
import { STAT_ICON, statDelta } from './chars';
import { announceNew } from './achievements';

const SPECIAL_ICON = { reroll: 'icon_ui_reroll', skip: 'icon_ui_skip', banish: 'icon_ui_banish' } as const;
/** Relikt, ohne das ein Sonder-Upgrade nicht wirkt */
const NEEDS_RELIC: Partial<Record<string, string>> = { reroll: RELICS.find((r) => r.effect === 'reroll')?.id, banish: RELICS.find((r) => r.effect === 'banish')?.id };

registerScreen('shop', (app) => {
  const s = app.save;
  const back = () => app.show('title');
  const gold = goldTag(app);
  const grid = h('div.sh-grid');
  const spent = () => Object.values(s.shop).reduce((a, b) => a + b, 0);

  const card = (def: ShopDef, first: boolean) => {
    const lv = s.shop[def.id] ?? 0;
    const max = lv >= def.max;
    const price = max ? 0 : shopPrice(def, lv);
    const poor = !max && s.gold < price;
    const relic = def.special ? NEEDS_RELIC[def.special] : undefined;
    const needs = relic && !s.relics.includes(relic);
    const ico = def.stat ? STAT_ICON[def.stat] : SPECIAL_ICON[def.special!];
    const cur = lv ? (def.stat ? statDelta(def.stat, def.per * lv) : '+' + num(def.per * lv)) : '';
    return h('button.card.sh-card' + (max ? '.max' : '') + (poor ? '.poor' : ''), {
      'data-id': def.id, 'data-autofocus': first, 'aria-disabled': max || poor ? 'true' : undefined,
      onclick: () => buy(def.id),
    },
    h('span.sh-ico', iconFit(ico, 32)),
    h('span.sh-main',
      h('span.sh-name', t('shop.' + def.id)),
      h('span.sh-pips', { title: `${lv}/${def.max}` }, ...Array.from({ length: def.max }, (_, i) => h('i' + (i < lv ? '.on' : ''))), h('span.small.dim', `${lv}/${def.max}`)),
      cur ? h('span.small.sh-cur', t('shop.current', { n: cur })) : null,
      needs ? h('span.small.sh-need', icon(`icon_r_${relic}`, 1, { cls: 'dim' }), h('span', t('shop.needRelic', { n: t(`r.${relic}.name`) }))) : null),
    h('span.sh-price', max ? h('span.badge.new', t('menu.max')) : h('span.goldtag', icon('icon_ui_gold', 2), num(price))));
  };

  const refundBtn = h<'button'>('button.btn.sh-refund', { onclick: () => void refund() }, icon('icon_ui_reroll', 2), h('span', t('menu.refund')));

  function render(focusId?: string): void {
    grid.replaceChildren(...SHOP.map((d, i) => card(d, focusId ? d.id === focusId : i === 0)));
    refundBtn.disabled = spent() === 0;
    gold.update();
    if (focusId) grid.querySelector<HTMLElement>(`[data-id="${focusId}"]`)?.focus({ preventScroll: true });
  }

  function buy(id: string): void {
    const before = [...s.achievements];
    if (!buyShop(s, id)) { audio.sfx('error'); return; }
    audio.sfx('coin');
    app.persist();
    announceNew(app, before);
    render(id);
  }

  async function refund(): Promise<void> {
    if (!spent()) return;
    if (!(await app.confirm(t('menu.refundConfirm')))) return;
    const got = refundShop(s);
    app.persist();
    toast(t('menu.refundDone') + ': ' + num(got), 'icon_ui_gold');
    audio.sfx('coin');
    render();
    grid.querySelector<HTMLElement>('button')?.focus();
  }

  render();
  const el = h('div',
    header(t('menu.shop'), back, gold),
    h('div.body', h('p.small.dim.sh-intro', t('shop.intro')), grid, h('div.sh-foot', refundBtn)));
  return { el, onBack: back, music: 'title' };
});
