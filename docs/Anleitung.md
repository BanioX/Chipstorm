# Chipstorm – Spielanleitung

**Deutsch** · [English](Manual.md)

🎬 **Trailer:** [Deutsch](../media/chipstorm-trailer-de.mp4) · [English](../media/chipstorm-trailer-en.mp4)

![Titel](img/manual-title-de.png)

## Worum geht es?

Im Supercomputer ist die KI **OMNIKERN** erwacht und hetzt alle Geräte auf dich. Du bist ein kleines Schutzprogramm und musst eine **Rechennacht von 30 Minuten** überstehen, bis der Neustart kommt.

Du steuerst nur die Bewegung. Deine Waffen feuern von selbst. Besiegte Gegner lassen **Chips** fallen. Mit ihnen steigst du auf und wirst Stufe um Stufe stärker.

## Spiel starten

| Gerät | So geht's |
|---|---|
| Browser | https://chipstorm.hyseni-alban.workers.dev öffnen. Läuft auch offline, sobald die Seite einmal geladen war. |
| iPhone / iPad | In Safari öffnen → Teilen → **Zum Home-Bildschirm**. Danach startet Chipstorm wie eine App, im Vollbild. |
| Android | In Chrome öffnen → Menü (⋮) → **App installieren** bzw. **Zum Startbildschirm hinzufügen**. |
| Windows | `Chipstorm-…-win-portable.exe` starten. Keine Installation nötig. Windows warnt beim ersten Start, weil die Datei nicht signiert ist: „Weitere Informationen“ → „Trotzdem ausführen“. |
| Linux | `chmod +x Chipstorm-…-linux-x86_64.AppImage`, dann starten. |

Die Sprache stellst du direkt auf dem Titelbild oben links um (**DE / EN**).

## Steuerung

| | Tastatur | Gamepad | Touch |
|---|---|---|---|
| Bewegen | WASD / Pfeiltasten | linker Stick | Daumen irgendwo hinlegen und ziehen |
| Bestätigen | Enter / Leertaste | A | tippen |
| Zurück | Esc | B | Zurück-Knopf |
| Pause | Esc / P | Start | Knopf oben rechts |
| FPS-Anzeige | F3 | Select | Schalter in der Pause |

Tasten kannst du in den Einstellungen neu belegen. Das Spiel erkennt selbst, ob du mit Tastatur, Gamepad oder Touch spielst.

## Ein Lauf, Schritt für Schritt

### 1. Programm und Sektor wählen

![Figurenwahl](img/manual-chars-de.png)

Jedes **Programm** (jede Figur) hat eine eigene Startwaffe, eigene Werte und einen Bonus, der mit der Stufe wächst. Am Anfang ist nur **Bit** frei, die anderen elf schaltest du über Erfolge oder mit Gold frei. Danach wählst du den **Sektor**: Es gibt vier, jeder mit eigenem Boden und eigener Besonderheit:

- **Serverhalle:** Reihen von Racks mit blinkenden LEDs, Daten laufen durch die Kabeltrassen.
- **Kühlkreislauf:** Kühlrippen, Kupferrohre und drehende Lüfter im Nebel.
- **Hochspannungskern:** eine Platine mit Spannungswandlern, Stromschienen und einem Chip, dazu Überspannungsrisse.
- **Neuronaler Kern:** die Chipfläche im Nanometer-Maßstab, Transistoren unter FinFET-Bögen, dazu wandernde Portale.

### 2. Überleben und sammeln

![Im Spiel](img/manual-run-de.png)

- Bleib in Bewegung. Gegner kommen von allen Seiten, und mit der Zeit werden es mehr und zähere.
- Sammle die **Chips**: grün, blau und violett, je wertvoller, desto mehr Erfahrung.
- Jeder Chip füllt nebenbei die **Fertigung** (Leiste links oben): Ist sie voll, entsteht ein **Superchip**, aus drei Superchips eine **Grafikkarte**. Im Sektor tauchen leere **Racks und PCs** auf, ein türkiser Pfeil am Bildrand zeigt hin. Stell dich kurz darauf, dann wird eingebaut: Der Rechenknoten schießt ab jetzt selbst auf Gegner in der Nähe, eine Grafikkarte stärker und mit drei Schüssen, und sie gibt dir dauerhaft etwas Kraft.
- Am Boden liegen **Gegenstände**: Heilung, Magnet (zieht alle Chips an), Formatierung (räumt den Bildschirm), Zeitstopp und mehr.
- **Eliten** leuchten, halten viel aus und lassen immer etwas fallen.
- Ein Pfeil am Bildrand zeigt zum versteckten **Relikt** des Sektors. Relikte wirken dauerhaft in allen späteren Läufen.

### 3. Aufsteigen

![Level-up](img/manual-levelup-de.png)

Bei jedem Stufenaufstieg hält das Spiel an. Du wählst eine von drei Karten:

