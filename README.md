# Chipstorm

Ein Survivors-Spiel (Bullet Heaven) über einen Supercomputer, dessen KI **OMNIKERN** erwacht ist. Du steuerst ein kleines Schutzprogramm, und deine Waffen feuern von selbst. Ziel: eine Rechennacht von 30 Minuten überstehen, bis der Neustart kommt. Unterwegs sammelst du Chips, steigst auf, baust deine Ausrüstung aus, entwickelst Waffen weiter, verschmilzt sie und besiegst drei Bosse.

Alles darin ist selbst gemacht: Pixelgrafik aus Code, Musik und Geräusche per Synthese im Browser, alle Inhalte als Datentabellen. Nichts davon ist aus anderen Spielen übernommen.

- **Plattformen:** Browser/PWA (offline spielbar), Desktop mit Electron (Windows, Linux, macOS; für Steam vorbereitet), Android und iOS mit Capacitor.
- **Steuerung:** Tastatur, Gamepad und Touch (dynamischer Joystick). Das Spiel erkennt das Gerät selbst, und jedes Menü funktioniert mit allen drei.
- **Sprachen:** Deutsch (Standard) und Englisch, nach Gerätesprache gewählt, umschaltbar direkt auf dem Titel (DE / EN) und in den Einstellungen.

## Trailer und Anleitung

[![Trailer ansehen](media/trailer-poster.jpg)](media/chipstorm-trailer-de.mp4)

- 🎬 **Trailer** (2:46, in Kapiteln: Programme, Sektoren, alle 20 Specials, alle 12 Bosse, Finale): [Deutsch](media/chipstorm-trailer-de.mp4) · [English](media/chipstorm-trailer-en.mp4)
- 📖 **Spielanleitung:** [Deutsch](docs/Anleitung.md) · [English](docs/Manual.md)
- 📚 **Wiki:** [Deutsch](wiki/README.md) · [English](wiki/en/README.md)

Der Trailer entsteht aus dem echten Spiel mit `npm run trailer` (siehe unten).

## Spielen

- **Im Browser (PWA):** https://chipstorm.hyseni-alban.workers.dev, offline spielbar und über „Zum Startbildschirm hinzufügen“ wie eine App installierbar.
- **Als Claude-Artifact:** https://claude.ai/artifact/4cLisBbUvoRh2VdkWie34h (zunächst nur für den Besitzer sichtbar). Dort gibt es keinen Offline-Modus und keinen Datei-Download. Der Spielstand-Export kopiert deshalb zusätzlich in die Zwischenablage.
- **Desktop:** `release/` nach `npm run dist:linux` bzw. `npm run dist:win`.

## Inhalt

| | Anzahl |
|---|---|
| Spielbare Figuren | 12, mit eigener Startwaffe, Werten und wachsendem Bonus |
| Waffen | 18, bis Stufe 8, jede mit Element und Evolution (18 Evolutionen), darunter Datenstrang (Spirale aus Kugeln) und DNA-Helix |
| Fusionen | 5 (zwei Waffen auf Stufe 8 verschmelzen), darunter die Möbiusschleife aus Datenstrang und DNA-Helix |
| Fertigung | Chips füllen die Fertigung: Superchip, aus drei Superchips eine Grafikkarte. Eingebaut in Racks und PCs am Boden werden sie zu Rechenknoten, die mitschießen |
| Lift | nach jedem Boss: Planungspause (Build, Evolutionen, Fusionen), eine Wartung wählen und eine Etage tiefer, mit Kabelschächten und Gitterbrücken |
| Passive | 12, je 5 Stufen; Platz für 6 Waffen und 6 Passive |
| Elemente | 7 (Hitze, Kryo, Strom, Virus, Photon, Null, Luftstrom) mit 7 Kombinationen |
| Gegner | 23 Arten mit eigenem Verhalten, dazu Eliten |
| Bosse | 12, je 3 pro Sektor (Minute 10, 20 und 30), mit Phasen und angezeigten Angriffen |
| Sektoren | 4, jeder mit eigenem lebendigem Boden (Racks mit LEDs, Kühlrippen mit Lüftern, Platine mit Chip, FinFET-Chipfläche), eigener Besonderheit und Hart-Modus |
| Relikte | 8 versteckte Relikte mit dauerhafter Wirkung |
| Gegenstände | 7 am Boden (Heilung, Magnet, Formatierung, Zeitstopp …) |
| Shop | 20 dauerhafte Verbesserungen für Gold (106 Stufen), darunter bis zu 2 Not-Akkus (Wiederbelebung) |
| Erfolge | 63, viele schalten Figuren, Waffen, Passive oder Sektoren frei |

