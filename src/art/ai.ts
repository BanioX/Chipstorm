import type { Pix, Reg } from './pix';

/**
 * KI-Bilder aus dem Kunst-Brett (`art/board/`), zugeschnitten mit dem Werkzeug `cut.py` des
 * Regelbuchs (gamedev-rulebook, Skill `brett`). Jede Datei in `src/art/ai/` ist dessen `frames.json`:
 * Grösse, Namen und je Pixel ein Palettenindex (Basis 36, '.' = durchsichtig).
 * Herkunft jedes Blatts steht in `docs/RIGHTS.md`.
 */
export interface AiSheet { size: number[]; names: string[]; pixels: Record<string, string[]> }

/** Eingebaute Blätter: Schlüssel-Präfix → Blatt. Figuren heissen `char_<id>`, Effekte `fx_<name>`. */
import charBit from './ai/char_bit.json';
const SHEETS: Record<string, AiSheet> = { char_bit: charBit };

/** Präfixe, die ein KI-Blatt liefert; die Zeichnung aus Code dafür entfällt. */
export const AI_KEYS: ReadonlySet<string> = new Set(Object.keys(SHEETS));

const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz';

function paint(g: Pix, rows: string[], dy = 0): void {
  rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] !== '.') g.px(x, y + dy, DIGITS.indexOf(row[x])); });
}

/** Leuchtende Pixel (Himmelblau, Eiscyan, Türkis) in den oberen 60 % werden Nachtblau */
function blink(rows: string[]): string[] {
  const glow = new Set(['k', 'l', 'w']), top = Math.round(rows.length * 0.6);
  return rows.map((row, y) => (y < top ? [...row].map((c) => (glow.has(c) ? '2' : c)).join('') : row));
}

export function artAi(reg: Reg): void {
  for (const [key, sheet] of Object.entries(SHEETS)) {
    const [w, h] = sheet.size;
    for (const name of sheet.names) reg(`${key}_${name}`, w, h, (g) => paint(g, sheet.pixels[name]));
    // Figuren blinzeln: dasselbe Bild, die leuchtenden Augen oben im Bild auf dunklen Bildschirm
    if (key.startsWith('char_')) {
      for (const name of sheet.names) reg(`${key}_${name}_blink`, w, h, (g) => paint(g, blink(sheet.pixels[name])));
    }
    // Figuren: die alten Schlüssel _0.._3 (Oberfläche, Titel, Wiki) zeigen die Ansicht schräg von vorn, wippend
    const face = sheet.pixels.se ?? sheet.pixels.e;
    if (key.startsWith('char_') && face) {
      for (let f = 0; f < 4; f++) reg(`${key}_${f}`, w, h, (g) => paint(g, face, f % 2 ? -1 : 0));
    }
  }
}
