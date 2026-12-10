/**
 * Kodex: alles, was man schon gesehen hat, in Reitern. Unentdecktes erscheint als Silhouette mit „???“ und
 * (wenn möglich) einem Hinweis. Mit dem Relikt „Kodex-Fragment“ gibt es Hinweise zu allem.
 */
import { registerScreen } from '../../app';
import { h, icon, iconFit, hasFrame } from '../dom';
import { t } from '../../i18n';
import { WEAPONS, WEAPON_BY_ID, BASE_WEAPONS, FUSIONS } from '../../data/weapons';
import { PASSIVES } from '../../data/passives';
import { ENEMIES } from '../../data/enemies';
import { BOSSES } from '../../data/bosses';
import { RELICS, ITEMS } from '../../data/relics';
import { STAGES } from '../../data/stages';
import { ELEMENTS } from '../../core/types';
import { weaponRaw } from '../../core/stats';
import { codexCount, codexTotal } from '../../core/save';
import { header, num } from './title';
import { achDescById } from './achievements';

/** Icon-Name einer Waffe: Basis icon_w_<id>, Evolution icon_e_<basis>, Fusion icon_f_<id> */
export function weaponIcon(id: string): string {
  const w = WEAPON_BY_ID[id];
  if (w?.special === 'fusion') return 'icon_f_' + id;
  if (w?.special === 'evo' || id.endsWith('_evo')) return 'icon_e_' + id.replace(/_evo$/, '');
  return 'icon_w_' + id;
}
const itemIcon = (id: string): string => (hasFrame('icon_i_' + id) ? 'icon_i_' + id : ITEMS.find((i) => i.id === id)?.sprite ?? 'icon_i_' + id);

type Tab = 'weapons' | 'evos' | 'fusions' | 'passives' | 'enemies' | 'bosses' | 'relics' | 'items' | 'elements';
const TABS: { id: Tab; icon: string }[] = [
  { id: 'weapons', icon: 'icon_w_pulse' }, { id: 'evos', icon: 'icon_e_pulse' }, { id: 'fusions', icon: 'icon_f_plasmanet' },
  { id: 'passives', icon: 'icon_p_overclock' }, { id: 'enemies', icon: 'enemy_spam_0' }, { id: 'bosses', icon: 'icon_ui_hard' },
  { id: 'relics', icon: 'icon_r_dice' }, { id: 'items', icon: 'icon_i_heal' }, { id: 'elements', icon: 'icon_el_volt' },
];
const COMBOS = [1, 2, 3, 4, 5, 6, 7];

let lastTab: Tab = 'weapons';

