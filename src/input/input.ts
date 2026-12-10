/**
 * Eingabe: Tastatur (frei belegbar), Gamepad (Gamepad-API) und dynamischer Touch-Joystick.
 * Das zuletzt benutzte Gerät wird erkannt (body-Klasse input-kb / input-pad / input-touch) für passende Hinweise.
 * Menüs bekommen diskrete Ereignisse (nav), das Spiel liest den Bewegungsvektor (move).
 */
import { DEFAULT_KEYS, type Action } from '../core/save';

export type Device = 'kb' | 'pad' | 'touch';
export type NavEvent = 'up' | 'down' | 'left' | 'right' | 'confirm' | 'back' | 'pause' | 'debug' | 'alt1' | 'alt2' | 'alt3';

class Input {
  device: Device = 'kb';
  keys: Record<Action, string[]> = structuredClone(DEFAULT_KEYS);
  private down = new Set<string>();
  readonly move = { x: 0, y: 0 };
  private listeners: ((e: NavEvent) => void)[] = [];
  private capture: ((code: string) => void) | null = null;
  // Touch-Joystick
  private touchId: number | null = null;
  private tx0 = 0; private ty0 = 0; private tx = 0; private ty = 0;
  touchEnabled = false;
  private stick!: HTMLDivElement; private knob!: HTMLDivElement;
  // Gamepad
  private padPrev: boolean[] = [];
  private padAxisNav = { x: 0, y: 0, t: 0 };

  init(): void {
    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    window.addEventListener('blur', () => this.down.clear());
    window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') this.setDevice('touch'); else if (e.pointerType === 'mouse') this.setDevice('kb'); }, true);
    this.stick = document.createElement('div'); this.stick.className = 'stick';
    this.knob = document.createElement('div'); this.knob.className = 'knob'; this.stick.appendChild(this.knob);
    document.body.appendChild(this.stick);
    const zone = document.getElementById('game')!;
    zone.addEventListener('touchstart', (e) => this.touchStart(e), { passive: false });
    zone.addEventListener('touchmove', (e) => this.touchMove(e), { passive: false });
    zone.addEventListener('touchend', (e) => this.touchEnd(e));
    zone.addEventListener('touchcancel', (e) => this.touchEnd(e));
    this.setDevice(matchMedia('(pointer: coarse)').matches ? 'touch' : 'kb');
  }
  setDevice(d: Device): void {
    if (this.device === d) return;
    this.device = d;
    document.body.classList.remove('input-kb', 'input-pad', 'input-touch');
    document.body.classList.add('input-' + d);
  }
  onNav(fn: (e: NavEvent) => void): () => void { this.listeners.push(fn); return () => { this.listeners = this.listeners.filter((x) => x !== fn); }; }
  /** Zählt Tastendrücke: ein Druck darf nicht zwei Dinge tun (Pause öffnen und gleich wieder schließen) */
  seq = 0;
  private emit(e: NavEvent): void { for (const l of [...this.listeners]) l(e); }
  /** Nächste Taste für die Belegung abfangen */
  captureKey(fn: (code: string) => void): void { this.capture = fn; }
  cancelCapture(): void { this.capture = null; }

  private onKey(e: KeyboardEvent, isDown: boolean): void {
    if (isDown && this.capture) { e.preventDefault(); const c = this.capture; this.capture = null; c(e.code); return; }
    this.setDevice('kb');
    const code = e.code;
    if (isDown) this.down.add(code); else this.down.delete(code);
    if (!isDown || e.repeat && !this.isNavKey(code)) return;
    this.seq++;
    const k = this.keys;
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' && (e.target as HTMLInputElement).type === 'range' && (code === 'ArrowLeft' || code === 'ArrowRight')) return;
    if (k.up.includes(code)) this.emit('up');
    else if (k.down.includes(code)) this.emit('down');
    else if (k.left.includes(code)) this.emit('left');
    else if (k.right.includes(code)) this.emit('right');
    if (k.confirm.includes(code)) { e.preventDefault(); this.emit('confirm'); }
    if (k.pause.includes(code)) { this.emit('pause'); if (code === 'Escape') this.emit('back'); }
    if (code === 'Backspace') this.emit('back');
    if (k.debug.includes(code)) { e.preventDefault(); this.emit('debug'); }
    if (code === 'KeyR') this.emit('alt1');
    if (code === 'KeyQ') this.emit('alt2');
    if (code === 'KeyB') this.emit('alt3');
    if (code.startsWith('Arrow') || code === 'Space') e.preventDefault();
  }
  private isNavKey(code: string): boolean { return code.startsWith('Arrow'); }
  private held(a: Action): boolean { for (const c of this.keys[a]) if (this.down.has(c)) return true; return false; }

