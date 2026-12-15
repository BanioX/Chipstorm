/**
 * Zur Laufzeit erzeugte Texturen, die keine Pixel-Art sind: weiches Leuchten, Vignette, Nebel, Bodenmuster je Stage.
 */
import Phaser from 'phaser';
import { floorArt, ledOn, FLOOR } from '../art/floors';

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return [c, c.getContext('2d')!];
}

export function makeTextures(scene: Phaser.Scene): void {
  const tx = scene.textures;
  // Leuchten: weißer, weicher Kreis (wird eingefärbt und additiv gezeichnet)
  {
    const [c, g] = canvas(64, 64);
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,0.75)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.32)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.08)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    tx.addCanvas('glow', c);
  }
  // Vignette: Ränder dunkel
  {
    const [c, g] = canvas(256, 256);
    const gr = g.createRadialGradient(128, 128, 60, 128, 128, 182);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.7, 'rgba(0,0,0,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0.85)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    tx.addCanvas('vignette', c);
  }
  // Rote Vignette bei wenig Leben (weiß, wird eingefärbt)
  {
    const [c, g] = canvas(256, 256);
    const gr = g.createRadialGradient(128, 128, 70, 128, 128, 182);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.65, 'rgba(255,255,255,0.15)'); gr.addColorStop(1, 'rgba(255,255,255,0.9)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    tx.addCanvas('vignette_w', c);
  }
  // Nebel: dichter Rand, Sichtloch in der Mitte
  {
    const [c, g] = canvas(256, 256);
    const gr = g.createRadialGradient(128, 128, 34, 128, 128, 128);
    gr.addColorStop(0, 'rgba(190,230,255,0)'); gr.addColorStop(0.45, 'rgba(170,215,240,0.35)'); gr.addColorStop(0.8, 'rgba(150,200,230,0.78)'); gr.addColorStop(1, 'rgba(140,190,225,0.92)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    tx.addCanvas('fog', c);
  }
  // Nebelschwaden: weiche Flecken
  {
    const [c, g] = canvas(256, 256);
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 22; i++) {
      const x = rnd() * 256, y = rnd() * 256, r = 20 + rnd() * 46;
      for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) {
        const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        gr.addColorStop(0, 'rgba(220,240,255,0.22)'); gr.addColorStop(1, 'rgba(220,240,255,0)');
        g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      }
    }
    tx.addCanvas('mist', c);
  }
}

/** Boden des Sektors: 4 Bilder (LEDs blinken), nahtlos kachelbar. Gibt die Schlüssel zurück. */
export function makeFloor(scene: Phaser.Scene, stage: string, level = 0): string[] {
  const a = floorArt(stage, level);
  const rgb = a.colors.map((h) => (h ? [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)] : [0, 0, 0]));
  const keys: string[] = [];
  for (let f = 0; f < 4; f++) {
    const key = `floor_${stage}_${level}_${f}`;
    keys.push(key);
    if (scene.textures.exists(key)) continue;
    const pix = a.pix.clone();
    for (const l of a.leds) pix.px(l.x, l.y, ledOn(l, f) ? l.on : l.off);
    const [c, g] = canvas(FLOOR, FLOOR);
    const img = g.createImageData(FLOOR, FLOOR);
    for (let i = 0; i < pix.data.length; i++) {
      const v = rgb[pix.data[i]] ?? rgb[1], o = i * 4;
      img.data[o] = v[0]; img.data[o + 1] = v[1]; img.data[o + 2] = v[2]; img.data[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    scene.textures.addCanvas(key, c);
  }
  return keys;
}
