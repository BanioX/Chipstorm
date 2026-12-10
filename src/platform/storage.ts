/**
 * Speichern: im Browser localStorage, in den nativen Apps (Capacitor) zusätzlich Preferences,
 * damit das Betriebssystem den Stand nicht beim Aufräumen des WebView-Speichers verliert.
 * Electron nutzt localStorage im eigenen Profilordner.
 */
import { Capacitor } from '@capacitor/core';
import { fresh, migrate, type SaveData } from '../core/save';

export const SAVE_KEY = 'chipstorm-save';
/** Schlüssel aus der Zeit, als das Spiel noch Siliziumnacht hieß: wird beim ersten Laden übernommen */
const OLD_KEY = 'siliziumnacht-save';
const native = (): boolean => { try { return Capacitor.isNativePlatform(); } catch { return false; } };

export async function loadSave(): Promise<SaveData> {
  let raw: string | null = null;
  if (native()) {
    try { const { Preferences } = await import('@capacitor/preferences'); raw = (await Preferences.get({ key: SAVE_KEY })).value; } catch { /* weiter mit localStorage */ }
  }
  if (!raw) { try { raw = localStorage.getItem(SAVE_KEY) ?? localStorage.getItem(OLD_KEY); } catch { raw = null; } }
  if (!raw) return fresh();
  try { return migrate(JSON.parse(raw)); } catch { return fresh(); }
}

let pending: ReturnType<typeof setTimeout> | null = null;
export function writeSave(s: SaveData): void {
  const json = JSON.stringify(s);
  try { localStorage.setItem(SAVE_KEY, json); } catch { /* voll oder gesperrt */ }
  if (native()) {
    if (pending) clearTimeout(pending);
    pending = setTimeout(() => { void import('@capacitor/preferences').then(({ Preferences }) => Preferences.set({ key: SAVE_KEY, value: json })); }, 200);
  }
}

/** Spielstand als Datei herunterladen */
export function exportSave(s: SaveData): Promise<boolean> {
  const json = JSON.stringify(s, null, 1);
  // Zusätzlich in die Zwischenablage: Manche eingebetteten Ansichten blockieren Downloads
  const copied = navigator.clipboard?.writeText(json).then(() => true, () => false) ?? Promise.resolve(false);
  const blob = new Blob([json], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `chipstorm-save-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return copied;
}
/** Datei wählen und als Spielstand lesen (migriert) */
export function importSave(): Promise<SaveData | null> {
  return new Promise((res) => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'application/json,.json';
    inp.onchange = async () => {
      const f = inp.files?.[0];
      if (!f) return res(null);
      try { const data = JSON.parse(await f.text()); if (typeof data !== 'object' || !data) return res(null); res(migrate(data)); } catch { res(null); }
    };
    inp.click();
  });
}
export const platformName = (): string => {
  if (native()) return Capacitor.getPlatform();
  if (typeof navigator !== 'undefined' && /Electron/i.test(navigator.userAgent)) return 'desktop';
  return 'web';
};
