# Balance-Simulation

Erzeugt mit `npm run sim` am 2026-12-14: 192 Läufe (8 je Figur, Profil und Sektor), Sektoren: hall.
Bot „first“ = ungeübt (Geschick 0,25, ohne Shop, ohne Relikte, nur Startwaffen). Bot „good“ = geübt (Geschick 1, mittlerer Shop-Ausbau, alle Waffen, Relikte).
Ziele: erster Lauf im Mittel 8–12 Minuten, guter Build überlebt 30 Minuten, keine Waffe dominiert.

## Profil first

| Figur | Ø Zeit | Median | Siege | Ø Stufe | Ø Kills | max. Gegner |
|---|---|---|---|---|---|---|
| bit | 11:22 | 7:26 | 0/8 | 38 | 6857 | 513 |
| bulwark | 19:10 | 30:35 | 4/8 | 71 | 17119 | 315 |
| prisma | 15:53 | 11:55 | 3/8 | 58 | 13327 | 331 |
| nanna | 20:28 | 25:41 | 3/8 | 74 | 17055 | 624 |
| volta | 7:01 | 6:37 | 0/8 | 25 | 2565 | 227 |
| jackpot | 18:03 | 25:24 | 1/8 | 51 | 10821 | 737 |
| kelvin | 13:55 | 10:25 | 2/8 | 47 | 10203 | 282 |
| nox | 7:45 | 7:00 | 0/8 | 27 | 2941 | 360 |
| ventus | 8:28 | 8:38 | 0/8 | 30 | 3264 | 367 |
| mina | 11:05 | 8:41 | 0/8 | 39 | 6822 | 348 |
| echo | 9:44 | 5:46 | 1/8 | 32 | 5653 | 248 |
| vira | 11:44 | 13:22 | 1/8 | 36 | 6741 | 416 |
| **alle** | **12:53** | 8:41 | 15/96 | 44 | 8614 | |

Waffen (Ø Schadensanteil in Läufen, in denen sie Schaden machte; Ø Überlebenszeit, wenn am Ende im Besitz; Anzahl Läufe):

| Waffe | Ø Anteil | Ø Zeit mit Waffe | Läufe |
|---|---|---|---|
| mortar | 37 % | 11:29 | 8 |
| strike | 34 % | 18:03 | 8 |
| thermo | 33 % | 30:23 | 7 |
| rear | 30 % | 6:48 | 8 |
| cryo_evo | 28 % | 30:45 | 5 |
| mortar_evo | 24 % | 30:55 | 1 |
| slash | 23 % | 7:45 | 8 |
| chain | 21 % | 11:45 | 45 |
| worm | 20 % | 9:01 | 8 |
| rear_evo | 19 % | 30:20 | 1 |
| scanner_evo | 19 % | 30:46 | 6 |
| pulse | 19 % | 13:36 | 58 |
| chain_evo | 17 % | 30:30 | 2 |
| nanite | 17 % | 14:58 | 43 |
| cryo | 16 % | 11:19 | 45 |
| pulse_evo | 15 % | 28:37 | 4 |
| mine | 14 % | 11:29 | 48 |
| disk_evo | 13 % | 30:59 | 3 |
| mine_evo | 13 % | 30:38 | 6 |
| spread | 12 % | 11:39 | 54 |
| misc | 11 % | – | 89 |
| heat | 10 % | 9:57 | 44 |
| disk | 10 % | 10:06 | 54 |
| scanner | 10 % | 12:48 | 55 |
| plasmanet | 7 % | 30:45 | 6 |
| heat_evo | 7 % | 30:19 | 1 |
| spread_evo | 5 % | 30:51 | 5 |
| orbit | 5 % | 8:51 | 55 |
| worm_evo | 2 % | 30:46 | 1 |
| orbit_evo | 2 % | 30:51 | 1 |
| nanite_evo | 1 % | 29:46 | 8 |

