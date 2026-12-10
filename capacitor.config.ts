import type { CapacitorConfig } from '@capacitor/cli';

/** Android/iOS: die Web-Version aus dist/ läuft in einer nativen Hülle. Spielstand zusätzlich in Preferences. */
const config: CapacitorConfig = {
  appId: 'de.siliziumnacht.game',
  appName: 'Siliziumnacht',
  webDir: 'dist',
  backgroundColor: '#0b0a12',
  android: { allowMixedContent: false, captureInput: true, webContentsDebuggingEnabled: false },
  ios: { contentInset: 'never', scrollEnabled: false },
};
export default config;