**Wiki für Spieler:** [wiki/](wiki/README.md) (Deutsch) und [wiki/en/](wiki/en/README.md) (Englisch), mit Bildern aus dem Spiel. Es entsteht mit `npm run wiki` aus den Spieldaten.

Alle Werte für die Entwicklung stehen in **[docs/DESIGN.md](docs/DESIGN.md)**. Die Datei wird aus den Datentabellen erzeugt (`npm run docs`), deshalb stimmt sie immer mit dem Spiel überein.

## Schnellstart

```bash
git clone https://github.com/BanioX/siliziumnacht && cd siliziumnacht
npm install
npm run dev          # Entwicklungsserver auf http://localhost:5174
npm run build        # erzeugt dist/ (Web/PWA)
npm run preview      # dist/ ansehen auf http://localhost:4174
```

Voraussetzung: Node.js 20 oder neuer.

Zum Testen gibt es zwei Adress-Zusätze:

- `?stress` hält 600 Gegner, 1000 Geschosse und 300 Chips auf dem Feld, der Spieler ist dabei unverwundbar.
- `?bot` lässt einen Bot spielen.

F3 (Gamepad: Select) blendet die FPS-Anzeige mit Bildrate, Rechenzeit und Objektzahlen ein. Auf dem Handy gibt es dafür einen Schalter in der Pause. Die Wahl bleibt gespeichert.

## Aufbau

```
chipstorm/
├─ src/
│  ├─ core/        Spiellogik ohne Darstellung: Welt (Struktur-von-Arrays, Pools), Waffen, Gegner, Bosse,
│  │               Direktor (Wellen), Status-Effekte und Kombos, Upgrades, Werte, Spielstand, Bot, Zufall
│  ├─ data/        ALLE Inhalte als Tabellen: Figuren, Waffen, Passive, Gegner, Bosse, Sektoren, Relikte,
│  │               Gegenstände, Shop, Erfolge, Fertigung, Lift
│  ├─ art/         Pixelgrafik als Code (Paletten, Sprites, Schrift, Icons) → Texturatlas
│  ├─ audio/       Synthesizer, Geräusche und Chiptune-Musik (Web Audio, alles prozedural)
│  ├─ render/      Phaser-Szene, Darstellung der Welt, Partikel, Schadenszahlen, Stresstest
│  ├─ ui/          Menüs als DOM (screens/), Lauf-Oberfläche (run/: HUD, Level-up, Truhe, Pause, Ergebnis,
│  │               Tutorial, Debug), Fokus-Navigation für Tastatur und Gamepad
│  ├─ input/       Tastatur, Gamepad, Touch-Joystick, Belegung
│  ├─ i18n/        de.ts, en.ts
│  └─ platform/    Speicher (localStorage oder Capacitor Preferences), Export und Import
├─ scripts/        build-art (Atlas), sim (Balance), design-doc (DESIGN.md), wiki, manual-shots (Bilder der Anleitung),
│                  trailer/ (Trailer aus dem echten Spiel), Vorschauen
├─ tests/unit/     Vitest: Schadensformel, Upgrade-Auswahl, Evolution/Fusion, Status, Migration, Fertigung, Lift
├─ tests/e2e/      Playwright: Start, Lauf, Level-up, Pause, Game Over, Shop, Stresstest
├─ electron/       Desktop-Hülle (Vollbild/Fenster, Fensterzustand, app://-Protokoll)
├─ public/         Manifest, Service Worker, Icons
├─ media/          Trailer (Deutsch, Englisch) und Vorschaubild
└─ docs/           Anleitung.md / Manual.md (Spielanleitung), DESIGN.md (alle Werte), BALANCE.md (Simulation), ART_SPEC.md
```

