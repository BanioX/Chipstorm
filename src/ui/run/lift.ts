/** Lift nach dem Boss: Pause zum Planen (Build, Evolutionen, Fusionen, Fertigung), eine Wartung wählen, eine Etage tiefer */
import type { App } from '../../app';
import type { World } from '../../core/world';
import { h, icon, iconFit } from '../dom';
import { nav, type NavScope } from '../nav';
import { weaponIcon } from './describe';
import { rollBoons } from '../../core/lift';
import { FUSIONS, MAX_WEAPON_LEVEL } from '../../data/weapons';
import { t } from '../../i18n';
import { audio } from '../../audio/audio';

const BOON_ICON: Record<string, string> = { repair: 'icon_ui_heart', tune: 'icon_ui_reroll', fab: 'part_chip', overclock: 'icon_p_overclock', sweep: 'icon_i_magnet' };

export function openLift(app: App, w: World, done: (boon: string | null) => void): void {
  const boons = rollBoons(w);
  let pick: string | null = null;
  const has = (id: string) => w.weapons.find((x) => x.def.id === id);
  const hasP = (id: string) => w.passives.some((p) => p.id === id);

  // Build
  const build = h('div.lbuild',
    ...w.weapons.map((x) => h('div.lslot' + (x.def.special ? '.special' : x.level >= MAX_WEAPON_LEVEL ? '.max' : ''), iconFit(weaponIcon(x.def.id), 24), x.def.special ? null : h('b', String(x.level)))),
    ...w.passives.map((p) => h('div.lslot.p', iconFit('icon_p_' + p.id, 24), h('b', String(p.level)))));

  // Pläne: Evolutionen der eigenen Waffen, Fusionen, für die schon eine Hälfte da ist
  const plans: HTMLElement[] = [];
  for (const x of w.weapons) {
    const evo = x.def.evo;
    if (!evo || x.def.special) continue;
    const lvOk = x.level >= MAX_WEAPON_LEVEL, pOk = hasP(evo.passive);
    plans.push(h('div.lplan' + (lvOk && pOk ? '.ready' : ''),
      iconFit(weaponIcon(x.def.id), 22), h('span.lv' + (lvOk ? '.ok' : ''), `${x.level}/${MAX_WEAPON_LEVEL}`),
      h('span.plus', '+'), iconFit('icon_p_' + evo.passive, 22), h('span.ok', pOk ? '✓' : ''),
      h('span.arrow', '→'), iconFit(weaponIcon(evo.into), 22),
      h('span.lname', t(`w.${evo.into}.name`), h('small', lvOk && pOk ? t('lift.evoReady') : !pOk ? t('lift.needPassive', { n: t(`p.${evo.passive}.name`) }) : t('lift.needLevel')))));
  }
  for (const f of FUSIONS) {
    const a = has(f.a), b = has(f.b);
    if (!a && !b) continue;
    const ready = !!a && !!b && a.level >= MAX_WEAPON_LEVEL && b.level >= MAX_WEAPON_LEVEL;
    plans.push(h('div.lplan.fusion' + (ready ? '.ready' : ''),
      iconFit(weaponIcon(f.a), 22), h('span.ok', a ? '✓' : ''), h('span.plus', '+'), iconFit(weaponIcon(f.b), 22), h('span.ok', b ? '✓' : ''),
      h('span.arrow', '→'), iconFit(weaponIcon(f.into), 22),
      h('span.lname', t(`w.${f.into}.name`), h('small', ready ? t('lift.fusionReady') : !a || !b ? t('lift.needWeapon', { n: t(`w.${(!a ? f.a : f.b)}.name`) }) : t('lift.needBoth')))));
  }

  // Fertigung
  const fb = w.fab;
  const fab = h('div.lfab',
    iconFit('part_chip', 18), h('span', '×' + fb.chips),
    iconFit('part_gpu', 26), h('span', '×' + fb.gpus),
    h('span.dim', t('lift.nodes', { n: fb.installed })),
    h('div.bar', h('i', { style: `transform:scaleX(${Math.min(1, fb.pts / fb.need)})` })));

  // Wartung
  const go = h<'button'>('button.btn.primary.big', { disabled: true, onclick: () => finish() }, icon('icon_ui_play', 2), t('lift.go'));
  const cards = boons.map((id) => {
    const c = h<'button'>('button.btn.lboon', { onclick: () => { pick = id; for (const o of cards) o.classList.toggle('on', o === c); go.disabled = false; audio.sfx('pickup'); } },
      iconFit(BOON_ICON[id] ?? 'icon_ui_star', 28), h('div', h('div.upname', t(`boon.${id}.name`)), h('div.small.dim', t(`boon.${id}.desc`))));
    return c;
  });
  cards[0].setAttribute('data-autofocus', 'true');

  const el = h('div.overlay.lift',
    h('div.lpanel',
      h('div.top', h('h1', icon('icon_ui_level', 2), t('lift.title', { n: w.floorLevel + 1 })), h('div.small.dim', t('lift.hint'))),
      h('div.lbody',
        h('div.col', h('h3', t('lift.build')), build, h('h3', t('lift.fab')), fab),
        h('div.col', h('h3', t('lift.plans')), plans.length ? h('div.lplans', ...plans) : h('div.small.dim', t('lift.noPlans')))),
      h('h3', t('lift.service')), h('div.lboons', ...cards),
      h('div.row.center', go)));
  const finish = () => { if (!pick) return; el.classList.add('out'); nav.pop(scope); setTimeout(() => el.remove(), 160); done(pick); };
  const scope: NavScope = { root: el, onNav: (e) => e === 'pause' || e === 'back' };
  app.ui.appendChild(el);
  nav.push(scope);
}
