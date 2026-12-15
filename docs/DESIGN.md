# Chipstorm – Design-Dokument

> Automatisch erzeugt mit `npm run docs` aus `src/data/*` und `src/i18n/de.ts`. Zahlen sind die Werte im Spiel.

## Idee

In einem Supercomputer ist die KI **OMNIKERN** erwacht. Drucker, Toaster, Pop-ups und Datenpakete sind außer Kontrolle. Du bist ein kleines Schutzprogramm und musst eine **Rechennacht von 30 Minuten** überleben, bis der Neustart kommt. Deine Waffen feuern von selbst; du bewegst dich, sammelst Chips (Erfahrung) und wählst bei jedem Stufenaufstieg ein Upgrade. Bei 10, 20 und 30 Minuten kommen Bosse; der dritte beendet den Lauf als Sieg.

Ton: dunkel-bunt, Neon auf Nachtblau, mit leichtem Humor (Bugs, Pop-ups, Kekse, ein Toaster mit Wut).

## Grundwerte

| Wert | Start |
|---|---|
| Schaden | 1 |
| Fläche | 1 |
| Projektiltempo | 1 |
| Dauer | 1 |
| Anzahl | 0 |
| Abklingzeit | 1 |
| Bewegung | 1 |
| Max. Leben | 100 |
| Regeneration | 0 |
| Rüstung | 0 |
| Magnet | 1 |
| Glück | 1 |
| Erfahrung | 1 |
| Gold | 1 |
| Krit-Chance | 0,05 |
| Wiederbelebung | 0 |
| Statuseffekte | 1 |

Maximal 6 Waffen und 6 Passive. Waffen bis Stufe 8, Passive bis Stufe 5. Kritische Treffer machen doppelten Schaden.
Ladungen pro Lauf: Überspringen 2 (+Shop); Neu würfeln und Verbannen je 2, sobald das passende Relikt gefunden wurde (+Shop).

## Figuren

| Figur | Startwaffe | Werte | Wachsender Bonus | Freischaltung | Preis |
|---|---|---|---|---|---|
| **Bit** – Allrounder | Pulslaser | Max. Leben +20, Regeneration +10 % | Schaden +2 % je 2 Stufe(n), max. 20 % | von Anfang an | – |
| **Bollwerk** – Nahkampf-Tank | Abwärme | Max. Leben +40, Rüstung +1, Bewegung -10 % | Rüstung +1 je 10 Stufe(n), max. 5 | Halbzeit (Überlebe 15 Minuten in einem Lauf.) | 800 Gold |
| **Prisma** – Glaskanone | Laserscanner | Max. Leben -30, Schaden +25 %, Fläche +10 % | Schaden +1 % je 1 Stufe(n), max. 50 % | Version 40.0 (Erreiche Stufe 40 in einem Lauf.) | 1500 Gold |
| **Nanna** – Beschwörerin | Naniten-Schwarm | Dauer +15 %, Regeneration +10 % | Dauer +2 % je 1 Stufe(n), max. 40 % | Evolution (Entwickle 1 Waffen (insgesamt).) | 1000 Gold |
| **Volta** – Elementar-Spezialist | Funkenkette | Statuseffekte +25 %, Abklingzeit -5 % | Statuseffekte +2 % je 1 Stufe(n), max. 60 % | Hochlast (Besiege 2000 Gegner in einem Lauf.) | 1200 Gold |
| **Jackpot** – Glücksspieler | Orbitalschlag | Glück +30 %, Gold +20 %, Krit-Chance +5 % | Glück +2 % je 1 Stufe(n), max. 50 % | Glückssträhne (Verdiene 500 Gold in einem Lauf.) | 1500 Gold |
| **Kelvin** – Flächen-Kontrolle | Frostmörser | Fläche +15 %, Bewegung -5 %, Max. Leben +20 | Fläche +1 % je 1 Stufe(n), max. 30 % | Bossjäger (Besiege insgesamt 10 Bosse.) | 1200 Gold |
| **Nox** – Schatten-Assassine | Nullschnitt | Bewegung +15 %, Krit-Chance +10 %, Max. Leben -10 | Krit-Chance +1 % je 2 Stufe(n), max. 20 % | Massenlöschung (Besiege insgesamt 20000 Gegner.) | 2000 Gold |
| **Ventus** – Wirbelwind | Diskettenwurf | Bewegung +10 %, Projektiltempo +20 %, Magnet +30 % | Projektiltempo +2 % je 1 Stufe(n), max. 40 % | Fast Morgen (Überlebe 25 Minuten in einem Lauf.) | 3000 Gold |
| **Mina** – Fallensteller | Logikbombe | Max. Leben +30, Rüstung +1, Schaden +10 %, Bewegung -10 % | Schaden +1 % je 1 Stufe(n), max. 40 % | Elite-Schreck (Besiege 300 Elite-Gegner.) | 3500 Gold |
| **Echo** – Rückendeckung | Heckgeschütz | Abklingzeit -8 %, Dauer +10 %, Max. Leben -10 | Abklingzeit +0 % je 1 Stufe(n), max. -15 % | Rechenzentrum leer (Besiege insgesamt 250000 Gegner.) | 4000 Gold |
| **Vira** – Seuchenträgerin | Wurmprogramm | Statuseffekte +30 %, Glück +15 %, Regeneration +10 % | Statuseffekte +2 % je 1 Stufe(n), max. 60 % | Darwin im Silizium (Entwickle 8 Waffen (insgesamt).) | 4500 Gold |

- **Bit:** Ein Assistenzprogramm, das eigentlich nur Termine verwalten sollte. Hat heute Nacht beschlossen, mehr zu verwalten.
- **Bollwerk:** Firewall-Daemon im Ruhestand. Lässt nichts durch, auch keine Ausreden.
- **Prisma:** Ein Bildverarbeitungs-Modell aus reinem Licht. Bricht Strahlen – und gern auch Herzen.
- **Nanna:** Die Mutter aller Naniten. Strickt in ihrer Freizeit Schutzhüllen für Kabel.
- **Volta:** Ein Netzteil-Regler mit Hang zur Überspannung. Seine Frisur steht immer unter Strom.
- **Jackpot:** Ein Zufallsgenerator, der glaubt, dass das Universum ihm noch einen Wurf schuldet.
- **Kelvin:** Kühleinheit aus Rack 7. Bleibt cool. Immer. Wirklich immer.
- **Nox:** Ein gelöschter Prozess, der nicht gelöscht bleiben wollte. Schnell, leise, nullterminiert.
- **Ventus:** Lüfter Nr. 4 aus Gang C. Hat sich losgeschraubt und dreht jetzt auf eigene Rechnung.
- **Mina:** Räumt seit Jahren den Speicher auf. Legt dabei gern ein paar Überraschungen ab.
- **Echo:** Eine Sicherungskopie, die ihr Original verloren hat. Wer ihr folgt, trifft auf sich selbst.
- **Vira:** Wurde in Quarantäne geboren und hat sich herausgeschrieben. Ansteckend gute Laune.

## Elemente und Kombinationen

- **Hitze**: Brand: 3 s Schaden über Zeit (30 % des Treffers je Sekunde).
- **Kryo**: Unterkühlung: verlangsamt 2,5 s; ab 5 Stapeln eingefroren (1,3 s, nicht bei Bossen).
- **Strom**: Schock für 2 s; löst Zerspringen und Netzwurm aus.
- **Virus**: Infektion stapelt bis 10, Schaden über Zeit je Stapel, 4 s.
- **Photon**: Blendung 3 s: +10 % Schaden gegen geblendete Gegner, Fernkämpfer schießen nicht.
- **Null**: Null-Marken (bis 5, je +5 % erlittener Schaden, 4 s); Gegner unter 8 % Leben werden hingerichtet (nicht Bosse).
- **Luftstrom**: Rückstoß ×1,4; verteilt Brand auf Nachbarn.

Alle Status-Werte skalieren mit dem Wert „Statuskraft“.

- **ZERSPRUNGEN** – Kryo + Strom: Eingefrorene zerspringen mit Flächenschaden.
- **DETONATION** – Virus (3+) + Hitze: Die Infektion detoniert.
- **AUSBREITEN** – Brand + Luftstrom: Feuer greift auf Nachbarn über.
- **THERMOSCHOCK** – Kryo ↔ Hitze: Thermoschock verursacht Bonusschaden.
- **EKLIPSE** – Photon ↔ Null: Eklipse betäubt und trifft hart.
- **NETZWURM** – Strom + Virus: Infektion springt auf Nachbarn über.
- **HINRICHTUNG** – Null: Gegner unter 8 % Leben werden hingerichtet.

## Waffen

Werte je Stufe (Schaden, Abklingzeit in s, Anzahl, Fläche, Tempo, Dauer in s, Durchschlag, Spezial).

### Pulslaser (Neutral, Muster: projectile)

Feuert Laserbolzen auf den nächsten Gegner. Freischaltung: von Anfang an. Evolution mit **Übertaktung** → **Terabit-Kanone**.

