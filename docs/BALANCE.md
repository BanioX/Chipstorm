# Balance-Simulation

Erzeugt mit `npm run sim` am 2026-12-14: 192 Läufe (8 je Figur, Profil und Sektor), Sektoren: hall.
Bot „first“ = ungeübt (Geschick 0,25, ohne Shop, ohne Relikte, nur Startwaffen). Bot „good“ = geübt (Geschick 1, mittlerer Shop-Ausbau, alle Waffen, Relikte).
Ziele: erster Lauf im Mittel 8–12 Minuten, guter Build überlebt 30 Minuten, keine Waffe dominiert.

## Profil first

| Figur | Ø Zeit | Median | Siege | Ø Stufe | Ø Kills | max. Gegner |
|---|---|---|---|---|---|---|
| bit | 16:15 | 9:42 | 3/8 | 61 | 13614 | 336 |
| bulwark | 14:09 | 8:58 | 2/8 | 52 | 10530 | 457 |
| prisma | 12:53 | 11:06 | 1/8 | 44 | 7765 | 652 |
| nanna | 16:22 | 14:29 | 1/8 | 56 | 11534 | 458 |
| volta | 14:53 | 13:29 | 2/8 | 53 | 10905 | 318 |
| jackpot | 14:22 | 13:41 | 1/8 | 46 | 8314 | 653 |
| kelvin | 9:22 | 6:37 | 1/8 | 28 | 5860 | 285 |
| nox | 8:18 | 7:15 | 0/8 | 27 | 3147 | 373 |
| ventus | 10:37 | 6:54 | 0/8 | 34 | 6109 | 575 |
| mina | 24:42 | 30:24 | 6/8 | 92 | 24142 | 303 |
| echo | 16:43 | 14:20 | 3/8 | 62 | 13747 | 322 |
| vira | 8:39 | 6:09 | 0/8 | 27 | 4970 | 283 |
| **alle** | **13:56** | 9:28 | 20/96 | 48 | 10053 | |

Waffen (Ø Schadensanteil in Läufen, in denen sie Schaden machte; Ø Überlebenszeit, wenn am Ende im Besitz; Anzahl Läufe):

| Waffe | Ø Anteil | Ø Zeit mit Waffe | Läufe |
|---|---|---|---|
| mortar | 49 % | 6:16 | 8 |
| strike | 30 % | 14:22 | 8 |
| cryo_evo | 25 % | 30:41 | 3 |
| worm | 24 % | 8:39 | 8 |
| thermo | 24 % | 30:35 | 11 |
| mortar_evo | 20 % | 31:03 | 1 |
| slash | 19 % | 8:18 | 8 |
| chain | 18 % | 12:31 | 45 |
| nanite | 17 % | 14:09 | 36 |
| helix | 16 % | 12:04 | 40 |
| chain_evo | 16 % | 30:45 | 2 |
| pulse | 15 % | 10:37 | 48 |
| strand | 14 % | 11:10 | 34 |
| cryo | 14 % | 13:24 | 44 |
| pulse_evo | 13 % | 30:38 | 9 |
| rear | 13 % | 14:43 | 8 |
| helix_evo | 12 % | 30:41 | 2 |
| eclipse | 12 % | 30:37 | 1 |
| strand_evo | 12 % | 30:40 | 1 |
| misc | 12 % | – | 91 |
| heat | 11 % | 9:19 | 52 |
| disk_evo | 11 % | 30:43 | 4 |
| mine_evo | 11 % | 30:36 | 9 |
| mine | 11 % | 11:27 | 34 |
| scanner_evo | 10 % | 30:42 | 4 |
| scanner | 10 % | 11:36 | 54 |
| disk | 9 % | 12:33 | 52 |
| spread | 8 % | 14:04 | 37 |
| fab | 7 % | – | 31 |
| plasmanet | 7 % | 30:33 | 7 |
| moebius | 7 % | 30:34 | 5 |
| spread_evo | 6 % | 30:40 | 7 |
| heat_evo | 5 % | 30:24 | 1 |
| orbit | 4 % | 11:05 | 49 |
| orbit_evo | 2 % | 30:38 | 2 |
| nanite_evo | 1 % | 30:41 | 10 |

