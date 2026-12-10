/**
 * Einstieg: Spielstand laden, Sprache/Eingabe/Audio einrichten, Atlas laden, Phaser starten, Titel zeigen.
 */
import './ui/style.css';
import './ui/menus.css';
import './ui/run.css';
import { loadSave } from './platform/storage';
import { App } from './app';
import { input } from './input/input';
import { nav } from './ui/nav';
import { setAtlas } from './ui/dom';
import { audio } from './audio/audio';
import { createGame } from './render/game';
import './ui/screens';

const splashBar = document.querySelector<HTMLElement>('#splash .bar i');
const progress = (p: number) => { if (splashBar) splashBar.style.width = Math.round(p * 100) + '%'; };

async function boot(): Promise<void> {
  progress(0.1);
  const save = await loadSave();
  const app = new App(save);
  app.applySettings();
  input.init();
  nav.init();
  progress(0.25);
  const atlasJson = await (await fetch('assets/atlas.json')).json();
  setAtlas(atlasJson, 'assets/atlas.png');
  progress(0.4);
  await createGame(app, atlasJson, (p) => progress(0.4 + p * 0.55));
  progress(1);
  // Audio darf erst nach einer Geste starten
  const unlock = () => { audio.unlock(); window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock); };
  window.addEventListener('pointerdown', unlock); window.addEventListener('keydown', unlock);
  document.body.classList.remove('booting');
  document.getElementById('splash')?.classList.add('gone');
  setTimeout(() => document.getElementById('splash')?.remove(), 700);
  app.show('title');
  Object.assign((window as unknown as { sn: object }).sn ??= {}, { app });
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !/Electron/.test(navigator.userAgent)) {
    navigator.serviceWorker.register('sw.js').catch(() => undefined);
  }
}
boot().catch((e) => { console.error(e); document.body.insertAdjacentHTML('beforeend', `<pre style="color:#f66;position:fixed;inset:auto 0 0 0;z-index:99">${String(e)}</pre>`); });