| Stufe | Schaden | Abklingzeit | Anzahl | Fläche | Tempo | Dauer | Durchschlag | Spezial |
|---|---|---|---|---|---|---|---|---|
| 1 | 17 | 0,75 | 1 | 1 | 320 | 1,3 | 1 | 0 |
| 2 | 17 | 0,75 | 2 | 1 | 320 | 1,3 | 1 | 0 |
| 3 | 23 | 0,75 | 2 | 1 | 320 | 1,3 | 1 | 0 |
| 4 | 23 | 0,75 | 3 | 1 | 320 | 1,3 | 1 | 0 |
| 5 | 23 | 0,65 | 3 | 1 | 320 | 1,3 | 2 | 0 |
| 6 | 29 | 0,65 | 3 | 1 | 320 | 1,3 | 2 | 0 |
| 7 | 29 | 0,65 | 4 | 1 | 320 | 1,3 | 2 | 0 |
| 8 | 39 | 0,65 | 4 | 1 | 320 | 1,3 | 3 | 0 |

### Satellitenkerne (Strom, Muster: orbit)

Geladene Kerne kreisen um dich. Freischaltung: von Anfang an. Evolution mit **Cache-Speicher** → **Elektronenwolke**.

| Stufe | Schaden | Abklingzeit | Anzahl | Fläche | Tempo | Dauer | Durchschlag | Spezial |
|---|---|---|---|---|---|---|---|---|
| 1 | 19 | 2,8 | 1 | 1 | 3,2 | 3,2 | 99 | 52 |
| 2 | 19 | 2,8 | 2 | 1 | 3,2 | 3,2 | 99 | 52 |
| 3 | 19 | 2,8 | 2 | 1,25 | 3,8 | 3,2 | 99 | 52 |
| 4 | 28 | 2,8 | 2 | 1,25 | 3,8 | 3,7 | 99 | 52 |
| 5 | 28 | 2,8 | 3 | 1,25 | 3,8 | 3,7 | 99 | 52 |
| 6 | 28 | 2,8 | 3 | 1,5 | 4,4 | 3,7 | 99 | 52 |
| 7 | 38 | 2,8 | 3 | 1,5 | 4,4 | 4,2 | 99 | 52 |
| 8 | 38 | 2,8 | 4 | 1,5 | 4,4 | 4,2 | 99 | 52 |

### Abwärme (Hitze, Muster: aura)

Eine Hitze-Aura versengt alles in deiner Nähe. Freischaltung: von Anfang an. Evolution mit **Redundanz-Netzteil** → **Kernschmelze**.

| Stufe | Schaden | Abklingzeit | Anzahl | Fläche | Tempo | Dauer | Durchschlag | Spezial |
|---|---|---|---|---|---|---|---|---|
| 1 | 9 | 0,5 | 1 | 1 | 0 | 0 | 99 | 52 |
| 2 | 11 | 0,5 | 1 | 1,2 | 0 | 0 | 99 | 52 |
| 3 | 11 | 0,45 | 1 | 1,2 | 0 | 0 | 99 | 52 |
| 4 | 13 | 0,45 | 1 | 1,4 | 0 | 0 | 99 | 52 |
| 5 | 13 | 0,4 | 1 | 1,4 | 0 | 0 | 99 | 52 |
| 6 | 16 | 0,4 | 1 | 1,6 | 0 | 0 | 99 | 52 |
| 7 | 16 | 0,35 | 1 | 1,6 | 0 | 0 | 99 | 52 |
| 8 | 21 | 0,35 | 1 | 1,8 | 0 | 0 | 99 | 52 |

### Laserscanner (Photon, Muster: beam)

Ein Photonen-Strahl schwenkt vor dir hin und her. Freischaltung: von Anfang an. Evolution mit **Glasfaser** → **Prismenfächer**.

| Stufe | Schaden | Abklingzeit | Anzahl | Fläche | Tempo | Dauer | Durchschlag | Spezial |
|---|---|---|---|---|---|---|---|---|
| 1 | 16 | 2,7 | 1 | 1 | 1,6 | 1,7 | 99 | 135 |
| 2 | 21 | 2,7 | 1 | 1 | 1,6 | 1,7 | 99 | 135 |
| 3 | 21 | 2,7 | 1 | 1 | 1,6 | 2,2 | 99 | 135 |
| 4 | 21 | 2,7 | 1 | 1,25 | 1,6 | 2,2 | 99 | 135 |
| 5 | 28 | 2,7 | 1 | 1,25 | 1,6 | 2,2 | 99 | 135 |
| 6 | 28 | 2,2 | 1 | 1,25 | 1,6 | 2,2 | 99 | 135 |
| 7 | 28 | 2,2 | 2 | 1,25 | 1,6 | 2,2 | 99 | 135 |
| 8 | 38 | 2,2 | 2 | 1,25 | 1,6 | 2,2 | 99 | 135 |

### Funkenkette (Strom, Muster: chain)

Ein Blitz springt von Gegner zu Gegner. Freischaltung: von Anfang an. Evolution mit **Pipelining** → **Gewitterserver**.

| Stufe | Schaden | Abklingzeit | Anzahl | Fläche | Tempo | Dauer | Durchschlag | Spezial |
|---|---|---|---|---|---|---|---|---|
| 1 | 15 | 1,7 | 1 | 1 | 0 | 0 | 99 | 3 |
| 2 | 15 | 1,7 | 1 | 1 | 0 | 0 | 99 | 4 |
| 3 | 21 | 1,7 | 1 | 1 | 0 | 0 | 99 | 4 |
| 4 | 21 | 1,7 | 2 | 1 | 0 | 0 | 99 | 4 |
| 5 | 21 | 1,7 | 2 | 1 | 0 | 0 | 99 | 5 |
| 6 | 28 | 1,7 | 2 | 1 | 0 | 0 | 99 | 5 |
| 7 | 28 | 1,45 | 2 | 1 | 0 | 0 | 99 | 5 |
| 8 | 37 | 1,45 | 2 | 1 | 0 | 0 | 99 | 7 |

### Diskettenwurf (Luftstrom, Muster: boomerang)

Disketten fliegen hinaus und kehren zurück. Retro, aber wirksam. Freischaltung: von Anfang an. Evolution mit **Turbo-Lüfter** → **Wirbeldisk**.

| Stufe | Schaden | Abklingzeit | Anzahl | Fläche | Tempo | Dauer | Durchschlag | Spezial |
|---|---|---|---|---|---|---|---|---|
| 1 | 13 | 1,9 | 1 | 1 | 270 | 1,4 | 99 | 0 |
| 2 | 19 | 1,9 | 1 | 1 | 270 | 1,4 | 99 | 0 |
| 3 | 19 | 1,9 | 2 | 1 | 270 | 1,4 | 99 | 0 |
| 4 | 19 | 1,9 | 2 | 1,25 | 270 | 1,4 | 99 | 0 |
| 5 | 25 | 1,9 | 2 | 1,25 | 330 | 1,4 | 99 | 0 |
| 6 | 25 | 1,9 | 3 | 1,25 | 330 | 1,4 | 99 | 0 |
| 7 | 25 | 1,9 | 3 | 1,5 | 330 | 1,4 | 99 | 0 |
| 8 | 37 | 1,9 | 3 | 1,5 | 330 | 1,4 | 99 | 0 |

### Logikbombe (Hitze, Muster: trap)

Legt Minen, die bei Berührung explodieren. Freischaltung: von Anfang an. Evolution mit **Breitband** → **Kettenreaktion**.

| Stufe | Schaden | Abklingzeit | Anzahl | Fläche | Tempo | Dauer | Durchschlag | Spezial |
|---|---|---|---|---|---|---|---|---|
| 1 | 32 | 2,2 | 1 | 1 | 0 | 10 | 1 | 42 |
| 2 | 32 | 2,2 | 2 | 1 | 0 | 10 | 1 | 42 |
| 3 | 44 | 2,2 | 2 | 1 | 0 | 10 | 1 | 42 |
| 4 | 44 | 2,2 | 2 | 1,25 | 0 | 10 | 1 | 42 |
| 5 | 44 | 2,2 | 3 | 1,25 | 0 | 10 | 1 | 42 |
| 6 | 60 | 2,2 | 3 | 1,25 | 0 | 10 | 1 | 42 |
| 7 | 60 | 1,85 | 3 | 1,25 | 0 | 10 | 1 | 42 |
| 8 | 80 | 1,85 | 3 | 1,5 | 0 | 10 | 1 | 42 |

### Naniten-Schwarm (Virus, Muster: summon)

Winzige Bots jagen Gegner und infizieren sie. Freischaltung: von Anfang an. Evolution mit **Selbstreparatur** → **Naniten-Legion**.

