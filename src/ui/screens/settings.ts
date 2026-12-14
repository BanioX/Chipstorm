/**
 * Einstellungen: Ton, Anzeige, Steuerung (Tasten neu belegen), Spielstand. Jede Änderung wird sofort angewendet
 * und gespeichert. Ein Sprachwechsel baut den Bildschirm neu auf (arg.focus hält den Fokus auf dem Knopf).
 */
import { registerScreen } from '../../app';
import { h, icon, toast } from '../dom';
import { getLang, has, t } from '../../i18n';
import { audio } from '../../audio/audio';
import { input } from '../../input/input';
import { DEFAULT_KEYS, fresh, type Action, type Settings } from '../../core/save';
import { exportSave, importSave } from '../../platform/storage';
import { header } from './title';

const ACTIONS: Action[] = ['up', 'down', 'left', 'right', 'confirm', 'pause', 'debug'];
const LANGS: Settings['lang'][] = ['auto', 'de', 'en'];
type BoolKey = 'shake' | 'dmgNumbers' | 'enemyBars' | 'reduceFlash' | 'colorblind' | 'showFps';

/** Tastencode lesbar machen: KeyW → W, ArrowUp → ↑, Space → Leertaste */
export function keyName(code: string): string {
  if (has('keyname.' + code)) return t('keyname.' + code);
  const arrows: Record<string, string> = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
  if (arrows[code]) return arrows[code];
  return code.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, 'Num ');
}

