/**
 * Titelbild: Illustration als Hintergrund, Logo, Hauptmenü. Enthält außerdem kleine Helfer, die alle Menüs teilen
 * (Kopfzeile, Goldanzeige, Zahlen, Sprite-Animation).
 */
import { registerScreen, type App } from '../../app';
import { h, icon, frameOf, hasFrame, fmtNum } from '../dom';
import { getLang, t } from '../../i18n';
import { platformName } from '../../platform/storage';
import { ACHIEVEMENTS } from '../../data/achievements';

// ---------- gemeinsame Helfer für alle Menüs ----------

/** Zahl mit Tausenderpunkten bzw. Dezimalkomma der aktuellen Sprache */
export function num(n: number, digits = 2): string {
  return n.toLocaleString(getLang(), { maximumFractionDigits: digits });
}

/** Goldanzeige; update() setzt den Wert neu */
export function goldTag(app: App): HTMLElement & { update(): void } {
  const val = h('span', fmtNum(app.save.gold));
  const el = h('span.goldtag', { title: t('menu.gold') }, icon('icon_ui_gold', 2), val) as unknown as HTMLElement & { update(): void };
  el.update = () => { val.textContent = fmtNum(app.save.gold); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); };
  return el;
}

/** Kopfzeile: Zurück-Knopf, Titel, rechts beliebige Elemente */
export function header(title: string, onBack: (() => void) | null, ...right: (Node | null)[]): HTMLElement {
  return h('div.top',
    onBack ? h('button.btn.icon-only.back', { 'aria-label': t('menu.back'), title: t('menu.back'), onclick: onBack }, icon('icon_ui_back', 2)) : null,
    h('h1', title),
    ...right);
}

/** Figuren über 24 px (Kunst-Brett) so gross wie die anderen zeigen */
function fitScale(base: string, scale: number): number {
  const f = frameOf(base + '_0');
  return f && Math.max(f.w, f.h) > 24 ? (scale * 24) / Math.max(f.w, f.h) : scale;
}

/** Läuft Sprite-Animationen (Frames name_0..3) im Takt; stop() in onHide aufrufen */
export class Anim {
  private list: { el: HTMLElement; base: string; scale: number; n: number }[] = [];
  private timer = 0;
  private i = 0;
  add(el: HTMLElement, base: string, scale: number, n = 4): HTMLElement {
    let k = n;
    while (k > 1 && !hasFrame(`${base}_${k - 1}`)) k--;
    this.list.push({ el, base, scale: fitScale(base, scale), n: k });
    return el;
  }
  /** Sprite erzeugen und gleich animieren */
  sprite(base: string, scale: number, opts: { sil?: boolean; cls?: string } = {}): HTMLSpanElement {
    const el = icon(base + '_0', fitScale(base, scale), opts);
    this.add(el, base, scale);
    return el;
  }
  start(ms = 170): void {
    this.stop();
    this.timer = window.setInterval(() => {
      this.i++;
      for (const a of this.list) {
        const f = frameOf(`${a.base}_${this.i % a.n}`);
        if (f) a.el.style.backgroundPosition = `${-f.x * a.scale}px ${-f.y * a.scale}px`;
      }
    }, ms);
  }
  clear(): void { this.list = []; }
  stop(): void { if (this.timer) clearInterval(this.timer); this.timer = 0; }
}

// ---------- Titelbild ----------

registerScreen('title', (app) => {
  const anim = new Anim();
  const art = h('div.t-art');
  const logo = h('div.t-logo');
  const motes = h('div.t-motes');
  for (let i = 0; i < 9; i++) {
    const g = icon(`gem_${1 + (i % 3)}`, 2 + (i % 2), { cls: 't-mote' });
    g.style.setProperty('--x', `${(i * 37 + 11) % 100}%`);
    g.style.setProperty('--d', `${7 + (i % 4) * 2.2}s`);
    g.style.setProperty('--delay', `${-(i * 1.7)}s`);
    motes.appendChild(g);
  }

  const done = app.save.achievements.length;
  const btn = (cls: string, ico: string, label: string, onclick: () => void, extra?: Node | null, auto = false) =>
    h('button.btn' + cls, { onclick, 'data-autofocus': auto }, icon(ico, 2), h('span.t-label', label), extra ?? null);

  const menu = h('nav.t-menu',
    btn('.primary.big.t-play', 'icon_ui_play', t('menu.play'), () => app.show('chars'), null, true),
    h('div.t-grid',
      btn('', 'icon_ui_shop', t('menu.shop'), () => app.show('shop')),
      btn('', 'icon_ui_codex', t('menu.codex'), () => app.show('codex')),
      btn('', 'icon_ui_trophy', t('menu.achievements'), () => app.show('achievements'), h('span.t-count', `${done}/${ACHIEVEMENTS.length}`)),
      btn('', 'icon_ui_gear', t('menu.settings'), () => app.show('settings')),
      btn('', 'icon_ui_star', t('menu.credits'), () => app.show('credits')),
      platformName() === 'desktop' ? btn('.t-exit', 'icon_ui_back', t('menu.exit'), () => window.close()) : null,
    ),
  );

  const walker = anim.sprite('char_' + (app.save.chars.includes(app.pick.char) ? app.pick.char : 'bit'), 2, { cls: 't-walker' });
  const gold = goldTag(app);
  // Sprachschalter direkt auf dem Titel: DE | EN, die aktive Sprache leuchtet
  const langSw = h('div.t-lang', { role: 'group', 'aria-label': t('set.lang') },
    ...(['de', 'en'] as const).map((l) => h('button.btn.t-lang-btn' + (getLang() === l ? '.on' : ''), {
      'aria-pressed': String(getLang() === l), title: t('set.lang.' + l),
      onclick: () => {
        if (getLang() === l) return;
        app.save.settings.lang = l; app.applySettings(); app.persist();
        app.show('title');
      },
    }, l.toUpperCase())));
  const el = h('div',
    art, h('div.t-shade'), motes,
    h('div.t-head', langSw, gold),
    h('div.t-main', logo, h('p.t-tag', t('game.tagline')), menu),
    h('div.t-foot', walker, h('span.dim.small', t('menu.version', { n: __VERSION__ }))),
  );

  // Illustration deckend und Logo passend skalieren (ganzzahlig, damit die Pixel scharf bleiben)
  const fit = () => {
    const w = el.clientWidth || innerWidth, hh = el.clientHeight || innerHeight;
    const s = Math.max(1, Math.ceil(Math.max(w / 240, hh / 135)));
    art.replaceChildren(icon('title_art', s));
    const lf = frameOf('logo');
    // ganzzahlig, solange das Logo damit groß genug wird; auf schmalen Bildschirmen in halben Schritten
    let ls = lf ? Math.min(5, (Math.min(w, 900) * 0.86) / lf.w, hh / 5 / lf.h) : 2;
    ls = ls >= 2 ? Math.floor(ls) : Math.max(1, Math.floor(ls * 2) / 2);
    logo.replaceChildren(icon('logo', ls));
  };
  const ro = new ResizeObserver(fit);

  return {
    el,
    music: 'title',
    onShow: () => { fit(); ro.observe(el); anim.start(160); },
    onHide: () => { ro.disconnect(); anim.stop(); },
  };
});