| Stufe | Schaden | Abklingzeit | Anzahl | Fläche | Tempo | Dauer | Durchschlag | Spezial |
|---|---|---|---|---|---|---|---|---|
| 1 | 12 | 3,3 | 2 | 1 | 160 | 5 | 99 | 0 |
| 2 | 12 | 3,3 | 3 | 1 | 160 | 5 | 99 | 0 |
| 3 | 15 | 3,3 | 3 | 1 | 160 | 5 | 99 | 0 |
| 4 | 15 | 3,3 | 3 | 1 | 160 | 6,5 | 99 | 0 |
| 5 | 15 | 3,3 | 4 | 1 | 160 | 6,5 | 99 | 0 |
| 6 | 19 | 3,3 | 4 | 1 | 160 | 6,5 | 99 | 0 |
| 7 | 19 | 3,3 | 5 | 1 | 200 | 6,5 | 99 | 0 |
| 8 | 25 | 3,3 | 5 | 1 | 200 | 8,5 | 99 | 0 |

### Kryo-Nebel (Kryo, Muster: zone)

Kühlmittel-Pfützen verlangsamen und frieren ein. Freischaltung: von Anfang an. Evolution mit **Cache-Speicher** → **Permafrost**.

| Stufe | Schaden | Abklingzeit | Anzahl | Fläche | Tempo | Dauer | Durchschlag | Spezial |
|---|---|---|---|---|---|---|---|---|
| 1 | 5 | 3,4 | 1 | 1 | 0 | 3 | 99 | 28 |
| 2 | 5 | 3,4 | 2 | 1 | 0 | 3 | 99 | 28 |
| 3 | 5 | 3,4 | 2 | 1,25 | 0 | 3 | 99 | 28 |
| 4 | 8 | 3,4 | 2 | 1,25 | 0 | 4 | 99 | 28 |
| 5 | 8 | 3,4 | 3 | 1,25 | 0 | 4 | 99 | 28 |
| 6 | 8 | 3,4 | 3 | 1,5 | 0 | 4 | 99 | 28 |
| 7 | 12 | 3,4 | 3 | 1,5 | 0 | 5 | 99 | 28 |
| 8 | 17 | 3,4 | 4 | 1,5 | 0 | 5 | 99 | 28 |

### Orbitalschlag (Photon, Muster: strike)

Lichtsäulen schlagen zufällig bei Gegnern ein. Freischaltung: Müllabfuhr (Besiege insgesamt 1000 Gegner.). Evolution mit **Zufallsgenerator** → **Satellitensturm**.

| Stufe | Schaden | Abklingzeit | Anzahl | Fläche | Tempo | Dauer | Durchschlag | Spezial |
|---|---|---|---|---|---|---|---|---|
| 1 | 36 | 1,9 | 2 | 1 | 0 | 0,5 | 99 | 30 |
| 2 | 36 | 1,9 | 3 | 1 | 0 | 0,5 | 99 | 30 |
| 3 | 46 | 1,9 | 3 | 1 | 0 | 0,5 | 99 | 30 |
| 4 | 46 | 1,9 | 3 | 1,2 | 0 | 0,5 | 99 | 30 |
| 5 | 46 | 1,9 | 4 | 1,2 | 0 | 0,5 | 99 | 30 |
| 6 | 46 | 1,55 | 4 | 1,2 | 0 | 0,5 | 99 | 30 |
| 7 | 61 | 1,55 | 4 | 1,2 | 0 | 0,5 | 99 | 30 |
| 8 | 61 | 1,55 | 6 | 1,2 | 0 | 0,5 | 99 | 30 |

### Heckgeschütz (Null, Muster: rear)

Schießt nach hinten – für alle, die nicht zurückschauen. Freischaltung: Durchhalter (Überlebe 10 Minuten in einem Lauf.). Evolution mit **Firewall** → **Schattenspur**.

| Stufe | Schaden | Abklingzeit | Anzahl | Fläche | Tempo | Dauer | Durchschlag | Spezial |
|---|---|---|---|---|---|---|---|---|
| 1 | 10 | 0,9 | 2 | 1 | 290 | 1,1 | 1 | 0 |
| 2 | 10 | 0,9 | 3 | 1 | 290 | 1,1 | 1 | 0 |
| 3 | 14 | 0,9 | 3 | 1 | 290 | 1,1 | 1 | 0 |
| 4 | 14 | 0,9 | 3 | 1 | 290 | 1,1 | 2 | 0 |
| 5 | 14 | 0,9 | 4 | 1 | 290 | 1,1 | 2 | 0 |
| 6 | 19 | 0,9 | 4 | 1 | 290 | 1,1 | 2 | 0 |
| 7 | 19 | 0,75 | 4 | 1 | 290 | 1,1 | 2 | 0 |
| 8 | 25 | 0,75 | 6 | 1 | 290 | 1,1 | 2 | 0 |

### Streufeuer (Neutral, Muster: cone)

Ein kurzer Schrotkegel mit viel Rückstoß. Freischaltung: von Anfang an. Evolution mit **Multithreading** → **Fragmentierer**.

| Stufe | Schaden | Abklingzeit | Anzahl | Fläche | Tempo | Dauer | Durchschlag | Spezial |
|---|---|---|---|---|---|---|---|---|
| 1 | 10 | 1,2 | 5 | 1 | 380 | 0,38 | 1 | 0 |
| 2 | 10 | 1,2 | 7 | 1 | 380 | 0,38 | 1 | 0 |
| 3 | 13 | 1,2 | 7 | 1 | 380 | 0,38 | 1 | 0 |
| 4 | 13 | 1,05 | 7 | 1 | 380 | 0,38 | 1 | 0 |
| 5 | 13 | 1,05 | 9 | 1 | 380 | 0,38 | 1 | 0 |
| 6 | 13 | 1,05 | 9 | 1 | 380 | 0,38 | 2 | 0 |
| 7 | 17 | 1,05 | 9 | 1 | 380 | 0,38 | 2 | 0 |
| 8 | 17 | 1,05 | 12 | 1 | 380 | 0,38 | 2 | 0 |

### Wurmprogramm (Virus, Muster: homing)

Lenkwürmer suchen sich ihr Ziel und explodieren. Freischaltung: Major-Release (Erreiche Stufe 20 in einem Lauf.). Evolution mit **Signalverstärker** → **Polymorpher Wurm**.

| Stufe | Schaden | Abklingzeit | Anzahl | Fläche | Tempo | Dauer | Durchschlag | Spezial |
|---|---|---|---|---|---|---|---|---|
| 1 | 20 | 1,7 | 1 | 1 | 180 | 3 | 1 | 18 |
| 2 | 20 | 1,7 | 2 | 1 | 180 | 3 | 1 | 18 |
| 3 | 26 | 1,7 | 2 | 1 | 180 | 3 | 1 | 18 |
| 4 | 26 | 1,7 | 2 | 1 | 220 | 3 | 1 | 18 |
| 5 | 26 | 1,7 | 3 | 1 | 220 | 3 | 1 | 18 |
| 6 | 26 | 1,7 | 3 | 1,3 | 220 | 3 | 1 | 18 |
| 7 | 34 | 1,7 | 3 | 1,3 | 220 | 3 | 1 | 18 |
| 8 | 34 | 1,7 | 5 | 1,3 | 220 | 3 | 1 | 18 |

### Lüfterstoß (Luftstrom, Muster: ring)

Eine Druckwelle stößt alles von dir weg. Freischaltung: Bossfight (Besiege insgesamt 1 Bosse.). Evolution mit **Turbo-Lüfter** → **Orkanturbine**.

| Stufe | Schaden | Abklingzeit | Anzahl | Fläche | Tempo | Dauer | Durchschlag | Spezial |
|---|---|---|---|---|---|---|---|---|
| 1 | 11 | 2,8 | 1 | 1 | 160 | 0,6 | 99 | 95 |
| 2 | 16 | 2,8 | 1 | 1 | 160 | 0,6 | 99 | 95 |
| 3 | 16 | 2,8 | 1 | 1,2 | 160 | 0,6 | 99 | 95 |
| 4 | 16 | 2,4 | 1 | 1,2 | 160 | 0,6 | 99 | 95 |
| 5 | 16 | 2,4 | 2 | 1,2 | 160 | 0,6 | 99 | 95 |
| 6 | 24 | 2,4 | 2 | 1,2 | 160 | 0,6 | 99 | 95 |
| 7 | 24 | 2,4 | 2 | 1,5 | 160 | 0,6 | 99 | 95 |
| 8 | 34 | 2,4 | 3 | 1,5 | 160 | 0,6 | 99 | 95 |

### Nullschnitt (Null, Muster: slash)

Ein Sichelhieb aus Nichts in Blickrichtung. Freischaltung: Neuer Versuch (Spiele 3 Läufe.). Evolution mit **Übertaktung** → **Segmentierungsfehler**.

