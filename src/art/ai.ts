import type { Pix, Reg } from './pix';

/**
 * KI-Bilder aus dem Kunst-Brett (`art/board/`), zugeschnitten mit dem Werkzeug `cut.py` des
 * Regelbuchs (gamedev-rulebook, Skill `brett`). Jede Datei in `src/art/ai/` ist dessen `frames.json`:
 * Grösse, Namen und je Pixel ein Palettenindex (Basis 36, '.' = durchsichtig).
 * Herkunft jedes Blatts steht in `docs/RIGHTS.md`.
 */
export interface AiSheet { size: number[]; names: string[]; pixels: Record<string, string[]> }

/** Eingebaute Blätter: Schlüssel-Präfix → Blatt. Figuren heissen `char_<id>`, Effekte `fx_<name>`. */
const SHEETS: Record<string, AiSheet> = {};

/** Präfixe, die ein KI-Blatt liefert; die Zeichnung aus Code dafür entfällt. */
export const AI_KEYS: ReadonlySet<string> = new Set(Object.keys(SHEETS));

const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz';

function paint(g: Pix, rows: string[], dy = 0): void {
  rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] !== '.') g.px(x, y + dy, DIGITS.indexOf(row[x])); });
}

export function artAi(reg: Reg): void {
  for (const [key, sheet] of Object.entries(SHEETS)) {
    const [w, h] = sheet.size;
    for (const name of sheet.names) reg(`${key}_${name}`, w, h, (g) => paint(g, sheet.pixels[name]));
    // Figuren: die alten Schlüssel _0.._3 (Oberfläche, Titel) zeigen die Seitenansicht, wippend
    if (key.startsWith('char_') && sheet.pixels.e) {
      for (let f = 0; f < 4; f++) reg(`${key}_${f}`, w, h, (g) => paint(g, sheet.pixels.e, f % 2 ? -1 : 0));
    }
  }
}