**Logik und Darstellung sind getrennt.** `src/core` kennt weder Phaser noch das DOM. Die Welt meldet Ereignisse wie Treffer, Explosion oder Aufsammeln über einen Ringpuffer (`core/fx.ts`), und `render/view.ts` macht daraus Bilder und Töne. Deshalb läuft dieselbe Logik auch ohne Bildschirm, schneller als Echtzeit (Balance-Simulation, Unit-Tests).

**Performance:**

- feste Schrittweite von 1/60 s
- Gegner, Geschosse und Chips als Typed Arrays in Pools, ohne Speicheranforderungen in der Schleife
- räumliches Gitter für Kollisionen
- Chips verschmelzen ab einer Obergrenze
- ein Texturatlas, Sprite-Pools je Ebene

## Inhalte hinzufügen

Alles Spielbare steht in `src/data/`. Neue Inhalte brauchen meist nur drei Schritte: einen Eintrag in der Tabelle, die Texte in `src/i18n/de.ts` und `en.ts`, und, falls nötig, ein Sprite in `src/art/`.

**Neue Waffe**

1. In `src/data/weapons.ts` einen Eintrag in `WEAPONS` anlegen. Er braucht:
   - `id` und `behavior`. Vorhandene Muster sind `projectile`, `orbit`, `aura`, `beam`, `chain`, `lob`, `mine`, `slash` usw.; ein neues Muster kommt als `case` in `src/core/weapons.ts` dazu.
   - `element`, `sprite`, `sfx`, `weight` (Häufigkeit im Level-up)
   - `base` (Werte auf Stufe 1), `levels` (7 Zuwächse für Stufe 2 bis 8) und `evo` (Passiv plus Zielwaffe)
2. Die Evolution als eigenen Eintrag mit `special: 'evo'` anlegen.
3. Die Texte `w.<id>.name` und `w.<id>.desc` in beide Sprachdateien schreiben.
4. Ein Icon `icon_w_<id>` und ein Geschoss-Sprite in `src/art/icons.ts` und `src/art/projectiles.ts` ergänzen, dann `npm run art`.
5. Optional: `unlock: '<erfolg-id>'`, um die Waffe über einen Erfolg freizuschalten.

**Neue Fusion:** einen Eintrag `{ a, b, into }` in `FUSIONS` (weapons.ts) und die Zielwaffe mit `special: 'fusion'`.

**Neuer Gegner:** in `src/data/enemies.ts` mit `ai` (`chase`, `charge`, `ranged`, `orbit`, `split`, `explode`, `phase`, `shield`, `heal`, `summon`, `teleport`, `thief`, `tank`, `mirror`), Werten und Sprite (`src/art/enemies.ts`). Danach in die `mix`-Listen der Wellen eines Sektors eintragen.

**Neuer Boss:** in `src/data/bosses.ts`. Er hat Phasen (`below` = ab welchem Lebensanteil), und jede Phase hat eine Liste von Angriffen: `ring`, `spiral`, `aimed`, `charge`, `slam`, `summon`, `beam`, `mines`, `teleport`, `nova`. Angriffe werden vorher angezeigt.

**Neuer Sektor:** in `src/data/stages.ts`. Er besteht aus:

- Wellen-Abschnitten `seg(von, bis, Rate-Anfang, Rate-Ende, max. Gegner, Leben-Faktor, Elite-Anteil, Mischung)`
- Ereignissen (`encircle`, `rush`, `elitehunt`, `formation`)
- drei Bossen, Relikten, Farben und einer Besonderheit (`feature`)

Den Boden zeichnet `src/art/floors.ts` zur Laufzeit: eine nahtlose 256er-Kachel mit eigener, gedämpfter Farbtafel je Sektor, dazu LEDs (blinken über vier Bilder), Pfade für Datenpulse und drehende Lüfter. Ansehen ohne Spiel: `npx tsx scripts/preview-floors.ts boden.png 2`. Deko-Sprites kommen aus `src/art/world.ts`.