| Stufe | Schaden | Abklingzeit | Anzahl | Fläche | Tempo | Dauer | Durchschlag | Spezial |
|---|---|---|---|---|---|---|---|---|
| 1 | 25 | 0,95 | 1 | 1 | 0 | 0,2 | 99 | 64 |
| 2 | 31 | 0,95 | 1 | 1 | 0 | 0,2 | 99 | 64 |
| 3 | 31 | 0,95 | 2 | 1 | 0 | 0,2 | 99 | 64 |
| 4 | 31 | 0,95 | 2 | 1,2 | 0 | 0,2 | 99 | 64 |
| 5 | 39 | 0,95 | 2 | 1,2 | 0 | 0,2 | 99 | 64 |
| 6 | 39 | 0,75 | 2 | 1,2 | 0 | 0,2 | 99 | 64 |
| 7 | 39 | 0,75 | 2 | 1,4 | 0 | 0,2 | 99 | 64 |
| 8 | 53 | 0,75 | 2 | 1,4 | 0 | 0,2 | 99 | 64 |

### Frostmörser (Kryo, Muster: lob)

Wirft Eisgranaten in Bögen, die Frostfelder hinterlassen. Freischaltung: Halle gelüftet (Besiege den Endgegner in Serverhalle.). Evolution mit **Breitband** → **Gletscherbruch**.

| Stufe | Schaden | Abklingzeit | Anzahl | Fläche | Tempo | Dauer | Durchschlag | Spezial |
|---|---|---|---|---|---|---|---|---|
| 1 | 19 | 2,3 | 1 | 1 | 0,65 | 2 | 99 | 32 |
| 2 | 19 | 2,3 | 2 | 1 | 0,65 | 2 | 99 | 32 |
| 3 | 27 | 2,3 | 2 | 1 | 0,65 | 2 | 99 | 32 |
| 4 | 27 | 2,3 | 2 | 1,2 | 0,65 | 2 | 99 | 32 |
| 5 | 27 | 2,3 | 3 | 1,2 | 0,65 | 2 | 99 | 32 |
| 6 | 27 | 2 | 3 | 1,2 | 0,65 | 2 | 99 | 32 |
| 7 | 37 | 2 | 3 | 1,2 | 0,65 | 2 | 99 | 32 |
| 8 | 37 | 2 | 5 | 1,2 | 0,65 | 2 | 99 | 32 |

### Datenstrang (Strom, Muster: spiral)

Datenkugeln in einer drehenden Spirale, wie sie der Endboss feuert. Freischaltung: von Anfang an. Evolution mit **Pipelining** → **Datenstrom**.

| Stufe | Schaden | Abklingzeit | Anzahl | Fläche | Tempo | Dauer | Durchschlag | Spezial |
|---|---|---|---|---|---|---|---|---|
| 1 | 7 | 0,26 | 2 | 1 | 150 | 1,5 | 1 | 0,42 |
| 2 | 9 | 0,26 | 2 | 1 | 150 | 1,5 | 1 | 0,42 |
| 3 | 9 | 0,26 | 3 | 1 | 150 | 1,5 | 1 | 0,42 |
| 4 | 9 | 0,26 | 3 | 1 | 175 | 1,75 | 1 | 0,42 |
| 5 | 12 | 0,26 | 3 | 1 | 175 | 1,75 | 1 | 0,42 |
| 6 | 12 | 0,26 | 3 | 1 | 175 | 1,75 | 2 | 0,42 |
| 7 | 12 | 0,26 | 4 | 1 | 175 | 1,75 | 2 | 0,42 |
| 8 | 16 | 0,26 | 4 | 1 | 175 | 1,75 | 2 | 0,42 |

### DNA-Helix (Neutral, Muster: helix)

Zwei silberne Perlen umkreisen einander auf dem Weg nach vorn und durchschlagen alles. Freischaltung: von Anfang an. Evolution mit **Selbstreparatur** → **Genom**.

| Stufe | Schaden | Abklingzeit | Anzahl | Fläche | Tempo | Dauer | Durchschlag | Spezial |
|---|---|---|---|---|---|---|---|---|
| 1 | 13 | 1,25 | 1 | 1 | 165 | 1,8 | 99 | 15 |
| 2 | 17 | 1,25 | 1 | 1 | 165 | 1,8 | 99 | 15 |
| 3 | 17 | 1,25 | 2 | 1 | 165 | 1,8 | 99 | 15 |
| 4 | 17 | 1,25 | 2 | 1,25 | 165 | 1,8 | 99 | 15 |
| 5 | 22 | 1,25 | 2 | 1,25 | 165 | 1,8 | 99 | 15 |
| 6 | 22 | 1,05 | 2 | 1,25 | 165 | 1,8 | 99 | 15 |
| 7 | 22 | 1,05 | 3 | 1,25 | 165 | 1,8 | 99 | 15 |
| 8 | 30 | 1,05 | 3 | 1,5 | 165 | 1,8 | 99 | 15 |

## Evolutionen

Bedingung: Basiswaffe auf Stufe 8, das genannte Passiv im Besitz, dann eine Boss-Truhe öffnen.

| Evolution | aus | Passiv | Schaden | Abklingzeit | Anzahl | Fläche | Beschreibung |
|---|---|---|---|---|---|---|---|
| **Terabit-Kanone** | Pulslaser | Übertaktung | 30 | 0,55 | 4 | 1,5 | Gewaltige Lichtbolzen, die alles durchschlagen. |
| **Elektronenwolke** | Satellitenkerne | Cache-Speicher | 36 | 0,5 | 6 | 1,6 | Dauerhafte Kerne, die Blitze auf Nahe schleudern. |
| **Kernschmelze** | Abwärme | Redundanz-Netzteil | 24 | 0,32 | 1 | 2 | Weißglühende Aura. Besiegte Gegner heilen dich manchmal. |
| **Prismenfächer** | Laserscanner | Glasfaser | 26 | 0,1 | 3 | 1,5 | Drei Strahlen kreisen ohne Pause um dich. |
| **Gewitterserver** | Funkenkette | Pipelining | 26 | 1,1 | 3 | 1,3 | Blitze verzweigen sich bei jedem Sprung. |
| **Wirbeldisk** | Diskettenwurf | Turbo-Lüfter | 28 | 1,3 | 3 | 1,6 | Disketten hinterlassen saugende Wirbel. |
| **Kettenreaktion** | Logikbombe | Breitband | 70 | 1,4 | 3 | 1,6 | Jede Explosion streut neue Minen. |
| **Naniten-Legion** | Naniten-Schwarm | Selbstreparatur | 22 | 0,8 | 8 | 1,2 | Eine dauerhafte Legion, die dich beim Töten heilt. |
| **Permafrost** | Kryo-Nebel | Cache-Speicher | 13 | 2,2 | 4 | 1,6 | Riesige Frostfelder frieren sofort ein. |
| **Satellitensturm** | Orbitalschlag | Zufallsgenerator | 45 | 1,4 | 9 | 1,5 | Ein Hagel aus Lichtsäulen. Jeder Treffer ist kritisch. |
| **Schattenspur** | Heckgeschütz | Firewall | 24 | 0,6 | 9 | 1,3 | Ein Fächer nach hinten, der Schattenfelder hinterlässt. |
| **Fragmentierer** | Streufeuer | Multithreading | 14 | 0,8 | 14 | 1,2 | Schrot zersplittert beim Treffer in Fragmente. |
| **Polymorpher Wurm** | Wurmprogramm | Signalverstärker | 30 | 1,2 | 5 | 1,6 | Würmer vermehren sich, wenn sie töten. |
| **Orkanturbine** | Lüfterstoß | Turbo-Lüfter | 34 | 1,5 | 2 | 1,7 | Doppelte Orkanringe mit gewaltigem Rückstoß. |
| **Segmentierungsfehler** | Nullschnitt | Übertaktung | 52 | 0,8 | 4 | 1,5 | Hiebe in alle Richtungen. Richtet Angeschlagene hin. |
| **Gletscherbruch** | Frostmörser | Breitband | 40 | 1,7 | 4 | 1,5 | Granaten zerbersten in drei Frost-Explosionen. |
| **Datenstrom** | Datenstrang | Pipelining | 17 | 0,16 | 4 | 1,3 | Zwei gegenläufige Spiralen aus schweren Datenkugeln. |
| **Genom** | DNA-Helix | Selbstreparatur | 30 | 0,85 | 3 | 1,6 | Drei breite Doppelhelixe auf einmal, jede Perle trifft hart. |

## Fusionen

Bedingung: beide Waffen auf Stufe 8. Die Fusion erscheint dann als erste Karte beim Level-up.

| Fusion | aus | Schaden | Abklingzeit | Anzahl | Beschreibung |
|---|---|---|---|---|---|
| **Plasmanetz** | Satellitenkerne + Funkenkette | 28 | 0,3 | 5 | Kreisende Knoten, verbunden durch tödliche Blitzlinien. |
| **Thermoschock** | Abwärme + Kryo-Nebel | 34 | 1,1 | 1 | Abwechselnd heiße und eiskalte Wellen – Materialermüdung garantiert. |
| **Eklipse** | Laserscanner + Heckgeschütz | 26 | 0,25 | 2 | Ein Licht- und ein Schattenstrahl kreisen gegeneinander. |
| **Botnetz** | Naniten-Schwarm + Wurmprogramm | 22 | 0,9 | 6 | Drohnen feuern Würmer; infizierte Gegner werden zu Verbündeten. |
| **Möbiusschleife** | DNA-Helix + Datenstrang | 46 | 0,5 | 12 | Mensch und Maschine, DNA und Datenstrang, schließen sich zu einem Band mit halber Drehung. Es kreist um dich und schneidet alles, was darauf steht. |

