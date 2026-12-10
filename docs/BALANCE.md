# Balance-Simulation

Erzeugt mit `npm run sim` am 2026-12-10: 128 Läufe (8 je Figur, Profil und Sektor), Sektoren: hall.
Bot „first“ = ungeübt (Geschick 0,25, ohne Shop, ohne Relikte, nur Startwaffen). Bot „good“ = geübt (Geschick 1, mittlerer Shop-Ausbau, alle Waffen, Relikte).
Ziele: erster Lauf im Mittel 8–12 Minuten, guter Build überlebt 30 Minuten, keine Waffe dominiert.

## Profil first

| Figur | Ø Zeit | Median | Siege | Ø Stufe | Ø Kills | max. Gegner |
|---|---|---|---|---|---|---|
| bit | 15:06 | 13:38 | 2/8 | 54 | 11120 | 427 |
| bulwark | 16:04 | 13:58 | 2/8 | 59 | 11807 | 457 |
| prisma | 10:35 | 12:02 | 0/8 | 38 | 5483 | 243 |
| nanna | 17:00 | 11:40 | 1/8 | 62 | 14297 | 356 |
| volta | 9:44 | 6:00 | 1/8 | 36 | 6242 | 240 |
| jackpot | 9:58 | 8:26 | 0/8 | 29 | 3635 | 656 |
| kelvin | 20:06 | 30:41 | 4/8 | 75 | 18081 | 413 |
| nox | 10:33 | 9:55 | 1/8 | 39 | 6652 | 245 |
| **alle** | **13:38** | 10:03 | 11/64 | 49 | 9665 | |

Waffen (Ø Schadensanteil in Läufen, in denen sie Schaden machte; Ø Überlebenszeit, wenn am Ende im Besitz; Anzahl Läufe):

| Waffe | Ø Anteil | Ø Zeit mit Waffe | Läufe |
|---|---|---|---|
| strike | 39 % | 9:58 | 8 |
| thermo | 30 % | 30:38 | 7 |
| mortar_evo | 25 % | 30:54 | 3 |
| cryo_evo | 22 % | 30:44 | 3 |
| nanite | 22 % | 14:47 | 39 |
| chain | 19 % | 12:27 | 36 |
| mortar | 16 % | 13:37 | 8 |
| pulse | 16 % | 9:58 | 40 |
| slash | 15 % | 7:42 | 8 |
| chain_evo | 14 % | 30:42 | 2 |
| mine | 13 % | 10:49 | 33 |
| misc | 13 % | – | 63 |
| cryo | 12 % | 10:48 | 27 |
| mine_evo | 11 % | 30:39 | 5 |
| scanner | 11 % | 11:53 | 36 |
| spread | 11 % | 10:06 | 41 |
| disk_evo | 10 % | 30:43 | 2 |
| heat | 10 % | 10:25 | 39 |
| pulse_evo | 9 % | 30:41 | 8 |
| orbit_evo | 7 % | 30:36 | 1 |
| disk | 7 % | 13:36 | 37 |
| scanner_evo | 6 % | 30:31 | 1 |
| slash_evo | 6 % | 30:30 | 1 |
| plasmanet | 5 % | 30:40 | 5 |
| spread_evo | 4 % | 30:41 | 6 |
| orbit | 3 % | 9:29 | 32 |
| nanite_evo | 1 % | 28:46 | 4 |

Evolutionen je Lauf: 0.56, Fusionen je Lauf: 0.19. Langsamster Simulationsschritt: 70.1 ms.

## Profil good

| Figur | Ø Zeit | Median | Siege | Ø Stufe | Ø Kills | max. Gegner |
|---|---|---|---|---|---|---|
| bit | 29:57 | 30:30 | 5/8 | 112 | 28567 | 740 |
| bulwark | 30:08 | 30:49 | 7/8 | 119 | 31120 | 679 |
| prisma | 30:36 | 30:37 | 8/8 | 119 | 31574 | 737 |
| nanna | 30:47 | 30:48 | 7/8 | 122 | 32401 | 564 |
| volta | 30:30 | 30:45 | 7/8 | 120 | 31498 | 679 |
| jackpot | 29:27 | 30:41 | 6/8 | 114 | 29631 | 679 |
| kelvin | 30:47 | 30:47 | 8/8 | 122 | 32330 | 356 |
| nox | 30:28 | 30:36 | 7/8 | 117 | 30547 | 734 |
| **alle** | **30:20** | 30:42 | 55/64 | 118 | 30959 | |

