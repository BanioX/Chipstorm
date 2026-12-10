/**
 * Kleine DOM-Helfer für die Menüs: Elemente bauen, Pixel-Icons aus dem Atlas als CSS-Sprite, Zahlen formatieren.
 */
import { t } from '../i18n';

type Attrs = Record<string, string | number | boolean | ((e: Event) => void) | undefined>;
type Child = Node | string | number | null | undefined | false;

/** h('div.panel#id', {onclick}, kinder…) */
export function h<K extends keyof HTMLElementTagNameMap = 'div'>(sel: string, attrs?: Attrs | Child, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const m = /^([a-z0-9]+)?((?:[.#][\w-]+)*)$/i.exec(sel);
  const tag = (m?.[1] || 'div') as K;
  const el = document.createElement(tag);
  for (const part of (m?.[2] ?? '').match(/[.#][\w-]+/g) ?? []) {
    if (part[0] === '.') el.classList.add(part.slice(1)); else el.id = part.slice(1);
  }
  if (attrs && (typeof attrs !== 'object' || attrs instanceof Node)) { kids.unshift(attrs as Child); attrs = undefined; }
  if (attrs) for (const [k, v] of Object.entries(attrs as Attrs)) {
    if (v === undefined || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'class') el.className += ' ' + v;
    else if (k === 'style') el.setAttribute('style', String(v));
    else if (k === 'html') el.innerHTML = String(v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of kids) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
}

// ---------- Atlas-Icons ----------
interface Frame { x: number; y: number; w: number; h: number; }
let frames: Record<string, Frame> = {};
let atlasW = 2048, atlasH = 512, atlasUrl = 'assets/atlas.png';
export function setAtlas(json: { frames: Record<string, { frame: Frame }>; meta?: { size?: { w: number; h: number } } }, url: string): void {
  frames = {};
  for (const [k, v] of Object.entries(json.frames)) frames[k] = v.frame;
  if (json.meta?.size) { atlasW = json.meta.size.w; atlasH = json.meta.size.h; }
  atlasUrl = url;
}
export const hasFrame = (name: string): boolean => name in frames;
export const frameOf = (name: string): Frame | undefined => frames[name];

/** Pixel-Sprite aus dem Atlas als <span>, scharf skaliert. opts.sil = Silhouette (unentdeckt) */
export function icon(name: string, scale = 2, opts: { sil?: boolean; cls?: string } = {}): HTMLSpanElement {
  const f = frames[name];
  const el = document.createElement('span');
  el.className = 'spr' + (opts.sil ? ' sil' : '') + (opts.cls ? ' ' + opts.cls : '');
  if (!f) { el.style.width = el.style.height = 16 * scale + 'px'; return el; }
  el.style.width = f.w * scale + 'px';
  el.style.height = f.h * scale + 'px';
  el.style.backgroundImage = `url(${atlasUrl})`;
  el.style.backgroundSize = `${atlasW * scale}px ${atlasH * scale}px`;
  el.style.backgroundPosition = `${-f.x * scale}px ${-f.y * scale}px`;
  return el;
}
/** Icon, das auf eine feste Box (px) eingepasst wird, ganzzahlig skaliert */
export function iconFit(name: string, box: number, opts: { sil?: boolean; cls?: string } = {}): HTMLSpanElement {
  const f = frames[name];
  const s = f ? Math.max(1, Math.floor(box / Math.max(f.w, f.h))) : 2;
  return icon(name, s, opts);
}

// ---------- Formatierung ----------
export function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
export function fmtNum(n: number): string {
  n = Math.round(n);
  if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M';
  if (n >= 1e4) return (n / 1e3).toFixed(n >= 1e5 ? 0 : 1) + 'k';
  return n.toLocaleString(document.documentElement.lang === 'en' ? 'en' : 'de');
}
export const pct = (v: number): string => `${v >= 0 ? '+' : ''}${Math.round(v * 100)}%`;

// ---------- Hinweise ----------
let toastBox: HTMLElement | null = null;
/** Kurzer Hinweis oben (z. B. Erfolg freigeschaltet) */
export function toast(text: string, iconName?: string, ms = 2600): void {
  if (!toastBox) { toastBox = h('div.toasts'); document.getElementById('ui')!.appendChild(toastBox); }
  const el = h('div.toast', iconName ? iconFit(iconName, 32) : null, h('span', text));
  toastBox.appendChild(el);
  setTimeout(() => el.classList.add('out'), ms);
  setTimeout(() => el.remove(), ms + 400);
}
export const tt = t;