registerScreen('settings', (app, arg) => {
  const st = app.save.settings;
  const focusId = (arg as { focus?: string } | undefined)?.focus;
  const back = () => { cancelCapture(); app.show('title'); };
  const save = () => { app.applySettings(); app.persist(); };

  // ---------- Bausteine ----------
  const row = (label: string, ctl: Node, id?: string) => h('div.se-row', { 'data-row': id }, h('label.se-label', label), h('div.se-ctl', ctl));
  const section = (title: string, ico: string, ...rows: (Node | null)[]) => h('section.panel.se-sec', h('h2', icon(ico, 2), title), ...rows);

  const slider = (key: 'music' | 'sfx' | 'uiScale', min: number, max: number, step: number, fmt: (v: number) => string, onChange?: (v: number) => void) => {
    const out = h('output.se-val', fmt(st[key]));
    const inp = h<'input'>('input', { type: 'range', min, max, step, value: st[key], 'aria-label': t('set.' + key), 'data-autofocus': focusId === key });
    inp.addEventListener('input', () => {
      const v = Math.round(Number(inp.value) / step) * step;
      st[key] = Number(v.toFixed(2));
      out.textContent = fmt(st[key]);
      save();
      onChange?.(st[key]);
    });
    return h('div.se-slider', inp, out);
  };
  const percent = (v: number) => Math.round(v * 100) + (getLang() === 'de' ? '\u00a0%' : '%');

  const toggle = (key: BoolKey) => {
    const b = h<'button'>('button.btn.se-tog', { 'data-autofocus': focusId === key, onclick: () => { st[key] = !st[key]; sync(); save(); } });
    const sync = () => { b.classList.toggle('on', st[key]); b.replaceChildren(h('i.se-led'), h('span', st[key] ? t('set.on') : t('set.off'))); b.setAttribute('aria-pressed', String(st[key])); };
    sync();
    return b;
  };

  // ---------- Ton ----------
  let lastSfx = 0;
  const audioSec = section(t('set.audio'), 'icon_ui_sound',
    row(t('set.music'), slider('music', 0, 1, 0.05, percent)),
    row(t('set.sfx'), slider('sfx', 0, 1, 0.05, percent, () => {
      const now = performance.now();
      if (now - lastSfx > 120) { lastSfx = now; audio.sfx('coin'); }
    })));

  // ---------- Anzeige ----------
  const langLabel = (l: Settings['lang']) => (l === 'auto' ? t('set.langAuto') : t('set.lang.' + l));
  const langBtn = h('button.btn.se-cycle', {
    'data-autofocus': focusId === 'lang',
    onclick: () => {
      st.lang = LANGS[(LANGS.indexOf(st.lang) + 1) % LANGS.length];
      save();
      app.show('settings', { focus: 'lang' });
    },
  }, h('span', langLabel(st.lang)), icon('icon_ui_reroll', 1));

  const fsOk = typeof document.documentElement.requestFullscreen === 'function' && document.fullscreenEnabled !== false;
  const fsBtn = h<'button'>('button.btn.se-tog');
  const syncFs = () => {
    const on = !!document.fullscreenElement;
    fsBtn.classList.toggle('on', on);
    fsBtn.replaceChildren(h('i.se-led'), h('span', on ? t('set.on') : t('set.off')));
  };
  fsBtn.addEventListener('click', () => {
    const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    void p?.catch(() => undefined).finally(syncFs);
  });
  syncFs();
  const onFs = () => syncFs();

  const displaySec = section(t('set.display'), 'icon_ui_gear',
    row(t('set.lang'), langBtn),
    row(t('set.uiScale'), slider('uiScale', 0.8, 1.4, 0.1, (v) => '×' + v.toLocaleString(getLang(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }))),
    fsOk ? row(t('set.fullscreen'), fsBtn) : null,
    row(t('set.shake'), toggle('shake')),
    row(t('set.dmgNumbers'), toggle('dmgNumbers')),
    row(t('set.enemyBars'), toggle('enemyBars')),
    row(t('set.reduceFlash'), toggle('reduceFlash')),
    row(t('set.colorblind'), toggle('colorblind')),
    row(t('set.fps'), toggle('showFps')));

  // ---------- Steuerung ----------
  let capturing: { btn: HTMLButtonElement; action: Action; token: object } | null = null;
  const keyBtns: Partial<Record<Action, HTMLButtonElement>> = {};
  const keyLabel = (a: Action) => h('span.se-keys', ...st.keys[a].map((c, i) => h('kbd' + (i ? '.alt' : ''), keyName(c))));
  const syncKey = (a: Action) => { keyBtns[a]?.classList.remove('wait'); keyBtns[a]?.replaceChildren(keyLabel(a)); };
  function cancelCapture(): void {
    if (!capturing) return;
    const a = capturing.action;
    capturing = null;
    input.cancelCapture();
    syncKey(a);
  }
  const rebind = (a: Action) => {
    cancelCapture();
    const btn = keyBtns[a]!;
    const token = {};
    capturing = { btn, action: a, token };
    btn.classList.add('wait');
    btn.replaceChildren(h('span', t('set.rebind')));
    input.captureKey((code) => {
      if (capturing?.token !== token) return; // abgebrochen
      capturing = null;
      if (code !== 'Escape') {
        const keys = [code, ...DEFAULT_KEYS[a].slice(1).filter((k) => k !== code)];
        // Esc bleibt immer Pause/Zurück, sonst kommt man aus keinem Menü mehr heraus
        if (a === 'pause' && !keys.includes('Escape')) keys.push('Escape');
        st.keys[a] = keys;
        save();
        audio.sfx('click');
      }
      syncKey(a);
      requestAnimationFrame(() => btn.focus());
    });
  };
  const keyRows = ACTIONS.map((a) => {
    const b = h<'button'>('button.btn.se-key', { 'data-autofocus': focusId === 'key-' + a, onclick: () => rebind(a) });
    keyBtns[a] = b;
    syncKey(a);
    return row(t('key.' + a), b);
  });
  const controlsSec = section(t('set.controls'), 'icon_ui_play',
    ...keyRows,
    h('div.se-row.se-actions', h('button.btn', {
      onclick: () => { cancelCapture(); st.keys = structuredClone(DEFAULT_KEYS); save(); for (const a of ACTIONS) syncKey(a); toast(t('set.keysReset')); },
    }, icon('icon_ui_reroll', 2), t('set.resetKeys'))),
    h('p.small.dim.se-help', t('set.padHelp')),
    h('p.small.dim.se-help', t('set.touchHelp')));

  // ---------- Spielstand ----------
  const dataSec = section(t('set.data'), 'icon_ui_codex',
    h('div.se-btns',
      h('button.btn', { onclick: async () => { if (await exportSave(app.save)) toast(t('set.copied'), 'icon_ui_codex'); } }, t('set.export')),
      h('button.btn', {
        onclick: async () => {
          const s = await importSave();
          if (!s) { toast(t('set.importFail')); audio.sfx('error'); return; }
          Object.assign(app.save, s);
          app.pick.char = s.lastChar; app.pick.stage = s.lastStage; app.pick.hard = false;
          app.applySettings();
          app.persist();
          toast(t('set.importOk'), 'icon_ui_check');
          app.show('settings');
        },
      }, t('set.import')),
      h('button.btn', {
        onclick: () => { app.save.tutorialDone = false; app.persist(); toast(t('set.tutorialOn'), 'icon_ui_check'); },
      }, t('set.tutorial')),
      h('button.btn.se-danger', {
        onclick: async () => {
          if (!(await app.confirm(t('set.resetConfirm')))) return;
          const f = fresh();
          f.settings = app.save.settings;
          Object.assign(app.save, f);
          app.pick.char = 'bit'; app.pick.stage = 'hall'; app.pick.hard = false;
          app.persist();
          toast(t('set.resetDone'));
        },
      }, t('set.reset'))),
    h('p.small.dim', t('set.dataHelp')));

  const el = h('div',
    header(t('menu.settings'), back),
    h('div.body', h('div.se-cols', h('div.col', audioSec, displaySec), h('div.col', controlsSec, dataSec))));

  /** Während auf eine Taste gewartet wird, keine Menü-Navigation (B am Gamepad bricht ab) */
  const onNav = (e: string): boolean => {
    if (!capturing) return false;
    if (e === 'back') { cancelCapture(); return true; }
    return true;
  };
  if (!focusId) el.querySelector('input[type=range]')?.setAttribute('data-autofocus', '');

  return {
    el, onBack: back, onNav, music: 'title',
    onShow: () => document.addEventListener('fullscreenchange', onFs),
    onHide: () => { cancelCapture(); document.removeEventListener('fullscreenchange', onFs); },
  };
});
