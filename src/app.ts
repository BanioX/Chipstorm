/**
 * App-Steuerung: Spielstand, Einstellungen, Bildschirme (Menüs) und der Übergang in einen Lauf.
 * Menü-Bildschirme registrieren sich über registerScreen() (src/ui/screens/*), der Lauf selbst liegt in src/render/run.ts.
 */
import { audio } from './audio/audio';
import type { Track } from './audio/api';
import { setLang, t } from './i18n';
import { input } from './input/input';
import { nav, type NavScope } from './ui/nav';
import { h, toast } from './ui/dom';
import { writeSave } from './platform/storage';
import { checkAchievements, type SaveData } from './core/save';
import type { AchievementDef } from './core/types';

export interface Screen {
  el: HTMLElement;
  /** Zurück-Aktion (Esc, B, Zurück-Knopf) */
  onBack?: () => void;
  /** eigene Navigation; true = verbraucht */
  onNav?: NavScope['onNav'];
  music?: Track;
  onShow?: () => void;
  onHide?: () => void;
}
export type ScreenFactory = (app: App, arg?: unknown) => Screen;
export type ScreenName = 'title' | 'chars' | 'stages' | 'shop' | 'codex' | 'achievements' | 'settings' | 'credits';

const registry: Partial<Record<ScreenName, ScreenFactory>> = {};
export function registerScreen(name: ScreenName, f: ScreenFactory): void { registry[name] = f; }

/** Was ein Lauf von der App braucht (wird von render/run.ts gesetzt) */
export interface RunHost {
  start(opts: { char: string; stage: string; hard: boolean }): void;
  active(): boolean;
}

export class App {
  save: SaveData;
  readonly ui: HTMLElement;
  private cur: { name: ScreenName; s: Screen; scope: NavScope } | null = null;
  run: RunHost | null = null;
  /** Auswahl auf dem Weg Programm → Sektor */
  pick = { char: 'bit', stage: 'hall', hard: false };

  constructor(save: SaveData) {
    this.save = save;
    this.ui = document.getElementById('ui')!;
    this.pick.char = save.lastChar; this.pick.stage = save.lastStage;
  }

  persist(): void { writeSave(this.save); }

  /** Erfolge prüfen, melden und speichern */
  checkAch(): AchievementDef[] {
    const got = checkAchievements(this.save);
    for (const a of got) { toast(t('ach.unlocked', { n: t('achn.' + a.id) }), 'icon_ui_trophy', 3200); audio.sfx('unlock'); }
    if (got.length) this.persist();
    return got;
  }

  applySettings(): void {
    const s = this.save.settings;
    setLang(s.lang);
    audio.setVolumes(s.music, s.sfx);
    input.keys = s.keys;
    document.documentElement.style.setProperty('--ui', String(s.uiScale));
    document.body.classList.toggle('cb', s.colorblind);
    document.body.classList.toggle('calm', s.reduceFlash);
  }

  /** Menü-Bildschirm zeigen (ersetzt den aktuellen) */
  show(name: ScreenName, arg?: unknown): void {
    const f = registry[name];
    if (!f) { console.warn('Bildschirm fehlt', name); return; }
    this.hideMenu();
    const s = f(this, arg);
    s.el.classList.add('screen', 'screen-' + name);
    this.ui.appendChild(s.el);
    const scope: NavScope = { root: s.el, onBack: s.onBack, onNav: s.onNav };
    nav.replace(scope);
    this.cur = { name, s, scope };
    if (s.music) audio.music(s.music);
    s.onShow?.();
    input.touchEnabled = false;
    document.body.classList.add('in-menu');
  }
  hideMenu(): void {
    if (!this.cur) return;
    this.cur.s.onHide?.();
    this.cur.s.el.remove();
    nav.pop(this.cur.scope);
    this.cur = null;
    document.body.classList.remove('in-menu');
  }
  current(): ScreenName | null { return this.cur?.name ?? null; }

  /** Lauf starten mit der aktuellen Auswahl */
  startRun(): void {
    this.save.lastChar = this.pick.char; this.save.lastStage = this.pick.stage;
    this.persist();
    this.hideMenu();
    this.run?.start({ ...this.pick });
  }

  /** Ja/Nein-Dialog über allem */
  confirm(text: string): Promise<boolean> {
    return new Promise((res) => {
      const close = (v: boolean) => { el.remove(); nav.pop(scope); res(v); };
      const el = h('div.modal', h('div.panel.dialog', h('p', text),
        h('div.row', h('button.btn', { onclick: () => close(true) }, t('menu.yes')), h('button.btn.back', { 'data-autofocus': true, onclick: () => close(false) }, t('menu.no')))));
      const scope: NavScope = { root: el, onBack: () => close(false) };
      this.ui.appendChild(el);
      nav.push(scope);
    });
  }
}
