# Grafik-Spezifikation (Chipstorm)

Alle Grafiken entstehen als Code in `src/art/*.ts` mit dem Pixel-Zeichner `Pix` (`src/art/pix.ts`) und der festen
Palette (`src/art/palette.ts`, Namen in `C`). `npm run art` baut daraus den Atlas `public/assets/atlas.png/json`.
Ansehen: `npx tsx scripts/preview-art.ts <präfix> <datei.png> [skalierung]`.

## Stil
- Welt: Das Innere eines erwachten Supercomputers. Gegner sind „verglitchte“ Maschinen, Programme und Alltagsgeräte,
  die von der KI OMNIKERN übernommen wurden. Düster-bunt: dunkle Metalle (steel*, night, dusk, slate) mit
  kristallinen Neon-Akzenten (neon, ice, violet, pink, lime).
- Dunkle Kontur: am Ende jedes Sprites `g.outline()` (Farbe 1). Licht von oben links: `g.shade()` vor `outline()`.
- Jede Figur/jeder Gegner hat mindestens einen leuchtenden „Kristall“- oder LED-Akzent (neon, ice, pink, lime, yellow).
- Figuren und Gegner schauen nach **rechts**; die Engine spiegelt. Füße/Boden unten im Bild (1 px Rand lassen).
- Laufanimation: 4 Frames `_0.._3` (z. B. Beine abwechselnd, Körper wippt 1 px bei Frame 1 und 3).
- Kein Text in Sprites außer dem Logo.
- Keine Anlehnung an bekannte Spiele/Filme.

## Schlüssel (key, Größe)
### Figuren `char_<id>_<0..3>` 24×24
bit, bulwark, prisma, nanna, volta, jackpot, kelvin, nox

### Gegner `enemy_<id>_<0..3>`
spam 16, bug 16, cable 32, drone 16, popup 20, cookie 24, crumb 12, battery 20, printer 24, patch 20, proxy 24,
captcha 24, spider 20, ghost 20, dog 24, loader 32, toaster 20, vacuum 20, fridge 24, banner 24, trojan 24,
deepfake 24, miner 20 (quadratisch)

### Bosse `boss_<id>_<0..3>` (Leerlauf-Schleife)
rack 64×64, hydra 80×64, root 80×80, compressor 64×64, leviathan 96×64, zero 80×80, transformer 80×80,
arc 64×64, moloch 96×96, hallu 80×80, gradient 96×64, omni 96×96

### Icons 16×16
`icon_w_<waffe>`, `icon_e_<waffe>` (Evolution), `icon_f_<fusion>`, `icon_p_<passiv>`, `icon_r_<relikt>`,
`icon_i_<item>`, `icon_el_<element>`, `icon_ui_<name>`

### Geschosse `proj_*`, Zonen, Effekte, Welt: siehe Liste in den Modulen.

## KI-Bilder vom Kunst-Brett
- Figuren, Bosse und Effekte dürfen aus einer Bild-KI kommen (Herkunft in `docs/RIGHTS.md`). Prompts und Vorlagen: `art/board/`.
- Zuschneiden mit `cut.py` aus dem Regelbuch (Skill `brett`): grüner oder schwarzer Grund weg, auf Grösse, auf die Palette, dunkle Kontur.
  Figur (im eigenen Pixelraster des Bilds, scharf): `python3 -I cut.py blatt.png out --size 32x32 --native --count 5 --names s,se,e,ne,n --mirror se:sw,e:w,ne:nw --palette src/art/palette.ts --colors 33 --use 1,2,3,6,7,18-21,29-32 --outline 1`
  Explosion: `python3 -I cut.py blatt.png out --size 48x48 --count 6 --names 0,1,2,3,4,5 --anchor center --palette src/art/palette.ts --colors 33`
- `out/frames.json` nach `src/art/ai/<schlüssel>.json` und in `SHEETS` (`src/art/ai.ts`) eintragen. Die Zeichnung aus Code für diesen Schlüssel entfällt dann von selbst.
- Figuren mit Blatt haben 8 Richtungen (`char_<id>_e`, `_se`, `_s`, `_sw`, `_w`, `_nw`, `_n`, `_ne`) und `_blink` je Richtung (Augen dunkel, aus `ai.ts`). Im Spiel atmen sie im Stand, hüpfen und schwanken beim Laufen und blinzeln alle 3,7 s (`alive()` in `src/render/view.ts`). Höher als 32 px werden sie um ganze Teiler verkleinert (1/2, 1/3). Die Oberfläche zeigt `char_<id>_0..3` (schräg von vorn) so gross wie die anderen Figuren.
- Bit kommt vom Kunst-Brett (Nano Banana 3, 35×58 im eigenen Raster, im Spiel halb so gross).
- Explosionen mit Blatt haben bis 8 Bilder (`fx_explo_<n>`); die Grösse im Spiel folgt der Breite des Bilds.