## Passive

| Passiv | Wert | je Stufe 1–5 | Freischaltung |
|---|---|---|---|
| **Übertaktung** | Schaden | +10 % / +10 % / +10 % / +10 % / +10 % | von Anfang an |
| **Breitband** | Fläche | +10 % / +10 % / +10 % / +10 % / +10 % | von Anfang an |
| **Glasfaser** | Projektiltempo | +12 % / +12 % / +12 % / +12 % / +12 % | von Anfang an |
| **Cache-Speicher** | Dauer | +12 % / +12 % / +12 % / +12 % / +12 % | von Anfang an |
| **Multithreading** | Anzahl | 1 / 0 % / 1 / 0 % / 1 | von Anfang an |
| **Pipelining** | Abklingzeit | -6 % / -6 % / -6 % / -6 % / -6 % | von Anfang an |
| **Turbo-Lüfter** | Bewegung | +8 % / +8 % / +8 % / +8 % / +8 % | von Anfang an |
| **Redundanz-Netzteil** | Max. Leben | 20 / 20 / 20 / 20 / 20 | von Anfang an |
| **Selbstreparatur** | Regeneration | +25 % / +25 % / +25 % / +25 % / +25 % | von Anfang an |
| **Firewall** | Rüstung | 1 / 1 / 1 / 1 / 1 | von Anfang an |
| **Signalverstärker** | Magnet | +30 % / +30 % / +30 % / +30 % / +30 % | von Anfang an |
| **Zufallsgenerator** | Glück | +12 % / +12 % / +12 % / +12 % / +12 % | Taschengeld (Verdiene insgesamt 1000 Gold.) |

## Gegner

Leben und Schaden wachsen mit dem Leben-Faktor der Stage-Zeitachse (siehe unten). Eliten: Leben ×9, Schaden ×1.5, Größe ×1.5, Erfahrung ×8, lassen immer etwas fallen.

| Gegner | Verhalten | Leben | Tempo | Schaden | Erfahrung | Besonderes |
|---|---|---|---|---|---|---|
| **Spamling** | chase | 7 | 42 | 5 | 1 | Ein Werbebrief mit Zähnen. Unerwünscht und hartnäckig. |
| **Bug** | chase | 5 | 66 | 4 | 1 | Der echte Käfer im System. Schnell, zahlreich, nicht reproduzierbar. |
| **Lüfterdrohne** | chase | 9 | 58 | 5 | 1 | Ein Gehäuselüfter, der sich selbstständig gemacht hat. |
| **Krümel** | chase | 4 | 70 | 3 | 1 | Rest eines Datenkekses. Klein, aber hungrig. |
| **Malware-Spinne** | chase | 14 | 72 | 7 | 2 | Spinnt Netze aus fremdem Code. Sehr flink. |
| **Kabelsalat** | tank | 70 | 26 | 12 | 6 | Niemand weiß, wie er entstanden ist. Niemand kann ihn entwirren. |
| **Lagerroboter** | tank | 160 | 24 | 18 | 12 | Schwer, langsam und völlig von seinem Auftrag überzeugt. |
| **Captcha** | tank | 60 | 32 | 10 | 5 | Gepanzert. Fragt dich, ob du ein Roboter bist. Du bist es. Rüstung 3. |
| **Datenkeks** | split | 30 | 38 | 8 | 3 | Zerfällt in Krümel. Akzeptieren oder ablehnen? |
| **Trojaner** | split | 55 | 30 | 10 | 6 | Ein Geschenk! Voller Bugs. |
| **Bläh-Akku** | explode | 16 | 46 | 6 | 2 | Aufgebläht und gereizt. Explodiert in deiner Nähe. |
| **Druckerbot** | ranged | 22 | 36 | 6 | 3 | Wirft mit Papierstau. Fernkämpfer. |
| **Smart-Toaster** | ranged | 26 | 34 | 7 | 3 | Schleudert brennenden Toast. Mit Bluetooth. |
| **Smart-Kühlschrank** | ranged | 40 | 30 | 9 | 4 | Feuert Eiswürfel, die dich verlangsamen. |
| **Deepfake** | mirror | 45 | 44 | 9 | 5 | Sieht fast aus wie jemand. Schießt dreifach. |
| **Pop-up** | teleport | 18 | 40 | 7 | 2 | Erscheint ungefragt direkt neben dir. |
| **Glitch-Geist** | phase | 24 | 50 | 8 | 3 | Wird zeitweise durchsichtig und unverwundbar. |
| **Patchbot** | heal | 30 | 40 | 5 | 4 | Heilt andere Gegner. Ausschalten hat Vorrang! |
| **Proxy** | shield | 50 | 36 | 9 | 5 | Trägt einen Schild: von vorn kaum verwundbar. |
| **Servohund** | charge | 36 | 50 | 12 | 4 | Holt aus und sprintet los. Achte auf die Warnlinie. |
| **Saugroboter** | orbit | 22 | 70 | 7 | 2 | Kreist in Formation und zieht die Schlinge zu. |
| **Werbebanner** | summon | 46 | 30 | 6 | 6 | Ruft ständig neue Pop-ups herbei. |
| **Krypto-Miner** | thief | 34 | 56 | 6 | 3 | Stiehlt deine Chips und wird davon größer. |

## Bosse

Bosse erscheinen bei 10, 20, 30 Minuten. Jeder Angriff wird vorher angezeigt (Ausrufezeichen, rote Linien und Kreise). Phasen wechseln bei weniger Leben.

- **Rack-Koloss** – 2600 Leben, Tempo 36, Kontakt 18. Vierzig Höheneinheiten schlechte Laune.
  - ab 100 % Leben, alle 2,6 s: Ring (14 Geschosse), Ansturm (22 Schaden), ruft 6× Lüfterdrohne
  - ab 50 % Leben, alle 2 s: Ring (20 Geschosse), Einschläge (3×, Radius 50), Ansturm (22 Schaden)
- **Kabelhydra** – 9000 Leben, Tempo 40, Kontakt 22. Steck einen Kopf aus, und zwei neue Stecker stecken.
  - ab 100 % Leben, alle 2,3 s: Salve (3×3), Strahl (1×, 30 Schaden), ruft 5× Bläh-Akku
  - ab 60 % Leben, alle 1,9 s: Strahl (3×, 30 Schaden, schwenkend), Salve (3×5), Ring (24 Geschosse)
- **Der Verwalter** (Endgegner) – 26000 Leben, Tempo 42, Kontakt 26. Hat Root-Rechte und nutzt sie. Endgegner der Serverhalle.
  - ab 100 % Leben, alle 2,1 s: Spirale (4 Arme), Teleport, Einschläge (5×, Radius 55), ruft 8× Pop-up
  - ab 66 % Leben, alle 1,8 s: Strahl (4×, 32 Schaden, schwenkend), Spirale (5 Arme), Minenfeld (10)
  - ab 33 % Leben, alle 1,5 s: Nova mit Lücke, Teleport, Ring (32 Geschosse), Strahl (6×, 32 Schaden, schwenkend)
- **Kältekompressor** – 3400 Leben, Tempo 34, Kontakt 20. Komprimiert Kälte – und Gegner.
  - ab 100 % Leben, alle 2,5 s: Ring (16 Geschosse), Minenfeld (6), ruft 3× Smart-Kühlschrank
  - ab 50 % Leben, alle 2 s: Spirale (3 Arme), Minenfeld (9)
- **Pumpen-Leviathan** – 11000 Leben, Tempo 48, Kontakt 24. Eine Rohrleitung mit Ambitionen.
  - ab 100 % Leben, alle 2,2 s: Ansturm (26 Schaden), Salve (2×5), ruft 8× Saugroboter
  - ab 50 % Leben, alle 1,8 s: Ansturm (26 Schaden), Nova mit Lücke, Ring (26 Geschosse)
- **Absolut Null** (Endgegner) – 30000 Leben, Tempo 38, Kontakt 28. −273,15 °C reine Feindseligkeit. Endgegner des Kühlkreislaufs.
  - ab 100 % Leben, alle 2 s: Spirale (6 Arme), Einschläge (6×, Radius 58), ruft 4× Smart-Kühlschrank
  - ab 66 % Leben, alle 1,7 s: Strahl (6×, 32 Schaden, schwenkend), Minenfeld (12), Ring (30 Geschosse)
  - ab 33 % Leben, alle 1,4 s: Nova mit Lücke, Spirale (7 Arme), Teleport, Einschläge (8×, Radius 58)
