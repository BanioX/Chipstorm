/** Kurzes Tutorial in der ersten Minute des ersten Laufs: Bewegen, Waffen, Kristalle, Level-up, Pause */
import type { App } from '../../app';
import type { World } from '../../core/world';
import { h, icon } from '../dom';
import { input } from '../../input/input';
import { t } from '../../i18n';

export class Tutorial {
  private el: HTMLElement; private text: HTMLElement;
  private step = 0; private t = 0; private moved = 0; private leveled = false;
  constructor(private app: App, _host: unknown) {
    this.text = h('span');
    this.el = h('div.tut', icon('icon_ui_star', 2), this.text, h('button.btn.small.tutskip', { onclick: () => this.finish() }, t('tut.skip')));
    app.ui.appendChild(this.el);
    this.show();
  }
  private show(): void {
    const dev = input.device;
    const keys = ['tut.move.' + dev, 'tut.attack', 'tut.gems', 'tut.level', 'tut.pause.' + dev, 'tut.done'];
    if (this.step >= keys.length) { this.finish(); return; }
    this.text.textContent = t(keys[this.step]);
    this.el.classList.remove('pop'); void this.el.offsetWidth; this.el.classList.add('pop');
    this.t = 0;
  }
  private next(): void { this.step++; this.show(); }
  event(type: number): void { if (type === -1) this.leveled = true; }
  update(w: World, dt: number): void {
    if (!this.el.isConnected) return;
    this.t += dt;
    if (Math.abs(w.inX) + Math.abs(w.inY) > 0.2) this.moved += dt;
    switch (this.step) {
      case 0: if (this.moved > 1.6 && this.t > 2) this.next(); break;
      case 1: if (this.t > 4) this.next(); break;
      case 2: if ((w.xp > 0 || w.level > 1) && this.t > 2.5) this.next(); else if (this.t > 12) this.next(); break;
      case 3: if (this.leveled && this.t > 2) this.next(); else if (this.t > 20) this.next(); break;
      case 4: if (this.t > 5) this.next(); break;
      case 5: if (this.t > 5) this.finish(); break;
    }
  }
  finish(): void {
    this.app.save.tutorialDone = true; this.app.persist();
    this.destroy();
  }
  destroy(): void { this.el.remove(); }
}
