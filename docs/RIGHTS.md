# Herkunft und Rechte der Bilder

Grafik, Musik und Geräusche entstehen aus Code (`src/art`, `src/audio`), alle Rechte beim Besitzer.
Seit 20.12.2026 dürfen Figuren, Bosse und Effekte auch aus Bild-KIs kommen (Regelbuch D-009).
Jedes KI-Bild bekommt hier eine Zeile, bevor es ins Spiel kommt.

## Ablauf

1. Prompts und Vorlagen stehen in `art/board/PROMPTS.md`, das Brett selbst ist eine Design-Seite in Claude
   (Artifact `3d284176-3d7a-4f74-bc7c-b91852db3f5e`, privat beim Besitzer).
2. Die Bild-KI zeichnet, der Besitzer wählt. Das gewählte Original liegt unverändert in `art/board/`.
3. Zuschneiden mit `cut.py` (Regelbuch, Skill `brett`) nach `src/art/ai/<schlüssel>.json`, eintragen in `src/art/ai.ts`.

## KI-Bilder

| Datei | Schlüssel im Spiel | Werkzeug | Datum | Prompt | Vorlagen (Lizenz) |
|---|---|---|---|---|---|
| `art/board/bit-versuch-a-nano-banana-3.jpg` | `char_bit_*` (`src/art/ai/char_bit.json`) | Gemini-App, Modell Nano Banana 3 | 20.12.2026 | Figur A in `art/board/PROMPTS.md` | `art/board/bit-vorlage.png` (eigene Grafik) |

## Vorlagen

| Datei | Inhalt | Herkunft |
|---|---|---|
| `art/board/bit-vorlage.png`, `art/board/bit-heute.png` | Bit, wie sie heute im Spiel ist | eigene Grafik aus Code (`src/art/characters.ts`) |
| `art/board/explosion-heute.png` | Explosion, wie sie heute im Spiel ist | eigene Grafik aus Code (`src/art/projectiles.ts`) |