Evolutionen je Lauf: 0.46, Fusionen je Lauf: 0.14. Langsamster Simulationsschritt: 20.3 ms.

## Profil good

| Figur | Ø Zeit | Median | Siege | Ø Stufe | Ø Kills | max. Gegner |
|---|---|---|---|---|---|---|
| bit | 30:03 | 30:41 | 7/8 | 117 | 30179 | 475 |
| bulwark | 30:43 | 30:43 | 8/8 | 120 | 31190 | 651 |
| prisma | 30:38 | 30:39 | 8/8 | 120 | 31377 | 363 |
| nanna | 30:13 | 30:43 | 7/8 | 115 | 29935 | 737 |
| volta | 30:02 | 30:39 | 7/8 | 117 | 30302 | 322 |
| jackpot | 28:42 | 30:36 | 5/8 | 110 | 27848 | 490 |
| kelvin | 30:52 | 30:55 | 8/8 | 120 | 31585 | 361 |
| nox | 30:38 | 30:36 | 8/8 | 121 | 31255 | 435 |
| ventus | 29:30 | 30:51 | 7/8 | 111 | 28358 | 577 |
| mina | 30:33 | 30:35 | 8/8 | 120 | 31271 | 305 |
| echo | 30:35 | 30:36 | 8/8 | 120 | 31312 | 261 |
| vira | 30:50 | 30:46 | 8/8 | 121 | 31311 | 415 |
| **alle** | **30:17** | 30:40 | 89/96 | 118 | 30494 | |

Waffen (Ø Schadensanteil in Läufen, in denen sie Schaden machte; Ø Überlebenszeit, wenn am Ende im Besitz; Anzahl Läufe):

| Waffe | Ø Anteil | Ø Zeit mit Waffe | Läufe |
|---|---|---|---|
| cryo_evo | 26 % | 31:08 | 6 |
| chain_evo | 23 % | 30:32 | 27 |
| rear_evo | 22 % | 30:19 | 16 |
| scanner_evo | 22 % | 30:43 | 16 |
| eclipse | 22 % | 30:42 | 8 |
| mortar_evo | 21 % | 30:52 | 21 |
| strike_evo | 18 % | 29:09 | 12 |
| misc | 18 % | – | 96 |
| wave_evo | 17 % | 30:53 | 12 |
| thermo | 17 % | 30:43 | 7 |
| pulse_evo | 16 % | 30:33 | 34 |
| strike | 16 % | 30:18 | 35 |
| botnet | 14 % | 30:43 | 10 |
| mine_evo | 12 % | 30:28 | 31 |
| heat_evo | 11 % | 30:32 | 27 |
| disk_evo | 11 % | 30:38 | 25 |
| wave | 11 % | 30:06 | 32 |
| cryo | 10 % | 30:21 | 27 |
| plasmanet | 9 % | 29:50 | 8 |
| spread_evo | 8 % | 30:21 | 10 |
| mortar | 7 % | 30:01 | 36 |
| slash_evo | 7 % | 30:35 | 21 |
| chain | 6 % | 30:47 | 46 |
| slash | 6 % | 30:09 | 31 |
| pulse | 5 % | 30:13 | 45 |
| mine | 5 % | 30:27 | 47 |
| orbit_evo | 4 % | 30:47 | 12 |
| spread | 3 % | 30:14 | 35 |
| heat | 3 % | 29:47 | 45 |
| rear | 3 % | 29:41 | 40 |
| disk | 3 % | 29:31 | 45 |
| nanite | 3 % | 30:14 | 34 |
| scanner | 3 % | 29:43 | 35 |
| worm_evo | 2 % | 30:39 | 13 |
| worm | 2 % | 29:39 | 39 |
| nanite_evo | 2 % | 29:40 | 9 |
| orbit | 2 % | 29:09 | 36 |

Evolutionen je Lauf: 3.04, Fusionen je Lauf: 0.34. Langsamster Simulationsschritt: 44.2 ms.
