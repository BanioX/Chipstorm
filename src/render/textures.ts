/**
 * Zur Laufzeit erzeugte Texturen, die keine Pixel-Art sind: weiches Leuchten, Vignette, Nebel, Bodenmuster je Stage.
 */
import Phaser from 'phaser';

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
    gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.45)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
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

/** Boden: 512×512 aus zufällig gemischten 64er-Kacheln der Stage (a/b), nahtlos kachelbar */
export function makeFloor(scene: Phaser.Scene, stage: string, seed: number): string {
  const key = 'floor_' + stage;
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const atlas = scene.textures.get('atlas');
  const img = atlas.getSourceImage() as HTMLImageElement;
  const fa = atlas.get('tile_' + stage), fb = atlas.get('tile_' + stage + '_b');
  const [c, g] = canvas(512, 512);
  g.imageSmoothingEnabled = false;
  let s = seed >>> 0 || 1;
  const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const f = rnd() < 0.22 ? fb : fa;
    g.drawImage(img, f.cutX, f.cutY, 64, 64, x * 64, y * 64, 64, 64);
  }
  scene.textures.addCanvas(key, c);
  return key;
}