  private touchStart(e: TouchEvent): void {
    if (!this.touchEnabled) return;
    e.preventDefault();
    this.setDevice('touch');
    if (this.touchId !== null) return;
    const t = e.changedTouches[0];
    this.touchId = t.identifier; this.tx0 = this.tx = t.clientX; this.ty0 = this.ty = t.clientY;
    this.stick.style.display = 'block';
    this.stick.style.left = this.tx0 + 'px'; this.stick.style.top = this.ty0 + 'px';
    this.knob.style.transform = 'translate(-50%,-50%)';
  }
  private touchMove(e: TouchEvent): void {
    if (this.touchId === null) return;
    e.preventDefault();
    for (const t of Array.from(e.changedTouches)) if (t.identifier === this.touchId) { this.tx = t.clientX; this.ty = t.clientY; }
    const max = 46;
    let dx = this.tx - this.tx0, dy = this.ty - this.ty0;
    const l = Math.hypot(dx, dy);
    // Joystick wandert mit, wenn der Daumen weit wegzieht
    if (l > max * 1.6) { this.tx0 += (dx / l) * (l - max * 1.6); this.ty0 += (dy / l) * (l - max * 1.6); this.stick.style.left = this.tx0 + 'px'; this.stick.style.top = this.ty0 + 'px'; dx = this.tx - this.tx0; dy = this.ty - this.ty0; }
    const k = Math.min(1, Math.hypot(dx, dy) / max);
    const a = Math.atan2(dy, dx);
    this.knob.style.transform = `translate(calc(-50% + ${Math.cos(a) * k * max}px), calc(-50% + ${Math.sin(a) * k * max}px))`;
  }
  private touchEnd(e: TouchEvent): void {
    for (const t of Array.from(e.changedTouches)) if (t.identifier === this.touchId) { this.touchId = null; this.stick.style.display = 'none'; }
  }
  hideStick(): void { this.touchId = null; if (this.stick) this.stick.style.display = 'none'; }

  /** Jeden Frame aufrufen: Gamepad lesen, Bewegungsvektor berechnen */
  poll(now: number): void {
    let x = 0, y = 0;
    if (this.held('left')) x -= 1; if (this.held('right')) x += 1; if (this.held('up')) y -= 1; if (this.held('down')) y += 1;
    if (this.touchId !== null) {
      const dx = this.tx - this.tx0, dy = this.ty - this.ty0, l = Math.hypot(dx, dy);
      if (l > 6) { const k = Math.min(1, l / 46); x = (dx / l) * k; y = (dy / l) * k; }
    }
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) {
      if (!p || !p.connected) continue;
      const ax = p.axes[0] ?? 0, ay = p.axes[1] ?? 0;
      const dz = 0.22;
      const b = (i: number) => !!p.buttons[i]?.pressed;
      let px = Math.abs(ax) > dz ? ax : 0, py = Math.abs(ay) > dz ? ay : 0;
      if (b(14)) px = -1; if (b(15)) px = 1; if (b(12)) py = -1; if (b(13)) py = 1;
      if (px || py) { x = px; y = py; this.setDevice('pad'); }
      // Tasten: 0=A 1=B 2=X 3=Y 9=Start 8=Select
      const map: [number, NavEvent][] = [[0, 'confirm'], [1, 'back'], [9, 'pause'], [2, 'alt1'], [3, 'alt2'], [8, 'debug'], [4, 'alt3'], [12, 'up'], [13, 'down'], [14, 'left'], [15, 'right']];
      for (const [i, ev] of map) {
        const pressed = b(i);
        if (pressed && !this.padPrev[i]) { this.setDevice('pad'); this.seq++; this.emit(ev); }
        this.padPrev[i] = pressed;
      }
      // Stick als Menü-Navigation mit Wiederholung
      const nx = Math.abs(ax) > 0.6 ? Math.sign(ax) : 0, ny = Math.abs(ay) > 0.6 ? Math.sign(ay) : 0;
      if ((nx !== this.padAxisNav.x || ny !== this.padAxisNav.y) || (now - this.padAxisNav.t > 260 && (nx || ny))) {
        if (nx !== this.padAxisNav.x || ny !== this.padAxisNav.y || now - this.padAxisNav.t > 260) {
          if (ny < 0) this.emit('up'); else if (ny > 0) this.emit('down'); else if (nx < 0) this.emit('left'); else if (nx > 0) this.emit('right');
          this.padAxisNav.t = now;
        }
        this.padAxisNav.x = nx; this.padAxisNav.y = ny;
      }
      break;
    }
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    this.move.x = x; this.move.y = y;
  }
}
export const input = new Input();
