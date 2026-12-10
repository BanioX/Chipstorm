/**
 * Fokus-Navigation für Menüs mit Tastatur und Gamepad. Alle fokussierbaren Elemente (button, [data-nav], input)
 * im aktiven Bildschirm sind erreichbar; Pfeile/Stick suchen räumlich das nächste Element in der Richtung.
 * Maus und Touch klicken direkt. Der aktive Bildschirm bekommt 'back' über onBack.
 */
import { input, type NavEvent } from '../input/input';
import { audio } from '../audio/audio';

const SEL = 'button:not([disabled]), [data-nav], input[type=range], select';

export interface NavScope {
  root: HTMLElement;
  onBack?: () => void;
  /** Rückgabe true = Ereignis verbraucht */
  onNav?: (e: NavEvent) => boolean;
}

class Nav {
  private stack: NavScope[] = [];
  enabled = true;

  init(): void {
    input.onNav((e) => this.handle(e));
    document.addEventListener('focusin', (ev) => {
      const el = ev.target as HTMLElement;
      if (el && el.matches?.(SEL)) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    // Hover-Ton für Maus
    document.addEventListener('pointerover', (ev) => {
      const el = (ev.target as HTMLElement)?.closest?.('button');
      if (el && !(el as HTMLButtonElement).disabled && (ev as PointerEvent).pointerType === 'mouse') audio.sfx('hover', { vol: 0.4 });
    });
    document.addEventListener('click', (ev) => {
      const el = (ev.target as HTMLElement)?.closest?.('button');
      if (el && !el.classList.contains('silent')) audio.sfx(el.classList.contains('back') ? 'back' : 'click');
    }, true);
  }
  push(scope: NavScope, focusFirst = true): void {
    this.stack.push(scope);
    if (focusFirst) requestAnimationFrame(() => this.focusFirst());
  }
  pop(scope?: NavScope): void {
    if (scope) this.stack = this.stack.filter((s) => s !== scope);
    else this.stack.pop();
    requestAnimationFrame(() => { if (!this.current()?.root.contains(document.activeElement)) this.focusFirst(); });
  }
  replace(scope: NavScope): void { this.stack = [scope]; requestAnimationFrame(() => this.focusFirst()); }
  clear(): void { this.stack = []; }
  current(): NavScope | undefined { return this.stack[this.stack.length - 1]; }

  focusables(): HTMLElement[] {
    const s = this.current();
    if (!s) return [];
    return Array.from(s.root.querySelectorAll<HTMLElement>(SEL)).filter((el) => el.offsetParent !== null && !el.closest('[inert]'));
  }
  focusFirst(): void {
    const s = this.current();
    if (!s) return;
    const pref = s.root.querySelector<HTMLElement>('[data-autofocus]');
    const list = this.focusables();
    const el = pref && pref.offsetParent !== null ? pref : list[0];
    el?.focus({ preventScroll: false });
  }

  private handle(e: NavEvent): void {
    const s = this.current();
    if (!s || !this.enabled) return;
    if (s.onNav?.(e)) return;
    if (e === 'back') { if (s.onBack) { audio.sfx('back'); s.onBack(); } return; }
    if (e === 'confirm') {
      const el = document.activeElement as HTMLElement | null;
      if (el && s.root.contains(el) && !(el.tagName === 'INPUT' && (el as HTMLInputElement).type === 'range')) el.click();
      return;
    }
    if (e === 'up' || e === 'down' || e === 'left' || e === 'right') this.move(e);
  }

  /** Räumliche Navigation: nächstes Element in Richtung, gewichtet nach Abweichung */
  move(dir: 'up' | 'down' | 'left' | 'right'): void {
    const list = this.focusables();
    if (!list.length) return;
    const cur = document.activeElement as HTMLElement | null;
    if (!cur || !list.includes(cur)) { list[0].focus(); return; }
    if (cur.tagName === 'INPUT' && (cur as HTMLInputElement).type === 'range' && (dir === 'left' || dir === 'right')) {
      const r = cur as HTMLInputElement;
      const step = Number(r.step) || 0.05;
      r.value = String(Math.min(Number(r.max), Math.max(Number(r.min), Number(r.value) + (dir === 'left' ? -step : step))));
      r.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    const a = cur.getBoundingClientRect();
    const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best: HTMLElement | null = null, bs = Infinity;
    for (const el of list) {
      if (el === cur) continue;
      const b = el.getBoundingClientRect();
      const bx = b.left + b.width / 2, by = b.top + b.height / 2;
      const dx = bx - ax, dy = by - ay;
      let main: number, side: number;
      if (dir === 'up') { main = -dy; side = Math.abs(dx); if (b.bottom > a.top + 4) continue; }
      else if (dir === 'down') { main = dy; side = Math.abs(dx); if (b.top < a.bottom - 4) continue; }
      else if (dir === 'left') { main = -dx; side = Math.abs(dy); if (b.right > a.left + 4) continue; }
      else { main = dx; side = Math.abs(dy); if (b.left < a.right - 4) continue; }
      if (main <= 0) continue;
      const sc = main + side * 2.2;
      if (sc < bs) { bs = sc; best = el; }
    }
    if (best) { best.focus(); audio.sfx('hover', { vol: 0.5 }); }
  }
}
export const nav = new Nav();
