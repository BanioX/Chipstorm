# Chipstorm – Game Manual

[Deutsch](Anleitung.md) · **English**

🎬 **Trailer:** [English](../media/chipstorm-trailer-en.mp4) · [Deutsch](../media/chipstorm-trailer-de.mp4)

![Title](img/manual-title-en.png)

## What is it about?

Inside a supercomputer, the AI **OMNIKERN** has awakened and turns every device against you. You are a small guardian program and must survive a **30-minute compute night** until the reboot.

You only control movement. Your weapons fire on their own. Defeated enemies drop **chips**. They level you up, and you grow stronger with every level.

## Starting the game

| Device | How |
|---|---|
| Browser | Open https://chipstorm.hyseni-alban.workers.dev. Once the page has loaded, it also works offline. |
| iPhone / iPad | Open it in Safari → Share → **Add to Home Screen**. Chipstorm then starts like an app, in fullscreen. |
| Android | Open it in Chrome → menu (⋮) → **Install app** or **Add to Home screen**. |
| Windows | Run `Chipstorm-…-win-portable.exe`. No installation needed. Windows warns on first launch because the file is not signed: "More info" → "Run anyway". |
| Linux | `chmod +x Chipstorm-…-linux-x86_64.AppImage`, then run it. |

Switch the language right on the title screen, top left (**DE / EN**).

## Controls

| | Keyboard | Gamepad | Touch |
|---|---|---|---|
| Move | WASD / arrow keys | left stick | place your thumb anywhere and drag |
| Confirm | Enter / Space | A | tap |
| Back | Esc | B | back button |
| Pause | Esc / P | Start | button top right |
| FPS display | F3 | Select | switch in the pause menu |

Keys can be rebound in the settings. The game detects on its own whether you play with keyboard, gamepad or touch.

## A run, step by step

### 1. Pick a program and a sector

![Character select](img/manual-chars-en.png)

Every **program** (character) has its own starting weapon, its own stats and a bonus that grows with its level. At first only **Bit** is available. You unlock the other eleven through achievements or with gold. Then you pick a **sector**: there are four, each with its own floor and its own twist:

- **Server Hall:** rows of racks with blinking LEDs, data running through the cable trays.
- **Cooling Loop:** heat sinks, copper pipes and spinning fans in the fog.
- **High Voltage Core:** a circuit board with voltage regulators, power rails and a chip, plus power-surge cracks.
- **Neural Core:** the chip surface at nanometer scale, transistors under FinFET arches, plus wandering portals.

### 2. Survive and collect

![In game](img/manual-run-en.png)

- Keep moving. Enemies come from all sides, and over time there are more of them and they get tougher.
- Collect **chips**: green, blue and violet. The rarer the colour, the more experience.
- Every chip also fills your **fabrication** (bar at the top left): when it is full you get a **superchip**, and three superchips make a **graphics card**. Empty **racks and PCs** appear in the sector, and a teal arrow at the screen edge points to them. Stand on one for a moment to install the part: the compute node then shoots nearby enemies on its own. A graphics card is stronger, fires three shots and gives you a little permanent might.
- **Items** lie on the ground: healing, magnet (pulls in all chips), format (clears the screen), time stop and more.
- **Elites** glow, take a lot of damage and always drop something.
- An arrow at the screen edge points to the sector's hidden **relic**. Relics stay with you for all future runs.

### 3. Level up

![Level-up](img/manual-levelup-en.png)

Every level-up pauses the game. You pick one of three cards:

- a **new weapon** (up to 6, each up to level 8),
- a **passive** (up to 6, each up to level 5), such as more damage, more health or a bigger magnet,
- or **one more level** for something you already own.

If you like none of the cards, you can **skip**. With the right relics you can also **reroll** and **banish**.

### 4. Specials: evolutions and fusions

- **Evolution:** Get a weapon to level 8, own its matching passive, then open a chest. The weapon turns into its much stronger evolution. There are 18 of them.
- **Fusion:** Get two specific weapons both to level 8. At the next level-up, the fusion appears as the first card. There are 5 fusions. The strongest is the **Möbius Loop** from Data Strand and DNA Helix: a twisted band of orbs that turns around you and hits everything inside it.
- The matching pairs are listed in the [wiki under Evolutions and Fusions](../wiki/en/Evolutions-and-Fusions.md) and in the in-game **Codex**.

### 5. Bosses

A boss appears at minute **10, 20 and 30**. Bosses show every attack shortly before it hits: red areas and lines are dangerous, so get out of them. Every boss drops a **boss chest** with 1, 3 or, rarely, 5 rewards. Beat the third boss and you have survived the compute night.

After the first and second boss, a **lift** arrives where the boss fell (yellow arrow at the screen edge). Step inside and the game pauses: you see your build, which evolutions and fusions are close and what is still missing, plus your fabrication status. Pick one of three **services** (Repair, Recalibrate, Fab boost, Overclock, Sweeper) and ride one floor down. The enemies stay upstairs. Down below, **cable trenches** run through the floor: they slow you down, but the **grated bridges** take you across at full speed. The lift does not wait forever.

### 6. Pause

![Pause](img/manual-pause-en.png)

The pause menu shows your build (all weapons, passives and relics) and all your stats. Here you can also set music and effects volume and turn the **FPS display** on or off.

## After the run: grow stronger for good

- You earn **gold** in every run, even when you lose. Spend it in the **shop** on permanent upgrades (over 100 levels across 20 stats) and new programs.
- The **backup battery** in the shop (up to 2) saves you from death: full health, every enemy on screen is deleted, the rest freeze for a moment, and you are invulnerable for 3.5 seconds. The hearts next to your health bar show how many saves you have left.
- **Achievements** (63 of them) unlock new programs, weapons, passives and sectors.
- Once you have cleared a sector, its **hard mode** opens up: tougher, faster enemies, but more gold.
- The **Codex** collects everything you have seen so far: weapons, enemies, bosses, relics.

## Settings

- **Language:** German, English or automatic (also right on the title screen).
- **Display:** interface size, fullscreen, screen shake, damage numbers, enemy health bars (a tiny battery above the head once an enemy is hurt), reduced flashing, colorblind palette, FPS display.
- **Controls:** rebind every key.
- **Save data:** export and import (for example to a new phone), or delete everything.

## Tips

1. Move in circles or arcs and pull the enemies along behind you instead of letting them surround you.
2. Plan evolutions early: take the matching passive before the weapon reaches level 8.
3. Combine elements: cryo and volt shatter frozen enemies, virus and heat detonate infections. More under [Elements and combos](../wiki/en/Elements.md).
4. Hunt elites: they always drop something, and during an "elite hunt" even a chest.
5. Take the detour to the relic. It pays off forever.

## Learn more

Every program, weapon, enemy, boss and number is in the **[wiki](../wiki/en/README.md)**.