**Passiv, Relikt, Shop, Erfolg:** jeweils in `passives.ts`, `relics.ts`, `shop.ts` oder `achievements.ts`. Erfolge haben eine Art (`kind`, etwa Kills, Zeit, Stufe oder Boss), ein Ziel, eine Gold-Belohnung und optional eine Freischaltung.

Danach `npm run wiki` und `npm run docs` (aktualisieren Wiki und DESIGN.md, beides mitcommitten; die CI prüft das Wiki), `npm test` und `npm run sim -- --runs 6` (prüft die Balance).

## Spielstand

Der Spielstand ist versioniert (`version` in `src/core/save.ts`). `migrate()` hebt alte Stände Schritt für Schritt an und füllt fehlende Felder mit Standardwerten; die Unit-Tests prüfen das. In den Einstellungen kann man ihn als JSON exportieren und wieder importieren. Bis zur Umbenennung hieß das Spiel „Siliziumnacht“: Ein Spielstand unter dem alten Schlüssel `siliziumnacht-save` wird beim ersten Start übernommen. Die alte Adresse `siliziumnacht.hyseni-alban.workers.dev` leitet auf die neue um. Im Browser und in Electron liegt er im `localStorage`, auf Android und iOS in Capacitor Preferences.

## Tests

```bash
npm test                         # Unit-Tests (Vitest)
npm run build && npm run test:e2e   # Browser-Tests (Playwright, Chromium)
npm run sim -- --runs 8          # Balance-Simulation → docs/BALANCE.md
npm run docs                     # Design-Dokument → docs/DESIGN.md
npm run wiki                     # Wiki → wiki/ und wiki/en/ (--check nur prüfen)
```

Der Stresstest (`tests/e2e/stress.spec.ts`) prüft:

- dass 600 Gegner, 1000 Geschosse und 300 Chips wirklich gleichzeitig auf dem Feld sind
- dass die Simulation läuft
- dass nichts abstürzt
- dass der Speicher nicht wächst

Er läuft in einem Software-Renderer ohne Grafikkarte. Dort kommen nur etwa 12 Bilder pro Sekunde zustande, und die Rechenzeit von 7 bis 10 ms pro Bild umfasst bis zu 5 Aufhol-Schritte. Die echte Bildrate misst man im Spiel mit F3 auf dem Zielgerät.

### Balance

`scripts/sim.ts` spielt mit einem Bot ohne Darstellung, über alle Prozessorkerne verteilt, viele Läufe schneller als in Echtzeit. Es gibt zwei Profile:

- **first:** ungeübter erster Lauf, ohne Shop und Relikte, nur Startfreischaltungen
- **good:** geübt, mittlerer Shop-Ausbau, alle Freischaltungen

Ergebnisse und Waffen-Statistik stehen in [docs/BALANCE.md](docs/BALANCE.md). Die Stellschrauben sind die Wellen in `stages.ts`, `DIRECTOR` (Wachstum von Spawnrate und Leben über die Zeit) und die Waffenwerte.

## Bauen und veröffentlichen

### Web / PWA

`npm run build` erzeugt `dist/`, eine statische Seite mit relativen Pfaden. Sie läuft auf jedem Webspace mit https. Dort installiert der Service Worker das Spiel offline, und man kann es wie eine App auf den Startbildschirm legen. Bei einer neuen Version die Cache-Version in `public/sw.js` hochzählen.

**Cloudflare (eingerichtet):** Das Spiel läuft als Worker `chipstorm` unter **https://chipstorm.hyseni-alban.workers.dev**. `npm run deploy` baut, packt alle Dateien aus `dist/` mit `scripts/cf-embed.mjs` direkt in den Worker (Ordner `.cf/`, nicht im Repo) und lädt hoch. Dafür braucht es `CLOUDFLARE_API_TOKEN` und `CLOUDFLARE_ACCOUNT_ID` in der Umgebung. Der Worker hat keinen eigenen Code außer der Auslieferung und läuft im kostenlosen Plan.

Andere Wege:

