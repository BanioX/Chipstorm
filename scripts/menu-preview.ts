/**
 * Vorschau der Menü-Bildschirme ohne Phaser: `npx vite --port 5190`, dann
 * http://localhost:5190/scripts/menu-preview.html#chars öffnen (Bildschirm per Hash, ?fresh = leerer Spielstand,
 * ?lang=en = Englisch). Der Spielstand wird nicht gespeichert (localStorage-Schlüssel bleibt unberührt).
 */
import '../src/ui/style.css';
import '../src/ui/menus.css';
import { App, type ScreenName } from '../src/app';
import { fresh, type SaveData } from '../src/core/save';
import { input } from '../src/input/input';
import { nav } from '../src/ui/nav';
import { setAtlas } from '../src/ui/dom';
import { audio } from '../src/audio/audio';
import '../src/ui/screens';

const q = new URLSearchParams(location.search);

function sampleSave(): SaveData {
  const s = fresh();
  s.settings.lang = q.get('lang') === 'en' ? 'en' : 'de';
  if (q.has('fresh')) return s;
  s.gold = 1450; s.goldTotal = 5200;
  s.chars = ['bit', 'bulwark', 'nanna'];
  s.stages = ['hall', 'cooling']; s.cleared = ['hall']; s.hardCleared = [];
  s.weapons = ['strike', 'rear', 'slash', 'wave', 'mortar'];
  s.relics = ['dice']; s.relicsUnlocked = [];
  s.achievements = ['a_kills_100', 'a_kills_1000', 'a_time_5', 'a_time_10', 'a_time_15', 'a_level_10', 'a_boss_1', 'a_clear_hall', 'a_evolve_1', 'a_runs_3', 'a_relics_1', 'a_weaponmax_1'];
  s.shop = { s_might: 2, s_maxhp: 1, s_greed: 5, s_reroll: 1 };
  s.codex = {
    weapons: ['pulse', 'orbit', 'heat', 'chain', 'cryo', 'disk', 'pulse_evo', 'heat_evo', 'thermo'],
    passives: ['overclock', 'psu', 'fan', 'cache', 'pipeline'],
    enemies: ['spam', 'bug', 'drone', 'cookie', 'crumb', 'printer', 'popup', 'battery', 'cable', 'loader'],
    bosses: ['rack', 'hydra', 'root'], relics: ['dice'], items: ['heal', 'gold', 'chest'],
  };
  Object.assign(s.stats, { kills: 4820, runs: 9, bosses: 4, evolutions: 2, fusions: 1, bestTime: 31 * 60, bestKills: 1640, bestLevel: 36, bestGold: 310, damage: 420000, items: 22, chests: 4, elites: 7, combos: 120 });
  s.settings.lang = q.get('lang') === 'en' ? 'en' : 'de';
  return s;
}

async function boot(): Promise<void> {
  const app = new App(sampleSave());
  app.persist = () => undefined; // Vorschau speichert nicht
  app.run = { start: (o) => { console.log('startRun', JSON.stringify(o)); app.show('stages'); }, active: () => false };
  app.applySettings();
  input.init();
  nav.init();
  // Behelf, bis nav.ts das selbst macht: input.ts ruft bei Enter/Leertaste preventDefault() auf, damit löst der
  // Browser den fokussierten Knopf nicht mehr aus, und nav.ts klickt Knöpfe nur bei Gamepad/Touch.
  if (!q.has('noshim')) input.onNav((e) => {
    const a = document.activeElement as HTMLElement | null;
    if (e === 'confirm' && input.device === 'kb' && a?.tagName === 'BUTTON' && a.closest('#ui')) a.click();
  });
  const json = await (await fetch('/assets/atlas.json')).json();
  setAtlas(json, '/assets/atlas.png');
  const unlock = () => audio.unlock();
  window.addEventListener('pointerdown', unlock, { once: true });
  window.addEventListener('keydown', unlock, { once: true });
  const loop = (now: number) => { input.poll(now); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  const show = () => app.show(((location.hash.slice(1) || 'title') as ScreenName));
  window.addEventListener('hashchange', show);
  show();
  (window as unknown as { sn: unknown }).sn = { app };
}
boot().catch((e) => { console.error(e); });