registerScreen('codex', (app) => {
  const s = app.save, c = s.codex;
  const hints = s.relics.includes('codex');
  const back = () => app.show('title');
  const stageName = (id: string) => t(`s.${id}.name`);
  const stagesOf = (enemy: string) => STAGES.filter((st) => st.waves.some((w) => w.mix.some(([e]) => e === enemy))).map((st) => stageName(st.id));

  /** Eintrag: Sprite, Name, Beschreibung, Werte – oder Silhouette mit Hinweis */
  const entry = (known: boolean, spr: string, box: number, name: string, desc: string, facts: (Node | string | null)[], hint: string, badge?: HTMLElement | null) =>
    h('div.card.cx-entry' + (known ? '' : '.unknown'), { 'data-nav': true, tabindex: 0 },
      h('div.cx-spr', { style: `--box:${box}px` }, iconFit(spr, box, { sil: !known })),
      h('div.cx-text',
        h('div.cx-name', known ? name : t('codex.unknown'), known && badge ? badge : null),
        h('div.small.cx-desc' + (known ? '' : '.dim'), known ? desc : hint),
        known && facts.length ? h('div.cx-facts.small', ...facts) : null));
  const fact = (label: string, value: string, ico?: string) => h('span.cx-fact', ico ? icon(ico, 1) : null, h('span.dim', label), ' ', h('b', value));
  const elemFact = (el: string) => el === 'none' ? fact(t('codex.element'), t('el.none')) : h('span.cx-fact', icon('icon_el_' + el, 1), h('b', t('el.' + el)));
  const weaponFacts = (id: string) => {
    const w = WEAPON_BY_ID[id], r = weaponRaw(w, 1);
    return [elemFact(w.element), fact(t('wst.dmg'), num(r.dmg, 1)), fact(t('wst.cooldown'), num(r.cooldown, 2) + ' s')];
  };
  const recipe = (...parts: [string, string, boolean][]) => h('span.cx-recipe', ...parts.flatMap(([ico, name, known], i) => [
    i ? h('span.cx-plus', '+') : null, iconFit(ico, 16, { sil: !known }), h('span', known ? name : t('codex.unknown'))]));

  const count = (tab: Tab): [number, number] => {
    switch (tab) {
      case 'weapons': return [BASE_WEAPONS.filter((w) => c.weapons.includes(w.id)).length, BASE_WEAPONS.length];
      case 'evos': { const e = WEAPONS.filter((w) => w.special === 'evo'); return [e.filter((w) => c.weapons.includes(w.id)).length, e.length]; }
      case 'fusions': return [FUSIONS.filter((f) => c.weapons.includes(f.into)).length, FUSIONS.length];
      case 'passives': return [PASSIVES.filter((p) => c.passives.includes(p.id)).length, PASSIVES.length];
      case 'enemies': return [ENEMIES.filter((e) => c.enemies.includes(e.id)).length, ENEMIES.length];
      case 'bosses': return [BOSSES.filter((b) => c.bosses.includes(b.id)).length, BOSSES.length];
      case 'relics': return [RELICS.filter((r) => c.relics.includes(r.id)).length, RELICS.length];
      case 'items': return [ITEMS.filter((i) => c.items.includes(i.id)).length, ITEMS.length];
      case 'elements': return [ELEMENTS.length - 1, ELEMENTS.length - 1];
    }
  };

  const content = (tab: Tab): HTMLElement[] => {
    const locked = t('codex.hintLocked');
    switch (tab) {
      case 'weapons': return BASE_WEAPONS.map((w) => entry(c.weapons.includes(w.id), weaponIcon(w.id), 32, t(`w.${w.id}.name`), t(`w.${w.id}.desc`), weaponFacts(w.id),
        w.unlock && !s.weapons.includes(w.id) ? t('menu.unlockBy', { n: achDescById(w.unlock) }) : hints ? t(`w.${w.id}.desc`) : locked));
      case 'evos': return BASE_WEAPONS.filter((b) => b.evo).map((b) => {
        const e = b.evo!, known = c.weapons.includes(e.into), baseKnown = c.weapons.includes(b.id);
        const hint = baseKnown || hints ? t('w.evoHint', { n: t(`p.${e.passive}.name`) }) : locked;
        return entry(known, weaponIcon(e.into), 32, t(`w.${e.into}.name`), t(`w.${e.into}.desc`),
          [recipe([weaponIcon(b.id), t(`w.${b.id}.name`), true], [`icon_p_${e.passive}`, t(`p.${e.passive}.name`), true]), ...weaponFacts(e.into)],
          hint, h('span.badge.evo', t('lvl.evo')));
      });
      case 'fusions': return FUSIONS.map((f) => {
        const known = c.weapons.includes(f.into), ka = c.weapons.includes(f.a), kb = c.weapons.includes(f.b);
        const hint = ka || kb || hints ? t('w.fusionHint', { a: ka || hints ? t(`w.${f.a}.name`) : t('codex.unknown'), b: kb || hints ? t(`w.${f.b}.name`) : t('codex.unknown') }) : locked;
        return entry(known, weaponIcon(f.into), 32, t(`w.${f.into}.name`), t(`w.${f.into}.desc`),
          [recipe([weaponIcon(f.a), t(`w.${f.a}.name`), true], [weaponIcon(f.b), t(`w.${f.b}.name`), true]), ...weaponFacts(f.into)],
          hint, h('span.badge.fusion', t('lvl.fusion')));
      });
      case 'passives': return PASSIVES.map((p) => {
        const evolves = BASE_WEAPONS.filter((w) => w.evo?.passive === p.id);
        return entry(c.passives.includes(p.id), `icon_p_${p.id}`, 32, t(`p.${p.id}.name`), t(`p.${p.id}.desc`),
          evolves.length ? [h('span.cx-fact', h('span.dim', t('codex.evolves')), ...evolves.map((w) => iconFit(weaponIcon(w.id), 16, { sil: !c.weapons.includes(w.id) })))] : [],
          p.unlock && !s.passives.includes(p.id) ? t('menu.unlockBy', { n: achDescById(p.unlock) }) : hints ? t(`p.${p.id}.desc`) : locked);
      });
      case 'enemies': return ENEMIES.map((e) => entry(c.enemies.includes(e.id), `enemy_${e.id}_0`, 64, t(`e.${e.id}.name`), t(`e.${e.id}.desc`),
        [fact(t('codex.hp'), num(e.hp)), fact(t('wst.speed'), num(e.speed)), fact(t('wst.dmg'), num(e.dmg)), e.armor ? fact(t('stat.armor'), num(e.armor)) : null],
        hints && stagesOf(e.id).length ? t('codex.appears', { n: stagesOf(e.id).join(', ') }) : locked));
      case 'bosses': return BOSSES.map((b) => {
        const st = STAGES.find((x) => x.bosses.includes(b.id));
        return entry(c.bosses.includes(b.id), `boss_${b.id}_0`, 64, t(`b.${b.id}.name`), t(`b.${b.id}.desc`),
          [fact(t('codex.hp'), num(b.hp)), fact(t('wst.dmg'), num(b.dmg)), st ? fact(t('codex.where'), stageName(st.id)) : null],
          hints && st ? t('codex.appears', { n: stageName(st.id) }) : locked, b.final ? h('span.badge', t('codex.final')) : null);
      });
      case 'relics': return RELICS.map((r) => entry(c.relics.includes(r.id), `icon_r_${r.id}`, 32, t(`r.${r.id}.name`), t(`r.${r.id}.desc`),
        [fact(t('codex.where'), stageName(r.stage))], hints ? t('r.hint', { n: stageName(r.stage) }) : locked));
      case 'items': return ITEMS.map((i) => entry(c.items.includes(i.id), itemIcon(i.id), 32, t(`i.${i.id}.name`), t(`i.${i.id}.desc`), [], hints ? t(`i.${i.id}.desc`) : locked));
      case 'elements': return [
        h('h3.cx-sub', t('codex.elements')),
        ...ELEMENTS.filter((e) => e !== 'none').map((e) => entry(true, 'icon_el_' + e, 32, t('el.' + e), t('eld.' + e), [], '')),
        h('h3.cx-sub', t('codex.combos')),
        ...COMBOS.map((n) => h('div.card.cx-entry.cx-combo', { 'data-nav': true, tabindex: 0 },
          h('div.cx-num', String(n)), h('div.cx-text', h('div.cx-name', t(`combo.${n}`)), h('div.small.cx-desc', t(`combo.${n}.desc`))))),
      ];
    }
  };

  const tabBtns: Partial<Record<Tab, HTMLButtonElement>> = {};
  const tabBar = h('div.cx-tabs', { role: 'tablist' }, ...TABS.map((tb) => {
    const [a, b] = count(tb.id);
    const btn = h<'button'>('button.btn.cx-tab', { role: 'tab', 'data-tab': tb.id, onclick: () => setTab(tb.id), title: t('codex.' + tb.id) },
      iconFit(tb.icon, 24), h('span.cx-tab-l', t('codex.' + tb.id)), h('span.cx-tab-n', a >= b ? icon('icon_ui_check', 1) : `${a}/${b}`));
    tabBtns[tb.id] = btn;
    return btn;
  }));
  const grid = h('div.cx-grid');
  const body = h('div.body', grid);

  function setTab(tab: Tab): void {
    lastTab = tab;
    for (const tb of TABS) {
      tabBtns[tb.id]!.classList.toggle('sel', tb.id === tab);
      tabBtns[tb.id]!.setAttribute('aria-selected', String(tb.id === tab));
    }
    grid.className = 'cx-grid cx-' + tab;
    grid.replaceChildren(...content(tab));
    body.scrollTop = 0;
  }
  setTab(lastTab);
  tabBtns[lastTab]!.setAttribute('data-autofocus', '');

  const el = h('div',
    header(t('menu.codex'), back, h('span.cx-total', icon('icon_ui_codex', 2), h('span', t('codex.found', { a: codexCount(s, 'all'), b: codexTotal() })))),
    tabBar, body);

  /** Pfeil hoch aus der obersten Reihe springt auf den aktiven Reiter, LB/Q und R wechseln den Reiter */
  const onNav = (e: string): boolean => {
    const a = document.activeElement as HTMLElement | null;
    if (e === 'up' && a && grid.contains(a)) {
      const top = a.getBoundingClientRect().top;
      const above = Array.from(grid.querySelectorAll<HTMLElement>('[data-nav]')).some((x) => x.getBoundingClientRect().bottom <= top + 2);
      if (!above) { tabBtns[lastTab]!.focus(); return true; }
    }
    if (e === 'down' && a && tabBar.contains(a)) {
      grid.querySelector<HTMLElement>('[data-nav]')?.focus();
      return true;
    }
    if (e === 'alt2' || e === 'alt3' || e === 'alt1') {
      const i = TABS.findIndex((x) => x.id === lastTab);
      const n = TABS[(i + (e === 'alt1' ? 1 : TABS.length - 1)) % TABS.length].id;
      setTab(n);
      tabBtns[n]!.focus();
      return true;
    }
    return false;
  };
  return { el, onBack: back, onNav, music: 'title' };
});
