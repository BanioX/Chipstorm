# Grafik-Spezifikation (Siliziumnacht)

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