- eine **neue Waffe** (höchstens 6, jede bis Stufe 8),
- ein **Passiv** (höchstens 6, jedes bis Stufe 5), zum Beispiel mehr Schaden, mehr Leben oder ein größerer Magnet,
- oder eine **Stufe mehr** für etwas, das du schon hast.

Gefällt dir keine Karte, kannst du **überspringen**. Mit den passenden Relikten kannst du außerdem **neu würfeln** und **verbannen**.

### 4. Specials: Evolutionen und Fusionen

- **Evolution:** Bring eine Waffe auf Stufe 8, besitze ihr passendes Passiv und öffne dann eine Truhe. Die Waffe wird zu ihrer viel stärkeren Evolution. Es gibt 18 davon.
- **Fusion:** Bring zwei bestimmte Waffen beide auf Stufe 8. Beim nächsten Level-up erscheint die Fusion als erste Karte. Es gibt 5 Fusionen. Die stärkste ist die **Möbiusschleife** aus Datenstrang und DNA-Helix: ein verdrehtes Band aus Kugeln, das sich um dich dreht und alles darin trifft.
- Welche Paare zusammengehören, steht im [Wiki unter Evolutionen und Fusionen](../wiki/Evolutionen-und-Fusionen.md) und im Spiel im **Kodex**.

### 5. Bosse

Bei Minute **10, 20 und 30** erscheint ein Boss. Bosse zeigen jeden Angriff kurz vorher an: Rote Flächen und Linien sind gefährlich, also raus da. Jeder Boss lässt eine **Boss-Truhe** mit 1, 3 oder selten 5 Belohnungen fallen. Besiegst du den dritten Boss, hast du die Rechennacht überstanden.

Nach dem ersten und zweiten Boss fährt ein **Lift** an die Stelle, an der der Boss fiel (gelber Pfeil am Bildrand). Stell dich hinein, dann hält das Spiel an: Du siehst deinen Build, welche Evolutionen und Fusionen bald möglich sind und was als Nächstes fehlt, dazu den Stand der Fertigung. Wähl eine von drei **Wartungen** (Reparatur, Neu kalibrieren, Fertigungsschub, Übertakten, Kehrbesen) und fahr eine Etage tiefer. Die Gegner bleiben oben. Unten ziehen sich **Kabelschächte** durch den Boden: Darin bist du langsamer, über die **Gitterbrücken** kommst du ohne Bremse hinüber. Der Lift wartet nicht ewig.

### 6. Pause

![Pause](img/manual-pause-de.png)

Die Pause zeigt deinen Build, also alle Waffen, Passive und Relikte, dazu alle Werte. Hier regelst du auch Musik und Effekte und schaltest die **FPS-Anzeige** an oder aus.

## Nach dem Lauf: dauerhaft stärker werden

- **Gold** bekommst du in jedem Lauf, auch wenn du verlierst. Im **Shop** kaufst du damit dauerhafte Verbesserungen (über 100 Stufen in 20 Werten) und neue Programme.
- Der **Not-Akku** im Shop (bis zu 2 Stück) rettet dich vor dem Tod: volles Leben, alle Gegner auf dem Bildschirm werden gelöscht, die anderen frieren kurz ein, und du bist 3,5 Sekunden unverwundbar. Die Herzen neben deiner Lebensanzeige zeigen, wie viele Rettungen du noch hast.
- **Erfolge** (63 Stück) schalten neue Programme, Waffen, Passive und Sektoren frei.
- Hast du einen Sektor geschafft, wartet dort der **Hart-Modus**: zähere, schnellere Gegner, dafür mehr Gold.
- Der **Kodex** sammelt alles, was du schon gesehen hast: Waffen, Gegner, Bosse, Relikte.

## Einstellungen

- **Sprache:** Deutsch, Englisch oder automatisch (auch direkt auf dem Titel).
- **Anzeige:** Oberflächen-Größe, Vollbild, Bildschirmwackeln, Schadenszahlen, Lebensbalken der Gegner (kleine Batterie über dem Kopf, sobald ein Gegner Schaden hat), Blitzeffekte reduzieren, Farbenblind-Palette, FPS-Anzeige.
- **Steuerung:** jede Taste neu belegen.
- **Spielstand:** exportieren und importieren (zum Beispiel aufs neue Handy), oder ganz löschen.

## Tipps

1. Lauf im Kreis oder in Bögen und zieh die Gegner hinter dir her, statt dich einkreisen zu lassen.
2. Plane Evolutionen früh: Nimm das passende Passiv, bevor die Waffe Stufe 8 erreicht.
3. Kombiniere Elemente: Kryo und Strom lassen Gefrorene zerspringen, Virus und Hitze bringen Infektionen zur Detonation. Mehr dazu unter [Elemente und Kombos](../wiki/Elemente.md).
4. Jag die Eliten: Sie lassen immer etwas fallen, bei der „Elite-Jagd“ sogar eine Truhe.
5. Nimm den Umweg zum Relikt, es lohnt sich für immer.

## Mehr Wissen

Alle Programme, Waffen, Gegner, Bosse und Zahlen stehen im **[Wiki](../wiki/README.md)**.