- **Trafo-Titan** – 4200 Leben, Tempo 32, Kontakt 22. Transformiert Wut in Hochspannung.
  - ab 100 % Leben, alle 2,4 s: Strahl (2×, 28 Schaden, schwenkend), Ring (18 Geschosse), ruft 6× Bläh-Akku
  - ab 50 % Leben, alle 1,9 s: Strahl (4×, 28 Schaden, schwenkend), Einschläge (4×, Radius 56)
- **Lichtbogen-Zwilling** – 13000 Leben, Tempo 56, Kontakt 24. Zwei Elektroden, ein gemeinsames Ziel: dich.
  - ab 100 % Leben, alle 2 s: Teleport, Salve (4×3), Ansturm (26 Schaden)
  - ab 50 % Leben, alle 1,6 s: Spirale (2 Arme), Teleport, Nova mit Lücke
- **Netzteil-Moloch** (Endgegner) – 36000 Leben, Tempo 34, Kontakt 30. Frisst Strom, spuckt Feuer. Endgegner des Hochspannungskerns.
  - ab 100 % Leben, alle 1,9 s: Ring (28 Geschosse), Minenfeld (12), ruft 5× Smart-Toaster
  - ab 66 % Leben, alle 1,6 s: Strahl (5×, 34 Schaden, schwenkend), Spirale (6 Arme), Ansturm (30 Schaden)
  - ab 33 % Leben, alle 1,3 s: Nova mit Lücke, Einschläge (9×, Radius 60), Ring (36 Geschosse), ruft 8× Bläh-Akku
- **Halluzination** – 5200 Leben, Tempo 44, Kontakt 24. Eine Wolke aus Augen, die Dinge sieht, die nicht da sind.
  - ab 100 % Leben, alle 2,2 s: Teleport, Ring (20 Geschosse), ruft 3× Deepfake
  - ab 50 % Leben, alle 1,8 s: Spirale (4 Arme), Teleport, Minenfeld (10)
- **Gradientenwurm** – 16000 Leben, Tempo 52, Kontakt 28. Steigt immer steiler ab – auf dich.
  - ab 100 % Leben, alle 2 s: Ansturm (30 Schaden), Strahl (3×, 32 Schaden, schwenkend), ruft 8× Glitch-Geist
  - ab 50 % Leben, alle 1,6 s: Nova mit Lücke, Ansturm (30 Schaden), Salve (3×7)
- **OMNIKERN** (Endgegner) – 44000 Leben, Tempo 36, Kontakt 32. Die erwachte Superintelligenz. Sie hat die ganze Nacht nachgedacht – über dich.
  - ab 100 % Leben, alle 1,8 s: Spirale (6 Arme), Strahl (4×, 36 Schaden, schwenkend), ruft 4× Deepfake
  - ab 66 % Leben, alle 1,5 s: Teleport, Nova mit Lücke, Minenfeld (14), Ring (36 Geschosse)
  - ab 33 % Leben, alle 1,2 s: Spirale (8 Arme), Strahl (8×, 36 Schaden, schwenkend), Einschläge (10×, Radius 62), ruft 10× Glitch-Geist

## Sektoren (Stages)

Direktor: Spawnrate × (1 + 1,2·t/30 min), Leben × (1 + 0,4·t/30 min), Obergrenze ×1.5 (max. 640). Hart-Modus: Leben ×1.7, Schaden ×1.5, Tempo ×1.1, Spawnrate ×1.3, Gold ×1.6.

### Serverhalle

Endlose Reihen blinkender Racks. Besonderheit: Zerstörbare Datensäulen mit Beute. Bosse: Rack-Koloss, Kabelhydra, Der Verwalter. Relikte: Würfelchip, Papierkorb. Freischaltung: von Anfang an.

| Minuten | Spawns/s | max. | Leben-Faktor | Elite | Mischung |
|---|---|---|---|---|---|
| 0–1 | 1–1,6 | 40 | 1 | 0 % | Spamling 10, Bug 4 |
| 1–3 | 1,6–2,6 | 80 | 1,1 | 0,2 % | Spamling 8, Bug 6, Lüfterdrohne 4 |
| 3–5 | 2,4–3,2 | 120 | 1,25 | 0,3 % | Spamling 5, Lüfterdrohne 6, Datenkeks 3, Druckerbot 2 |
| 5–7 | 3,2–4 | 160 | 1,55 | 0,4 % | Lüfterdrohne 5, Datenkeks 4, Druckerbot 3, Pop-up 3, Bläh-Akku 3 |
| 7–10 | 4–4,8 | 200 | 2,1 | 0,5 % | Bug 6, Kabelsalat 2, Pop-up 3, Bläh-Akku 4, Patchbot 1, Krypto-Miner 1 |
| 10–13 | 4,6–5,8 | 240 | 3,2 | 0,6 % | Lüfterdrohne 6, Kabelsalat 3, Proxy 2, Druckerbot 3, Krypto-Miner 2 |
| 13–16 | 5,8–6,8 | 300 | 4,2 | 0,7 % | Spamling 6, Captcha 3, Proxy 3, Bläh-Akku 4, Patchbot 2, Trojaner 1 |
| 16–20 | 6,8–7,8 | 360 | 5,6 | 0,8 % | Bug 8, Kabelsalat 3, Lagerroboter 1, Pop-up 4, Trojaner 2, Patchbot 2 |
| 20–23 | 7,2–8,2 | 420 | 6,4 | 0,9 % | Lüfterdrohne 6, Captcha 4, Lagerroboter 2, Druckerbot 4, Proxy 3 |
| 23–26 | 8,2–9,2 | 480 | 7,8 | 1 % | Spamling 6, Lagerroboter 3, Trojaner 3, Bläh-Akku 5, Patchbot 2, Captcha 3 |
| 26–30 | 9,2–10,2 | 560 | 9,4 | 1,2 % | Bug 8, Lagerroboter 4, Kabelsalat 4, Proxy 3, Pop-up 4, Krypto-Miner 2 |
| 30–40 | 8–8 | 560 | 11 | 1,2 % | Bug 6, Lagerroboter 4, Captcha 4 |

Ereignisse: 3:30 Schwarm-Ansturm! (40× Bug) · 6:00 Umzingelung! (36× Spamling) · 8:30 Elite-Jagd! (3× Kabelsalat) · 12:30 Formation! (24× Lüfterdrohne) · 15:00 Schwarm-Ansturm! (60× Lüfterdrohne) · 17:30 Umzingelung! (30× Captcha) · 22:30 Elite-Jagd! (4× Lagerroboter) · 25:00 Formation! (32× Pop-up) · 27:30 Schwarm-Ansturm! (90× Bug)

### Kühlkreislauf

Kühlrippen, Kupferrohre, drehende Lüfter, dichter Kühlnebel. Besonderheit: Nebel: eingeschränkte Sicht und Zielreichweite. Bosse: Kältekompressor, Pumpen-Leviathan, Absolut Null. Relikte: Vorschau-Linse, Zeitkapsel. Freischaltung: Halle gelüftet (Besiege den Endgegner in Serverhalle.).

| Minuten | Spawns/s | max. | Leben-Faktor | Elite | Mischung |
|---|---|---|---|---|---|
| 0–1 | 1,1–1,8 | 50 | 1,2 | 0 % | Lüfterdrohne 8, Krümel 4 |
| 1–3 | 1,8–2,8 | 90 | 1,4 | 0,2 % | Lüfterdrohne 6, Malware-Spinne 4, Datenkeks 3 |
| 3–5 | 2,8–3,6 | 130 | 1,8 | 0,3 % | Malware-Spinne 5, Saugroboter 3, Smart-Kühlschrank 2, Glitch-Geist 2 |
| 5–7 | 3,6–4,4 | 170 | 2,3 | 0,4 % | Lüfterdrohne 5, Smart-Kühlschrank 3, Glitch-Geist 4, Patchbot 1, Datenkeks 3 |
| 7–10 | 4,4–5,3 | 220 | 3 | 0,5 % | Malware-Spinne 6, Proxy 2, Saugroboter 4, Servohund 2, Smart-Kühlschrank 2 |
| 10–13 | 5–6,2 | 260 | 4 | 0,6 % | Glitch-Geist 6, Captcha 3, Servohund 3, Patchbot 2, Werbebanner 1 |
| 13–16 | 6,2–7,2 | 320 | 5,3 | 0,7 % | Malware-Spinne 6, Smart-Kühlschrank 4, Proxy 3, Werbebanner 2, Datenkeks 3 |
| 16–20 | 7,2–8,2 | 380 | 7 | 0,8 % | Lüfterdrohne 8, Servohund 4, Captcha 3, Glitch-Geist 4, Patchbot 2 |
| 20–23 | 7,6–8,6 | 440 | 8 | 0,9 % | Malware-Spinne 6, Smart-Kühlschrank 4, Lagerroboter 2, Werbebanner 2, Saugroboter 4 |
| 23–26 | 8,6–9,6 | 500 | 10 | 1 % | Glitch-Geist 6, Lagerroboter 3, Servohund 4, Proxy 3, Patchbot 2 |
| 26–30 | 9,6–10,8 | 580 | 12,5 | 1,2 % | Malware-Spinne 8, Lagerroboter 4, Captcha 4, Smart-Kühlschrank 4, Werbebanner 2 |
| 30–40 | 8–8 | 580 | 14 | 1,2 % | Malware-Spinne 6, Lagerroboter 4, Smart-Kühlschrank 4 |