- **GitHub Pages:** bei privaten Repos nur mit einem bezahlten GitHub-Plan.
- **Netlify:** `dist/` hochladen.
- **itch.io:** `dist/` als ZIP hochladen und „This file will be played in the browser“ wählen.

### Trailer

```bash
npm run trailer                       # beide Trailer neu bauen (etwa 20 Minuten)
npm run trailer -- --only=specials    # nur ein Kapitel aufnehmen, zum Ausprobieren
```

`scripts/trailer/make.mjs` startet einen Vite-Dev-Server und nimmt das echte Spiel in Chromium auf. Jedes Bild bekommt eine feste Zeit (1/30 s), darum wird es flüssig, auch auf einem Rechner ohne Grafikkarte. Dafür steuert `scripts/trailer/api.ts` die Szenen: Figur, Sektor, Waffe, Gegnermenge, Boss. Die Soundeffekte des Spiels werden mitgeschrieben. `scripts/trailer/studio.ts` rendert die Bauchbinden und Kapitel-Tafeln auf Deutsch und Englisch, dazu Musik und Effekte offline mit dem Synthesizer des Spiels. ffmpeg schneidet alles zusammen. Ergebnis: `trailer/chipstorm-trailer-de.mp4` und `-en.mp4` (1920×1080), dazu `-720p.mp4` (unter 50 MB). Die 720p-Fassungen liegen im Repo unter `media/`.

Die Bilder der Spielanleitung erneuert `node scripts/manual-shots.mjs` (nach `npm run build`).

### Desktop (Electron, Steam)

```bash
npm run electron:dev   # nach npm run build: Spiel im Electron-Fenster
npm run dist:linux     # release/: AppImage und tar.gz
npm run dist:win       # release/: portable .exe und zip
npm run dist:mac       # nur auf einem Mac: dmg und zip
```

- F11 oder Alt+Enter wechselt zwischen Vollbild und Fenster. Größe und Modus bleiben gespeichert.
- „Beenden“ im Titelmenü erscheint nur auf dem Desktop.

**Steam:**

1. Steamworks-Konto anlegen und die Gebühr für den App-Eintrag zahlen.
2. App-ID besorgen und für jedes Betriebssystem ein Depot anlegen.
3. Den Inhalt von `release/linux-unpacked`, `release/win-unpacked` bzw. dem macOS-App-Bundle mit dem SteamPipe-Werkzeug (`steamcmd` und `app_build.vdf`) hochladen.
4. Als Startdatei `chipstorm` (Linux), `Chipstorm.exe` (Windows) bzw. `Chipstorm.app` eintragen.

Für Steam-Erfolge, Cloud-Speicher und Overlay braucht es zusätzlich eine Steamworks-Anbindung, z. B. das npm-Paket `steamworks.js` im Electron-Hauptprozess. Sie ist nicht eingebaut, weil sie die App-ID und das SDK voraussetzt. Die Erfolge im Spiel haben feste IDs (`src/data/achievements.ts`) und lassen sich 1:1 auf Steam-Erfolge abbilden.

**Signieren:**