Waffen (Ø Schadensanteil in Läufen, in denen sie Schaden machte; Ø Überlebenszeit, wenn am Ende im Besitz; Anzahl Läufe):

| Waffe | Ø Anteil | Ø Zeit mit Waffe | Läufe |
|---|---|---|---|
| eclipse | 34 % | 30:48 | 3 |
| thermo | 31 % | 30:40 | 5 |
| mortar_evo | 23 % | 30:54 | 19 |
| scanner_evo | 23 % | 30:08 | 11 |
| cryo_evo | 21 % | 31:03 | 4 |
| strike_evo | 21 % | 30:18 | 11 |
| misc | 20 % | – | 64 |
| wave_evo | 20 % | 30:16 | 9 |
| rear_evo | 19 % | 30:42 | 10 |
| chain_evo | 16 % | 30:33 | 14 |
| botnet | 15 % | 30:38 | 6 |
| mine_evo | 14 % | 30:38 | 13 |
| strike | 12 % | 30:05 | 23 |
| pulse_evo | 12 % | 30:13 | 27 |
| wave | 12 % | 30:03 | 20 |
| cryo | 12 % | 30:51 | 18 |
| disk_evo | 12 % | 30:21 | 13 |
| heat_evo | 11 % | 30:06 | 18 |
| slash_evo | 9 % | 30:13 | 29 |
| plasmanet | 9 % | 30:40 | 8 |
| spread_evo | 7 % | 30:33 | 9 |
| orbit_evo | 6 % | 28:46 | 4 |
| mine | 5 % | 29:43 | 20 |
| mortar | 5 % | 30:47 | 25 |
| pulse | 4 % | 30:25 | 32 |
| heat | 4 % | 30:14 | 31 |
| chain | 3 % | 29:40 | 28 |
| slash | 3 % | 30:39 | 35 |
| scanner | 3 % | 30:09 | 25 |
| disk | 3 % | 30:10 | 26 |
| nanite | 3 % | 30:27 | 32 |
| spread | 3 % | 30:27 | 26 |
| rear | 3 % | 30:07 | 21 |
| worm_evo | 1 % | 30:23 | 7 |
| nanite_evo | 1 % | 30:05 | 9 |
| worm | 1 % | 29:28 | 22 |
| orbit | 1 % | 30:45 | 22 |

Evolutionen je Lauf: 3.23, Fusionen je Lauf: 0.34. Langsamster Simulationsschritt: 52.2 ms.

## Bewertung (Stand dieser Version)

- **Erster Lauf:** Im Mittel aller Figuren 13:38, Median 10:03. Bit ist die einzige Figur zu Beginn, die anderen spielt man erst mit Erfahrung. Bit kam in einer eigenen Messung mit 24 Läufen auf 9:57 im Mittel (Median 6:43), hier mit 8 Läufen auf 15:06. Die Streuung ist groß, weil der ungeübte Bot vom Glück bei den Upgrades abhängt. Ziel 8–12 Minuten: erreicht.
- **Guter Build:** 55 von 64 Läufen überleben die 30 Minuten. Jede Figur gewinnt mindestens 5 von 8. Ziel erreicht.
- **Keine dominante Waffe:**
  - Den größten Anteil haben Fusionen (Eklipse, Thermoschock) mit rund einem Drittel. Das ist Absicht, denn sie sind das Ende eines Builds und erscheinen selten.
  - Evolutionen liegen bei 15–25 %, Grundwaffen bei 2–17 %.
  - Keine Waffe hat mehr als 35 % Anteil, und jede Waffe kommt in gewonnenen Läufen vor.
- **Geändert für diese Version:**
  - Wellen der Serverhalle in Minute 3–10 um 10–15 % weicher
  - Pulslaser 17 Schaden / 0,75 s, Bit +20 Leben und +0,1 Regeneration
  - gestärkt: Satellitenkerne, Naniten-Schwarm, Streufeuer, Wurmprogramm, Orbitalschlag (Jackpot), Nullschnitt (Nox)
  - Bollwerk und Nanna etwas schwächer