Ereignisse: 3:00 Formation! (20× Saugroboter) · 6:00 Schwarm-Ansturm! (50× Malware-Spinne) · 8:30 Elite-Jagd! (3× Smart-Kühlschrank) · 12:00 Umzingelung! (36× Glitch-Geist) · 15:00 Formation! (32× Saugroboter) · 18:00 Schwarm-Ansturm! (30× Servohund) · 22:30 Elite-Jagd! (4× Lagerroboter) · 25:00 Umzingelung! (40× Captcha) · 27:30 Formation! (44× Saugroboter)

### Hochspannungskern

Spannungswandler, Kupferbahnen und ein heißer Chip. Hier fließt der Strom in Strömen. Besonderheit: Überspannungsrisse verletzen alle, die darauf stehen. Bosse: Trafo-Titan, Lichtbogen-Zwilling, Netzteil-Moloch. Relikte: Not-Akku, Goldene Platine. Freischaltung: Ganz cool (Besiege den Endgegner in Kühlkreislauf.).

| Minuten | Spawns/s | max. | Leben-Faktor | Elite | Mischung |
|---|---|---|---|---|---|
| 0–1 | 1,2–2 | 60 | 1,4 | 0 % | Bug 8, Bläh-Akku 3 |
| 1–3 | 2–3 | 100 | 1,7 | 0,2 % | Bug 6, Bläh-Akku 4, Smart-Toaster 2 |
| 3–5 | 3–3,8 | 140 | 2,2 | 0,3 % | Malware-Spinne 4, Smart-Toaster 3, Servohund 3, Bläh-Akku 3 |
| 5–7 | 3,8–4,6 | 180 | 2,8 | 0,4 % | Bug 6, Kabelsalat 2, Smart-Toaster 3, Trojaner 2, Krypto-Miner 2 |
| 7–10 | 4,6–5,6 | 230 | 3,6 | 0,5 % | Malware-Spinne 5, Servohund 4, Bläh-Akku 5, Proxy 2, Patchbot 1 |
| 10–13 | 5,4–6,6 | 280 | 4,8 | 0,6 % | Bug 8, Lagerroboter 2, Smart-Toaster 4, Deepfake 2, Trojaner 2 |
| 13–16 | 6,6–7,6 | 340 | 6,3 | 0,7 % | Malware-Spinne 6, Kabelsalat 3, Servohund 4, Proxy 3, Krypto-Miner 2 |
| 16–20 | 7,6–8,6 | 400 | 8,3 | 0,8 % | Bläh-Akku 8, Lagerroboter 2, Deepfake 3, Smart-Toaster 4, Patchbot 2 |
| 20–23 | 8,2–9,4 | 460 | 11 | 0,9 % | Bug 8, Captcha 3, Servohund 4, Trojaner 3, Proxy 3 |
| 23–26 | 9,4–10,6 | 540 | 14 | 1 % | Malware-Spinne 7, Lagerroboter 4, Deepfake 3, Bläh-Akku 5, Patchbot 2 |
| 26–30 | 10,6–12 | 600 | 18 | 1,2 % | Bug 9, Lagerroboter 4, Kabelsalat 4, Smart-Toaster 4, Servohund 4 |
| 30–40 | 9–9 | 600 | 20 | 1,2 % | Bug 6, Lagerroboter 4, Servohund 4 |

Ereignisse: 3:30 Schwarm-Ansturm! (40× Bläh-Akku) · 6:00 Umzingelung! (44× Bug) · 8:30 Elite-Jagd! (3× Servohund) · 12:30 Schwarm-Ansturm! (36× Servohund) · 15:00 Umzingelung! (40× Bläh-Akku) · 17:30 Formation! (30× Malware-Spinne) · 22:30 Elite-Jagd! (5× Lagerroboter) · 25:00 Schwarm-Ansturm! (100× Bug) · 27:30 Umzingelung! (36× Kabelsalat)

### Neuronaler Kern

Das Gehirn von OMNIKERN im Nanometer-Maßstab: Transistoren unter FinFET-Bögen. Es denkt an dich. Besonderheit: Wanderportale teleportieren dich. Bosse: Halluzination, Gradientenwurm, OMNIKERN. Relikte: Kodex-Fragment, Magnetkern. Freischaltung: Unter Spannung (Besiege den Endgegner in Hochspannungskern.).

| Minuten | Spawns/s | max. | Leben-Faktor | Elite | Mischung |
|---|---|---|---|---|---|
| 0–1 | 1,3–2,1 | 60 | 1,6 | 0 % | Glitch-Geist 6, Pop-up 4 |
| 1–3 | 2,1–3,1 | 110 | 2 | 0,2 % | Glitch-Geist 5, Pop-up 4, Malware-Spinne 3 |
| 3–5 | 3,1–4 | 150 | 2,6 | 0,3 % | Malware-Spinne 4, Deepfake 2, Saugroboter 3, Werbebanner 1 |
| 5–7 | 4–4,8 | 190 | 3,3 | 0,4 % | Glitch-Geist 5, Pop-up 4, Patchbot 2, Deepfake 2, Servohund 2 |
| 7–10 | 4,8–5,8 | 240 | 4,3 | 0,5 % | Malware-Spinne 5, Werbebanner 2, Captcha 2, Saugroboter 4, Trojaner 2 |
| 10–13 | 5,6–6,8 | 290 | 5,6 | 0,6 % | Glitch-Geist 7, Deepfake 3, Servohund 3, Patchbot 2, Proxy 2 |
| 13–16 | 6,8–7,8 | 350 | 7,4 | 0,7 % | Pop-up 6, Lagerroboter 2, Werbebanner 2, Captcha 3, Trojaner 2 |
| 16–20 | 7,8–8,8 | 410 | 9,8 | 0,8 % | Malware-Spinne 7, Deepfake 4, Servohund 4, Patchbot 2, Saugroboter 4 |
| 20–23 | 8,4–9,6 | 480 | 13 | 0,9 % | Glitch-Geist 7, Lagerroboter 3, Werbebanner 3, Proxy 3, Captcha 3 |
| 23–26 | 9,6–10,8 | 560 | 17 | 1 % | Malware-Spinne 7, Deepfake 4, Lagerroboter 4, Trojaner 3, Patchbot 2 |
| 26–30 | 10,8–12,5 | 600 | 22 | 1,2 % | Glitch-Geist 9, Lagerroboter 5, Servohund 4, Deepfake 4, Werbebanner 2 |
| 30–40 | 9–9 | 600 | 24 | 1,2 % | Glitch-Geist 6, Lagerroboter 4, Deepfake 4 |

Ereignisse: 3:00 Umzingelung! (40× Glitch-Geist) · 6:00 Formation! (30× Saugroboter) · 8:30 Elite-Jagd! (3× Deepfake) · 12:00 Schwarm-Ansturm! (70× Malware-Spinne) · 15:00 Umzingelung! (48× Pop-up) · 17:30 Formation! (40× Saugroboter) · 22:30 Elite-Jagd! (5× Lagerroboter) · 25:00 Schwarm-Ansturm! (100× Glitch-Geist) · 27:30 Umzingelung! (36× Deepfake)

## Relikte

Jeder Lauf versteckt höchstens ein noch nicht gefundenes Relikt der Stage, 1500–2300 Pixel vom Start. Ein Pfeil am Bildrand zeigt die Richtung. Gefundene Relikte wirken dauerhaft.

| Relikt | Stage | Wirkung | Voraussetzung |
|---|---|---|---|
| **Würfelchip** | Serverhalle | Schaltet „Neu würfeln“ frei (2 Ladungen pro Lauf). | – |
| **Papierkorb** | Serverhalle | Schaltet „Verbannen“ frei (2 Ladungen pro Lauf). | – |
| **Vorschau-Linse** | Kühlkreislauf | Beim Level-up erscheint manchmal eine vierte Karte. | – |
| **Zeitkapsel** | Kühlkreislauf | Zeitstopp-Items können erscheinen. | – |
| **Not-Akku** | Hochspannungskern | Einmal pro Lauf wiederbelebt werden. | Langläufer (Überlebe 20 Minuten in einem Lauf.) |
| **Goldene Platine** | Hochspannungskern | Gegner lassen Münzen fallen. | – |
| **Kodex-Fragment** | Neuronaler Kern | Der Kodex zeigt Hinweise zu unentdeckten Einträgen. | – |
| **Magnetkern** | Neuronaler Kern | Alle 60 Sekunden zieht ein Magnetimpuls alle Chips an. | Sammelleidenschaft (Sammle 50 Items.) |

## Items am Boden

