import type { Reg } from './pix';
import { artCharacters } from './characters';
import { artEnemies } from './enemies';
import { artBosses } from './bosses';
import { artIcons } from './icons';
import { artProjectiles } from './projectiles';
import { artWorld } from './world';
import { artUi } from './ui';
import { artFont } from './font';
import { artAi } from './ai';

/** Alle Grafik-Module. Jedes registriert seine Sprites mit reg(key, w, h, draw). */
export function allArt(reg: Reg): void {
  artCharacters(reg);
  artEnemies(reg);
  artBosses(reg);
  artIcons(reg);
  artProjectiles(reg);
  artWorld(reg);
  artUi(reg);
  artFont(reg);
  artAi(reg);
}