Evolutionen je Lauf: 0.57, Fusionen je Lauf: 0.25. Langsamster Simulationsschritt: 46.6 ms.

## Profil good

| Figur | Ø Zeit | Median | Siege | Ø Stufe | Ø Kills | max. Gegner |
|---|---|---|---|---|---|---|
| bit | 30:22 | 30:40 | 7/8 | 118 | 30665 | 384 |
| bulwark | 30:13 | 30:43 | 6/8 | 118 | 30424 | 534 |
| prisma | 30:35 | 30:33 | 8/8 | 120 | 31360 | 251 |
| nanna | 29:36 | 30:37 | 6/8 | 114 | 29356 | 583 |
| volta | 30:34 | 30:55 | 7/8 | 120 | 31192 | 358 |
| jackpot | 30:40 | 30:40 | 8/8 | 119 | 31105 | 466 |
| kelvin | 30:52 | 30:51 | 8/8 | 120 | 31363 | 298 |
| nox | 30:36 | 30:38 | 8/8 | 120 | 31200 | 272 |
| ventus | 30:19 | 30:57 | 7/8 | 116 | 29881 | 736 |
| mina | 30:31 | 30:32 | 8/8 | 119 | 31234 | 301 |
| echo | 30:35 | 30:39 | 8/8 | 120 | 31211 | 290 |
| vira | 30:44 | 30:41 | 8/8 | 120 | 31261 | 397 |
| **alle** | **30:28** | 30:39 | 89/96 | 119 | 30854 | |

Waffen (Ø Schadensanteil in Läufen, in denen sie Schaden machte; Ø Überlebenszeit, wenn am Ende im Besitz; Anzahl Läufe):

| Waffe | Ø Anteil | Ø Zeit mit Waffe | Läufe |
|---|---|---|---|
| chain_evo | 23 % | 30:42 | 19 |
| scanner_evo | 23 % | 30:30 | 17 |
| rear_evo | 23 % | 30:34 | 12 |
| thermo | 22 % | 30:42 | 6 |
| mortar_evo | 20 % | 30:54 | 21 |
| cryo_evo | 20 % | 29:48 | 4 |
| strike_evo | 19 % | 30:10 | 12 |
| eclipse | 19 % | 30:53 | 3 |
| misc | 17 % | – | 96 |
| pulse_evo | 17 % | 30:31 | 31 |
| wave_evo | 16 % | 30:52 | 10 |
| strike | 14 % | 30:11 | 38 |
| botnet | 14 % | 30:36 | 13 |
| strand_evo | 13 % | 30:17 | 17 |
| mine_evo | 12 % | 30:38 | 20 |
| helix_evo | 12 % | 30:05 | 12 |
| cryo | 12 % | 30:28 | 21 |
| disk_evo | 11 % | 30:19 | 16 |
| plasmanet | 9 % | 29:59 | 2 |
| heat_evo | 8 % | 30:20 | 26 |
| mortar | 8 % | 30:25 | 36 |
| chain | 8 % | 30:12 | 34 |
| wave | 8 % | 30:44 | 30 |
| fab | 7 % | – | 96 |
| slash_evo | 6 % | 30:36 | 22 |
| spread_evo | 6 % | 30:39 | 11 |
| moebius | 6 % | 30:35 | 8 |
| mine | 5 % | 30:40 | 33 |
| pulse | 5 % | 30:21 | 44 |
| helix | 5 % | 30:11 | 30 |
| orbit_evo | 5 % | 30:25 | 13 |
| slash | 5 % | 30:35 | 33 |
| rear | 3 % | 30:35 | 26 |
| spread | 3 % | 30:15 | 29 |
| heat | 3 % | 30:10 | 42 |
| scanner | 3 % | 30:29 | 39 |
| strand | 3 % | 30:42 | 30 |
| nanite | 3 % | 30:40 | 34 |
| disk | 2 % | 30:41 | 38 |
| worm_evo | 2 % | 30:14 | 8 |
| worm | 2 % | 30:26 | 35 |
| nanite_evo | 2 % | 29:24 | 9 |
| orbit | 1 % | 30:34 | 36 |

Evolutionen je Lauf: 2.92, Fusionen je Lauf: 0.33. Langsamster Simulationsschritt: 20.3 ms.