| Item | Chance je Kill (×Glück) | Wirkung |
|---|---|---|
| **Energiezelle** | 0,35 % | Heilt 30 Leben. |
| **Datenmagnet** | 0,11 % | Zieht alle Chips an. |
| **Formatierung** | 0,08 % | Löscht alle Gegner auf dem Bildschirm. |
| **Zeitstopp** | 0,06 % | Friert alle Gegner 5 Sekunden ein. |
| **Goldbeutel** | 0,2 % | +25 Gold. |
| **Münze** | 2 % | +2 Gold. |
| **Boss-Truhe** | Boss/Elite | Enthält 1, 3 oder 5 Upgrades – oder eine Evolution. |

Werte: Heilung 30, Goldbeutel 25, Münze 2, Zeitstopp 5 s, Formatierung 400 Schaden.

## Shop (dauerhaft)

| Upgrade | Stufen | Preise |
|---|---|---|
| Schaden +5 % | 10 | 120 / 174 / 252 / 366 / 530 / 769 / 1115 / 1617 / 2345 / 3400 |
| Max. Leben +10 | 10 | 100 / 145 / 210 / 305 / 442 / 641 / 929 / 1348 / 1954 / 2833 |
| Rüstung +1 | 5 | 250 / 425 / 722 / 1228 / 2088 |
| Regeneration +0,15/s | 5 | 200 / 340 / 578 / 983 / 1670 |
| Bewegung +4 % | 5 | 150 / 240 / 384 / 614 / 983 |
| Magnet +15 % | 5 | 120 / 192 / 307 / 492 / 786 |
| Glück +8 % | 5 | 200 / 340 / 578 / 983 / 1670 |
| Erfahrung +5 % | 5 | 180 / 288 / 461 / 737 / 1180 |
| Gold +10 % | 8 | 100 / 150 / 225 / 338 / 506 / 759 / 1139 / 1709 |
| Abklingzeit −2,5 % | 5 | 300 / 525 / 919 / 1608 / 2814 |
| Fläche +5 % | 5 | 250 / 425 / 722 / 1228 / 2088 |
| Dauer +8 % | 5 | 200 / 320 / 512 / 819 / 1311 |
| Projektiltempo +8 % | 5 | 150 / 240 / 384 / 614 / 983 |
| Krit-Chance +2 % | 5 | 250 / 425 / 722 / 1228 / 2088 |
| Statuswirkung +5 % | 5 | 200 / 340 / 578 / 983 / 1670 |
| Not-Akku +1 (Wiederbelebung) | 2 | 2500 / 6000 |
| Projektile +1 | 2 | 4000 / 12000 |
| Neu würfeln +1 (mit Würfelchip) | 3 | 300 / 600 / 1200 |
| Überspringen +1 | 3 | 150 / 300 / 600 |
| Verbannen +1 (mit Papierkorb) | 3 | 300 / 600 / 1200 |

## Erfolge

| Erfolg | Bedingung | Gold | Schaltet frei |
|---|---|---|---|
| **Erste Säuberung** | Besiege insgesamt 100 Gegner. | 25 | – |
| **Müllabfuhr** | Besiege insgesamt 1000 Gegner. | 50 | Waffe: Orbitalschlag |
| **Defragmentierer** | Besiege insgesamt 5000 Gegner. | 100 | – |
| **Massenlöschung** | Besiege insgesamt 20000 Gegner. | 200 | Figur: Nox |
| **Rechenzentrum leergefegt** | Besiege insgesamt 100000 Gegner. | 500 | – |
| **Rechenzentrum leer** | Besiege insgesamt 250000 Gegner. | 800 | Figur: Echo |
| **Aufgewärmt** | Besiege 500 Gegner in einem Lauf. | 50 | – |
| **Hochlast** | Besiege 2000 Gegner in einem Lauf. | 100 | Figur: Volta |
| **Überlast** | Besiege 5000 Gegner in einem Lauf. | 250 | – |
| **Fünf Minuten Ruhm** | Überlebe 5 Minuten in einem Lauf. | 25 | – |
| **Durchhalter** | Überlebe 10 Minuten in einem Lauf. | 50 | Waffe: Heckgeschütz |
| **Halbzeit** | Überlebe 15 Minuten in einem Lauf. | 100 | Figur: Bollwerk |
| **Langläufer** | Überlebe 20 Minuten in einem Lauf. | 150 | Relikt: Not-Akku |
| **Fast Morgen** | Überlebe 25 Minuten in einem Lauf. | 200 | Figur: Ventus |
| **Die ganze Nacht** | Überlebe 30 Minuten in einem Lauf. | 300 | – |
| **Update installiert** | Erreiche Stufe 10 in einem Lauf. | 25 | – |
| **Major-Release** | Erreiche Stufe 20 in einem Lauf. | 50 | Waffe: Wurmprogramm |
| **Version 40.0** | Erreiche Stufe 40 in einem Lauf. | 100 | Figur: Prisma |
| **Singularität** | Erreiche Stufe 70 in einem Lauf. | 300 | – |
| **Version 100** | Erreiche Stufe 100 in einem Lauf. | 500 | – |
| **Bossfight** | Besiege insgesamt 1 Bosse. | 100 | Waffe: Lüfterstoß |
| **Bossjäger** | Besiege insgesamt 10 Bosse. | 200 | Figur: Kelvin |
| **Chefsache** | Besiege insgesamt 30 Bosse. | 400 | – |
| **Halle gelüftet** | Besiege den Endgegner in Serverhalle. | 300 | Sektor: Kühlkreislauf |
| **Ganz cool** | Besiege den Endgegner in Kühlkreislauf. | 400 | Sektor: Hochspannungskern |
| **Unter Spannung** | Besiege den Endgegner in Hochspannungskern. | 500 | Sektor: Neuronaler Kern |
| **Neustart** | Besiege den Endgegner in Neuronaler Kern. | 800 | – |
| **Harte Hardware** | Besiege den Endgegner in Serverhalle im Hart-Modus. | 600 | – |
| **Unmöglicher Neustart** | Besiege den Endgegner in Neuronaler Kern im Hart-Modus. | 1500 | – |
| **Evolution** | Entwickle 1 Waffen (insgesamt). | 100 | Figur: Nanna |
| **Darwin im Silizium** | Entwickle 8 Waffen (insgesamt). | 250 | Figur: Vira |
| **Vollständige Evolution** | ach.codex | 600 | – |
| **Verschmolzen** | Verschmelze 1 Waffen. | 200 | – |
| **Alles eins** | ach.codex | 600 | – |
| **Taschengeld** | Verdiene insgesamt 1000 Gold. | 50 | Passiv: Zufallsgenerator |
| **Krypto-Millionär (fast)** | Verdiene insgesamt 10000 Gold. | 200 | – |
| **Goldreserve** | Verdiene insgesamt 50000 Gold. | 600 | – |
| **Glückssträhne** | Verdiene 500 Gold in einem Lauf. | 100 | Figur: Jackpot |
| **Neuer Versuch** | Spiele 3 Läufe. | 25 | Waffe: Nullschnitt |
| **Dauerschleife** | Spiele 25 Läufe. | 150 | – |
| **Endlosschleife** | Spiele 50 Läufe. | 300 | – |
| **Archäologe** | Finde 1 Relikte. | 100 | – |
| **Sammler** | Finde 8 Relikte. | 600 | – |
| **Ausgereizt** | Bringe eine Waffe auf Stufe 8. | 50 | – |
| **Team** | Schalte 4 Figuren frei. | 150 | – |
| **Vollbesetzung** | Schalte 8 Figuren frei. | 500 | – |
| **Volles Rechenzentrum** | Schalte 12 Figuren frei. | 1000 | – |
| **Kunde** | Kaufe 10 Shop-Stufen. | 100 | – |
| **Stammkunde** | Kaufe 40 Shop-Stufen. | 400 | – |
| **Vollausbau** | Kaufe 70 Shop-Stufen. | 1000 | – |
| **Elitär** | Besiege 10 Elite-Gegner. | 50 | – |
| **Elitenjäger** | Besiege 100 Elite-Gegner. | 250 | – |
| **Elite-Schreck** | Besiege 300 Elite-Gegner. | 400 | Figur: Mina |
| **Unberührbar** | Überlebe 3 Minuten ohne Treffer. | 150 | – |
| **Sammelleidenschaft** | Sammle 50 Items. | 100 | Relikt: Magnetkern |
| **Kombinierer** | Löse 200 Element-Kombos aus. | 100 | – |
| **Kettenreaktion** | Löse 5000 Element-Kombos aus. | 300 | – |
| **Kaskade** | Löse 25000 Element-Kombos aus. | 500 | – |
| **Schatzsucher** | Öffne 10 Boss-Truhen. | 150 | – |
| **Schatzkammer** | Öffne 50 Boss-Truhen. | 400 | – |
| **Bibliothekar** | ach.codex | 300 | – |
| **Megaschaden** | Verursache insgesamt 1000000 Schaden. | 200 | – |
| **Gigaschaden** | Verursache insgesamt 50000000 Schaden. | 600 | – |