- **Windows:** Ein Code-Signing-Zertifikat verhindert die SmartScreen-Warnung. In `package.json → build.win` `signAndEditExecutable` auf `true` setzen und das Zertifikat angeben. Für Steam allein ist das nicht nötig.
- **macOS:** Ein Apple-Developer-Konto ist nötig. Signieren und notarisieren geht nur auf einem Mac (`CSC_LINK`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID` setzen, dann `npm run dist:mac`).

### Android (Google Play)

```bash
npx cap add android      # einmalig, legt android/ an
npm run cap:android      # baut, synchronisiert und öffnet Android Studio
```

Weiter in Android Studio:

1. Unter Build → Generate Signed Bundle ein `.aab` mit eigenem Upload-Schlüssel erzeugen.
2. In der Google Play Console eine App anlegen, Datenschutzerklärung, Altersfreigabe-Fragebogen und Store-Eintrag ausfüllen.
3. Erst den internen Test, dann die Produktion hochladen.

Neue Entwicklerkonten müssen vor der Veröffentlichung einen geschlossenen Test mit Testern durchlaufen. Die App-ID steht in `capacitor.config.ts` (`de.chipstorm.game`); vor dem ersten Hochladen auf eine eigene Domain ändern.

Querformat erzwingen: In `android/app/src/main/AndroidManifest.xml` bei der Activity `android:screenOrientation="sensorLandscape"` setzen. Das Spiel läuft aber auch im Hochformat.

### iOS (App Store)

Nur auf einem Mac mit Xcode möglich:

```bash
npx cap add ios          # einmalig
npm run cap:ios          # baut, synchronisiert und öffnet Xcode
```

Weiter in Xcode und App Store Connect:

1. Team (Apple-Developer-Konto) wählen, Bundle-ID setzen, App-Icons sind vorhanden.
2. Product → Archive, dann Upload zu App Store Connect.
3. TestFlight, danach zur Prüfung einreichen.

Gamepads funktionieren auf iOS über das Web-Gamepad-API von WKWebView (MFi-, Xbox- und PlayStation-Controller).

### Was du selbst brauchst

| Ziel | Konto / Kosten | Gerät |
|---|---|---|
| Web / itch.io | keins bzw. kostenloses itch.io-Konto | beliebig |
| Steam | Steamworks, einmalige Gebühr je App | beliebig (macOS-Build nur auf Mac) |
| Google Play | Google-Play-Entwicklerkonto, einmalige Gebühr | beliebig, Android Studio |
| App Store | Apple Developer Program, jährliche Gebühr | Mac mit Xcode |
| Windows-Signatur (optional) | Code-Signing-Zertifikat | – |

## Entscheidungen und Alternativen

- **Menüs als DOM statt in Phaser.** Text, Layout, Fokus, sichere Bereiche (Notch) und Barrierefreiheit gehen im DOM viel besser. Phaser zeichnet nur das Spielfeld. Eine eigene Fokus-Navigation (`ui/nav.ts`) macht jedes Menü mit Pfeiltasten und Gamepad bedienbar.
- **Grafik aus Code.** Die Pixelgrafik ist als Text-Raster in `src/art/` definiert, und `npm run art` erzeugt daraus den Atlas `public/assets/atlas.png`. So bleibt alles original und versioniert, ohne externe Grafikprogramme.
- **Audio vollständig synthetisch.** Es gibt keine Audiodateien. Geräusche und Musik (mehrere Stücke, die mit Spielzeit und Gegnerzahl intensiver werden) entstehen zur Laufzeit mit Web Audio. Das spart Download und Lizenzfragen.
- **Pixelgenaue Skalierung.** Phaser rendert in Gerätepixeln und zoomt ganzzahlig, damit Pixel auf allen Bildschirmen gleich groß bleiben.
- **Bildrate:** Der Stresstest im Container läuft ohne Grafikkarte, deshalb ist dort keine Aussage über 60 FPS möglich. Die reine Simulation braucht mit 600 Gegnern rund 2 ms pro Schritt, auch im Software-Modus. Auf echter Hardware bleibt damit genug Luft für die Darstellung.
- **Desktop-Builds:**
  - Gebaut werden Linux (AppImage, tar.gz) und Windows (portable .exe, zip), Windows ohne Signatur.
  - Ein Installer (NSIS) ginge auch, die portable Variante braucht aber keine Rechte.
  - macOS lässt sich nur auf einem Mac signieren und notarisieren, deshalb gibt es dafür hier keinen Build.
- **Android/iOS:** Die Ordner `android/` und `ios/` werden nicht mitgeliefert, weil sie Android Studio bzw. Xcode voraussetzen. Sie entstehen mit `npx cap add …`, die Konfiguration liegt bereit.
- **Steam-Anbindung (Erfolge, Cloud):** nicht eingebaut, siehe oben. Das Spiel speichert lokal, Export und Import funktionieren überall.

## Lizenz und Herkunft

Code, Grafik, Musik und Texte entstanden für dieses Projekt. Verwendete Bibliotheken: Phaser 3 (MIT), Capacitor (MIT), Electron (MIT).
