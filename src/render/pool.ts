import Phaser from 'phaser';

/** Pool von Images in einer Ebene: begin() → get() je sichtbarem Objekt → end() versteckt den Rest. Keine Allokation im Takt. */
export class ImagePool {
  readonly items: Phaser.GameObjects.Image[] = [];
  n = 0;
  constructor(private scene: Phaser.Scene, readonly layer: Phaser.GameObjects.Layer, private texture = 'atlas', private blend?: Phaser.BlendModes) {}
  begin(): void { this.n = 0; }
  get(): Phaser.GameObjects.Image {
    let img = this.items[this.n];
    if (!img) {
      img = this.scene.make.image({ key: this.texture, add: false }, false);
      if (this.blend !== undefined) img.setBlendMode(this.blend);
      this.layer.add(img);
      this.items.push(img);
    }
    this.n++;
    if (!img.visible) img.setVisible(true);
    return img;
  }
  end(): void { for (let i = this.n; i < this.items.length; i++) { const img = this.items[i]; if (img.visible) img.setVisible(false); } }
  clear(): void { this.n = 0; this.end(); }
}
