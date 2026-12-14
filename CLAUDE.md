# Chipstorm: Regeln für die Arbeit an diesem Repo

Survivors-Spiel (Bullet Heaven) über einen Supercomputer: Phaser 3, TypeScript strict, Vite, PWA, Electron, Capacitor. Überblick, Aufbau und Veröffentlichung stehen in `README.md`, alle Werte in `docs/DESIGN.md`.

## Immer

- Vor jedem Commit: `npm run typecheck && npm test && npm run build`. Nur committen, wenn alles fehlerfrei durchläuft.
- Nach Änderungen an Spieldaten (`src/data/*`, Texte in `src/i18n/*`): `npm run wiki` und `npm run docs`, `wiki/` und `docs/DESIGN.md` mitcommitten. Die CI prüft das Wiki.
- Nach Änderungen an Balance-Werten: `npm run sim -- --runs 8 --out docs/BALANCE.md` und die Ziele prüfen (erster Lauf 8–12 Minuten, guter Build überlebt 30 Minuten, keine Waffe dominiert).
- Neue Texte nur über `t('…')`, immer in `src/i18n/de.ts` und `src/i18n/en.ts`.
- Spielstand nie brechen: neue Felder mit Standardwert in `fresh()`, Umzüge in `migrate()` (`src/core/save.ts`), Version hochzählen, Test in `tests/unit/save.test.ts`.
- Logik (`src/core`) kennt weder Phaser noch DOM. Inhalte stehen als Daten in `src/data`.
- Grafik, Musik und Geräusche entstehen aus Code (`src/art`, `src/audio`). Keine fremden Assets, Namen oder Figuren.
- Farben im Spiel gedämpft halten (Palette in `src/art/palette.ts`, wenig additives Leuchten). App-Zeichen und Logo behalten ihre leuchtenden Markenfarben (`rgbaBrand`). Böden der Sektoren: `src/art/floors.ts` (eigene Farbtafel je Sektor, LEDs, Datenpulse, Lüfter), ansehen mit `npx tsx scripts/preview-floors.ts boden.png 2`.
- Spielanleitung: `docs/Anleitung.md` (Deutsch) und `docs/Manual.md` (Englisch) von Hand, immer beide gleich halten. Nach sichtbaren Änderungen an Titel, Figurenwahl, Level-up oder Pause: `npm run build && node scripts/manual-shots.mjs`.
- Antworten an den Nutzer auf Deutsch, mit „du“.

## Testen

- `npm run dev` (Port 5174) oder `npm run build && npm run preview` (Port 4174).
- Bilder aus dem laufenden Spiel je Sektor: `node scripts/look.mjs <ordner> [hall,cooling,…] [figur]`.
- Browser-Tests: `npm run build && npm run test:e2e`. Stresstest mit `?stress`, Bot mit `?bot`, Debug-Anzeige F3.
- Im Browser: `window.sn.app`, `window.sn.scene`, `window.sn.fast(sekunden)`.

## Veröffentlichen

- Web: `npm run deploy` (Cloudflare Worker `chipstorm`, https://chipstorm.hyseni-alban.workers.dev; `scripts/cf-embed.mjs` packt `dist/` in den Worker). Vorher die Cache-Version in `public/sw.js` hochzählen.
- Desktop: `npm run dist:linux`, `npm run dist:win` (Ausgabe in `release/`, nicht im Repo).
- Trailer: `npm run trailer` (Aufnahme aus dem echten Spiel, Szenen in `scripts/trailer/make.mjs`), dann `trailer/chipstorm-trailer-*.mp4` nach `media/` kopieren. Jede Datei unter 50 MB halten (GitHub), sonst mit höherer CRF neu kodieren.
