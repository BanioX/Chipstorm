/** Phaser starten: WebGL, Pixel-Art, Größe folgt dem Fenster. Lädt den Atlas und baut die Laufzeit-Texturen. */
import Phaser from 'phaser';
import type { App } from '../app';
import { RunScene } from './scene';

/** Pixeldichte, gedeckelt (Leistung auf sehr dichten Displays) */
export const dpr = (): number => Math.min(3, Math.max(1, window.devicePixelRatio || 1));

export function createGame(app: App, atlasJson: object, progress: (p: number) => void): Promise<RunScene> {
  return new Promise((resolve) => {
    const scene = new RunScene(app, atlasJson, progress, () => resolve(scene));
    const game = new Phaser.Game({
      type: Phaser.WEBGL,
      parent: 'game',
      backgroundColor: '#0b0a12',
      pixelArt: true,
      roundPixels: true,
      antialias: false,
      powerPreference: 'high-performance',
      fps: { target: 60, smoothStep: true },
      // In Gerätepixeln rendern (scharfe, gleich große Pixel bei hoher Pixeldichte), Anzeige in CSS-Größe
      scale: { mode: Phaser.Scale.NONE, width: Math.round(window.innerWidth * dpr()), height: Math.round(window.innerHeight * dpr()), zoom: 1 / dpr() },
      input: { keyboard: false, mouse: false, touch: false, gamepad: false },
      audio: { noAudio: true },
      banner: false,
      scene: [scene],
    });
    const fit = () => {
      const d = dpr();
      game.scale.resize(Math.round(window.innerWidth * d), Math.round(window.innerHeight * d));
      game.scale.setZoom(1 / d);
    };
    window.addEventListener('resize', fit);
    window.visualViewport?.addEventListener('resize', fit);
  });
}
