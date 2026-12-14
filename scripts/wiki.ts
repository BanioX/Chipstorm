/**
 * Wiki aus den Spieldaten: Deutsch in wiki/, Englisch in wiki/en/, Bilder in wiki/img/ (aus den Pixel-Zeichnungen).
 * Namen und Beschreibungen kommen aus src/i18n, Zahlen aus src/data. Nach jeder Datenänderung: npm run wiki
 * --check: schreibt nichts, meldet nur, ob das Wiki veraltet ist (für die CI).
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync, rmSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setLang, t, type Lang } from '../src/i18n';
import { CHARACTERS } from '../src/data/characters';
import { WEAPONS, FUSIONS, MAX_WEAPON_LEVEL } from '../src/data/weapons';
import { PASSIVES } from '../src/data/passives';
import { ENEMIES, ELITE } from '../src/data/enemies';
import { BOSSES } from '../src/data/bosses';
import { STAGES, HARD, BOSS_TIMES } from '../src/data/stages';
import { RELICS, ITEMS, ITEM_VALUES, RELIC_DISTANCE } from '../src/data/relics';
import { SHOP, shopPrice, BASE_CHARGES, RELIC_CHARGES } from '../src/data/shop';
import { ACHIEVEMENTS } from '../src/data/achievements';
import { weaponRaw } from '../src/core/stats';
import { type AchievementDef, type BossAttack, type StatKey, type WeaponDef } from '../src/core/types';
import { collect, toRgba } from './artlib';
import { encodePng } from './png';
import { floorArt, FLOOR } from '../src/art/floors';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check');
const files = new Map<string, Buffer | string>();

// ---------- Bilder ----------
const sprites = new Map(collect().map((s) => [s.def.key, s.pix]));
const used = new Set<string>();
/** Bild einbinden; rel = Pfad von der Seite zu wiki/img */
function img(key: string, alt: string, rel: string, size = 48): string {
  const pix = sprites.get(key) ?? sprites.get(key + '_0');
  if (!pix) return '';
  const name = sprites.has(key) ? key : key + '_0';
  used.add(name);
  const scale = Math.max(1, Math.min(4, Math.round(size / Math.max(pix.w, pix.h))));
  return `<img src="${rel}img/${name}.png" alt="${alt.replace(/"/g, '')}" width="${pix.w * scale}" height="${pix.h * scale}">`;
}
/** Bodenbild eines Sektors (Ausschnitt der Laufzeit-Kachel, LEDs an) */
function floorImg(stage: string, rel: string): string {
  const a = floorArt(stage), pix = a.pix.clone();
  for (const l of a.leds) pix.px(l.x, l.y, l.on);
  const W = FLOOR, H = 160, sc = 2, buf = new Uint8Array(W * sc * H * sc * 4);
  for (let y = 0; y < H * sc; y++) for (let x = 0; x < W * sc; x++) {
    const hx = a.colors[pix.data[Math.floor(y / sc) * FLOOR + Math.floor(x / sc)]] || '#000000', o = (y * W * sc + x) * 4;
    buf[o] = parseInt(hx.slice(1, 3), 16); buf[o + 1] = parseInt(hx.slice(3, 5), 16); buf[o + 2] = parseInt(hx.slice(5, 7), 16); buf[o + 3] = 255;
  }
  files.set(`wiki/img/floor_${stage}.png`, encodePng(W * sc, H * sc, buf));
  return `<img src="${rel}img/floor_${stage}.png" alt="" width="${W * sc * 0.75}" height="${H * sc * 0.75}">`;
}
function writeImages(): void {
  for (const name of [...used].sort()) {
    const pix = sprites.get(name)!;
    const scale = Math.max(1, Math.min(4, Math.round(64 / Math.max(pix.w, pix.h))));
    files.set(`wiki/img/${name}.png`, encodePng(pix.w * scale, pix.h * scale, toRgba(pix, scale)));
  }
}

// ---------- Seiten ----------
interface Page { id: string; de: string; en: string; title: [string, string]; build: (c: Ctx) => string[] }
interface Ctx { lang: Lang; x: (de: string, en: string) => string; rel: string; link: (id: string, text?: string) => string; img: (key: string, alt: string, size?: number) => string }

const num = (v: number, lang: Lang, digits = 2): string => {
  const r = Math.round(v * 10 ** digits) / 10 ** digits;
  return lang === 'de' ? String(r).replace('.', ',') : String(r);
};
const PCT: StatKey[] = ['might', 'area', 'speed', 'duration', 'cooldown', 'move', 'magnet', 'luck', 'growth', 'greed', 'status', 'crit'];
/** Wert-Änderung lesbar: +10 % Schaden, +20 Leben */
function delta(k: StatKey, v: number, lang: Lang): string {
  const sign = v > 0 ? '+' : v < 0 ? '−' : '';
  const a = Math.abs(v);
  const val = PCT.includes(k) ? `${num(a * 100, lang, 1)} %` : num(a, lang);
  return `${sign}${val} ${t('stat.' + k)}`;
}
const achText = (a: AchievementDef) => t('ach.' + a.kind, { n: a.target, s: a.arg ? t(`s.${a.arg}.name`) : '' });
const fmtMin = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;
const wName = (id: string) => t(`w.${id}.name`);
const wIcon = (w: WeaponDef) => (w.special === 'evo' ? 'icon_e_' + w.id.replace(/_evo$/, '') : w.special === 'fusion' ? 'icon_f_' + w.id : 'icon_w_' + w.id);
const evoBase = (evoId: string) => WEAPONS.find((w) => w.evo?.into === evoId);

const BEHAVIOR: Record<string, [string, string]> = {
  projectile: ['Geschoss auf den nächsten Gegner', 'projectile at the nearest enemy'], orbit: ['kreist um dich', 'circles around you'],
  aura: ['Feld um dich herum', 'field around you'], beam: ['Strahl', 'beam'], chain: ['springt von Gegner zu Gegner', 'jumps from enemy to enemy'],
  boomerang: ['fliegt hinaus und zurück', 'flies out and back'], trap: ['Mine am Boden', 'mine on the ground'], summon: ['eigene Helfer', 'own helpers'],
  zone: ['Fläche am Boden', 'area on the ground'], strike: ['Einschlag von oben', 'strike from above'], rear: ['feuert nach hinten', 'fires backwards'],
  cone: ['Fächer nach vorn', 'cone to the front'], homing: ['sucht sein Ziel', 'seeks its target'], ring: ['Welle nach außen', 'outward wave'],
  slash: ['Hieb in Blickrichtung', 'slash in aim direction'], lob: ['Bogenwurf', 'lobbed shot'],
};
const AI: Record<string, [string, string]> = {
  chase: ['läuft auf dich zu', 'runs at you'], tank: ['langsam und zäh', 'slow and tough'], ranged: ['schießt aus der Ferne', 'shoots from range'],
  explode: ['explodiert in deiner Nähe', 'explodes near you'], split: ['teilt sich beim Tod', 'splits on death'], teleport: ['springt zu dir', 'teleports to you'],
  heal: ['heilt andere', 'heals others'], shield: ['Schild nach vorn', 'shield in front'], charge: ['nimmt Anlauf und stürmt', 'winds up and charges'],
  orbit: ['umkreist dich', 'circles you'], summon: ['ruft Verstärkung', 'calls reinforcements'], thief: ['stiehlt Chips und flieht', 'steals chips and flees'],
  phase: ['wird zeitweise durchsichtig', 'turns intangible at times'], mirror: ['spiegelt deine Bewegung', 'mirrors your movement'],
};
function attack(a: BossAttack, x: Ctx['x']): string {
  switch (a.t) {
    case 'ring': return x(`Ring aus ${a.n} Geschossen`, `ring of ${a.n} shots`);
    case 'spiral': return x(`Spirale mit ${a.arms} Armen`, `spiral with ${a.arms} arms`);
    case 'aimed': return x(`${a.volleys} gezielte Salven zu je ${a.n}`, `${a.volleys} aimed volleys of ${a.n}`);
    case 'charge': return x(`Ansturm (${a.dmg} Schaden)`, `charge (${a.dmg} damage)`);
    case 'slam': return x(`${a.n} Einschläge (Radius ${a.radius})`, `${a.n} slams (radius ${a.radius})`);
    case 'summon': return x(`ruft ${a.n}× ${t(`e.${a.enemy}.name`)}`, `summons ${a.n}× ${t(`e.${a.enemy}.name`)}`);
    case 'beam': return x(`${a.n}× Strahl (${a.dmg} Schaden${a.sweep ? ', schwenkend' : ''})`, `${a.n}× beam (${a.dmg} damage${a.sweep ? ', sweeping' : ''})`);
    case 'mines': return x(`Minenfeld (${a.n})`, `minefield (${a.n})`);
    case 'teleport': return x('Teleport', 'teleport');
    case 'nova': return x('Nova mit einer Lücke', 'nova with one gap');
  }
}
function unlockOf(id: string | undefined, c: Ctx): string {
  if (!id) return c.x('von Anfang an', 'from the start');
  const a = ACHIEVEMENTS.find((q) => q.id === id);
  return a ? `${c.link('ach', t('achn.' + id)).replace(/\)$/, '#' + id + ')')}: ${achText(a)}` : id;
}

const PAGES: Page[] = [
  {
    id: 'home', de: 'README', en: 'README', title: ['Chipstorm – Wiki', 'Chipstorm – Wiki'],
    build: (c) => {
      const { x } = c;
      return [
        img('app_icon', 'Logo', c.rel, 64),
        '',
        x('In einem Supercomputer ist die KI **OMNIKERN** erwacht. Drucker, Toaster, Pop-ups und Datenpakete sind außer Kontrolle. Du bist ein kleines Schutzprogramm und musst eine **Rechennacht von 30 Minuten** überstehen, bis der Neustart kommt. Deine Waffen feuern von selbst: Du bewegst dich, sammelst Chips und wählst bei jedem Stufenaufstieg ein Upgrade.',
          'Inside a supercomputer the AI **OMNIKERN** has awoken. Printers, toasters, pop-ups and data packets are out of control. You are a small guardian program and must survive a **30-minute compute night** until the reboot. Your weapons fire on their own: you move, collect chips and pick an upgrade at every level-up.'),
        '',
        x('**Neu hier?** Die [Spielanleitung](../docs/Anleitung.md) erklärt alles Schritt für Schritt. 🎬 [Trailer ansehen](../media/chipstorm-trailer-de.mp4)',
          '**New here?** The [game manual](../../docs/Manual.md) explains everything step by step. 🎬 [Watch the trailer](../../media/chipstorm-trailer-en.mp4)'),
        '',
        x('## Seiten', '## Pages'),
        '',
        ...PAGES.filter((p) => p.id !== 'home').map((p) => `- ${c.link(p.id)}`),
        '',
        x('## Auf einen Blick', '## At a glance'),
        '',
        `| | ${x('Anzahl', 'Count')} |`, '|---|---|',
        `| ${c.link('chars')} | ${CHARACTERS.length} |`,
        `| ${c.link('weapons')} | ${WEAPONS.filter((w) => !w.special).length} |`,
        `| ${c.link('evos')} | ${WEAPONS.filter((w) => w.special === 'evo').length} + ${FUSIONS.length} |`,
        `| ${c.link('passives')} | ${PASSIVES.length} |`,
        `| ${c.link('enemies')} | ${ENEMIES.length} |`,
        `| ${c.link('bosses')} | ${BOSSES.length} |`,
        `| ${c.link('stages')} | ${STAGES.length} |`,
        `| ${c.link('relics')} | ${RELICS.length} + ${ITEMS.length} |`,
        `| ${c.link('shop')} | ${SHOP.length} |`,
        `| ${c.link('ach')} | ${ACHIEVEMENTS.length} |`,
        '',
        x('Das Wiki entsteht mit `npm run wiki` aus den Spieldaten. Alle Zahlen sind die Werte im Spiel.', 'This wiki is generated from the game data with `npm run wiki`. All numbers are the values used in the game.'),
        '',
        x('[English version](en/README.md)', '[Deutsche Fassung](../README.md)'),
      ];
    },
  },
  {
    id: 'basics', de: 'Grundlagen', en: 'Basics', title: ['Grundlagen', 'Basics'],
    build: (c) => {
      const { x } = c;
      return [
        x('## Steuerung', '## Controls'),
        '',
        `| | ${x('Tastatur', 'Keyboard')} | Gamepad | Touch |`, '|---|---|---|---|',
        x('| Bewegen | WASD / Pfeiltasten | linker Stick / Steuerkreuz | Daumen irgendwo hinlegen und ziehen |', '| Move | WASD / arrow keys | left stick / d-pad | place your thumb anywhere and drag |'),
        x('| Bestätigen | Enter / Leertaste | A | tippen |', '| Confirm | Enter / Space | A | tap |'),
        x('| Zurück | Esc / Rücktaste | B | Zurück-Knopf |', '| Back | Esc / Backspace | B | back button |'),
        x('| Pause | Esc / P | Start | Knopf oben rechts |', '| Pause | Esc / P | Start | button top right |'),
        x('| Neu würfeln / Überspringen / Verbannen | R / Q / B | X / Y / LB | Knöpfe unter den Karten |', '| Reroll / Skip / Banish | R / Q / B | X / Y / LB | buttons below the cards |'),
        x('| FPS-Anzeige | F3 | Select | Schalter in der Pause |', '| FPS display | F3 | Select | switch in the pause menu |'),
        x('| Sprache | Titel: DE / EN | Titel: DE / EN | Titel: DE / EN |', '| Language | title: DE / EN | title: DE / EN | title: DE / EN |'),
        '',
        x('Die Tasten lassen sich in den Einstellungen neu belegen. Das Spiel erkennt selbst, womit du spielst.', 'Keys can be rebound in the settings. The game detects which device you use.'),
        '',
        x('## Ablauf eines Laufs', '## How a run works'),
        '',
        x(`1. Wähle ein ${c.link('chars', 'Programm')} und einen ${c.link('stages', 'Sektor')}. Jede Figur beginnt mit ihrer Startwaffe.`, `1. Pick a ${c.link('chars', 'program')} and a ${c.link('stages', 'sector')}. Each character starts with their own weapon.`),
        x('2. Besiegte Gegner lassen Chips fallen. Chips geben Erfahrung, und bei jedem Stufenaufstieg wählst du eine von drei Karten: eine neue Waffe, ein Passiv oder eine Stufe mehr für etwas, das du schon hast.', '2. Defeated enemies drop chips. Chips give experience, and at every level-up you pick one of three cards: a new weapon, a passive or another level for something you own.'),
        x(`3. Du trägst höchstens **6 Waffen** und **6 Passive**. Waffen steigen bis Stufe ${MAX_WEAPON_LEVEL}, Passive bis Stufe 5.`, `3. You carry at most **6 weapons** and **6 passives**. Weapons go up to level ${MAX_WEAPON_LEVEL}, passives up to level 5.`),
        x(`4. Bei ${BOSS_TIMES.map((s) => s / 60).join(', ')} Minuten kommt ein ${c.link('bosses', 'Boss')}. Er lässt eine **Boss-Truhe** fallen. Der dritte Boss beendet den Lauf mit einem Sieg.`, `4. At minutes ${BOSS_TIMES.map((s) => s / 60).join(', ')} a ${c.link('bosses', 'boss')} arrives. It drops a **boss chest**. The third boss ends the run with a victory.`),
        x('5. Am Ende bekommst du Gold für den Shop und schaltest über Erfolge neue Inhalte frei.', '5. At the end you earn gold for the shop and unlock new content through achievements.'),
        '',
        x('## Truhen, Evolutionen, Fusionen', '## Chests, evolutions, fusions'),
        '',
        x('- Boss-Truhen enthalten 1, 3 oder selten 5 Belohnungen (mehr mit Glück). Truhen lassen auch die Eliten beim Ereignis „Elite-Jagd“ fallen.', '- Boss chests hold 1, 3 or rarely 5 rewards (more with luck). Elites during the “elite hunt” event drop chests too.'),
        x(`- **Evolution:** Waffe auf Stufe ${MAX_WEAPON_LEVEL} und das passende Passiv im Besitz, dann eine Truhe öffnen. Die Waffe wird zu ihrer Evolution. Welche Paare zusammengehören, steht unter ${c.link('evos')}.`, `- **Evolution:** weapon at level ${MAX_WEAPON_LEVEL} plus the matching passive, then open a chest. The weapon turns into its evolution. See ${c.link('evos')} for the pairs.`),
        x(`- **Fusion:** zwei bestimmte Waffen beide auf Stufe ${MAX_WEAPON_LEVEL}. Die Fusion erscheint dann immer als erste Karte beim Level-up.`, `- **Fusion:** two specific weapons both at level ${MAX_WEAPON_LEVEL}. The fusion then always appears as the first level-up card.`),
        '',
        x('## Ladungen', '## Charges'),
        '',
        x(`- **Überspringen:** ${BASE_CHARGES.skip} pro Lauf, mehr über den Shop. Gibt die Karten auf, ohne etwas zu nehmen.`, `- **Skip:** ${BASE_CHARGES.skip} per run, more from the shop. Passes on the cards without taking anything.`),
        x(`- **Neu würfeln** und **Verbannen:** je ${RELIC_CHARGES.reroll}, sobald das passende ${c.link('relics', 'Relikt')} gefunden ist. Verbannte Karten kommen in diesem Lauf nicht wieder.`, `- **Reroll** and **Banish:** ${RELIC_CHARGES.reroll} each once the matching ${c.link('relics', 'relic')} is found. Banished cards stay gone for the run.`),
        '',
        x('## Tipps', '## Tips'),
        '',
        x('- Bleib in Bewegung und zieh die Gegner in eine Richtung, statt dich einkreisen zu lassen.', '- Keep moving and pull enemies in one direction instead of letting them surround you.'),
        x(`- Kombiniere Elemente: Kryo und Strom lassen Gefrorene zerspringen, Virus und Hitze bringen die Infektion zur Detonation. Mehr unter ${c.link('elements')}.`, `- Combine elements: cryo and volt shatter frozen enemies, virus and heat detonate the infection. More under ${c.link('elements')}.`),
        x('- Plane Evolutionen früh: Nimm das passende Passiv, bevor die Waffe Stufe 8 erreicht.', '- Plan evolutions early: take the matching passive before the weapon reaches level 8.'),
        x(`- Eliten leuchten und lassen immer etwas fallen. Sie haben ${ELITE.hp}× Leben.`, `- Elites glow and always drop something. They have ${ELITE.hp}× health.`),
        x('- Ein Pfeil am Bildrand zeigt zum versteckten Relikt des Sektors. Der Umweg lohnt sich: Relikte wirken dauerhaft.', '- An arrow at the screen edge points to the sector’s hidden relic. The detour pays off: relics are permanent.'),
        x('- Die Pause (Esc, Start) zeigt deinen Build und alle Werte.', '- Pause (Esc, Start) shows your build and all stats.'),
      ];
    },
  },
  {
    id: 'chars', de: 'Figuren', en: 'Characters', title: ['Figuren', 'Characters'],
    build: (c) => {
      const out: string[] = [c.x('Jede Figur hat eine Startwaffe, eigene Werte und einen Bonus, der mit der Stufe im Lauf wächst. Neue Figuren schaltest du über Erfolge frei und kaufst sie mit Gold.', 'Each character has a starting weapon, own stats and a bonus that grows with their level during a run. New characters are unlocked through achievements and bought with gold.'), ''];
      for (const ch of CHARACTERS) {
        const b = ch.bonus;
        const st = Object.entries(ch.stats).map(([k, v]) => delta(k as StatKey, v as number, c.lang));
        out.push(`## ${c.img('char_' + ch.id, t(`c.${ch.id}.name`), 48)} ${t(`c.${ch.id}.name`)}`, '',
          `*${t(`c.${ch.id}.style`)}*`, '', t(`c.${ch.id}.bio`), '',
          `| | |`, '|---|---|',
          `| ${c.x('Startwaffe', 'Starting weapon')} | ${c.img('icon_w_' + ch.weapon, wName(ch.weapon), 24)} ${c.link('weapons', wName(ch.weapon))} |`,
          `| ${c.x('Werte', 'Stats')} | ${st.length ? st.join(', ') : c.x('ausgewogen', 'balanced')} |`,
          `| ${c.x('Wachsender Bonus', 'Growing bonus')} | ${c.x(`${delta(b.stat, b.per, c.lang)} je ${b.every} Stufe(n), höchstens ${delta(b.stat, b.max, c.lang)}`, `${delta(b.stat, b.per, c.lang)} per ${b.every} level(s), at most ${delta(b.stat, b.max, c.lang)}`)} |`,
          `| ${c.x('Freischaltung', 'Unlock')} | ${unlockOf(ch.unlock, c)} |`,
          `| ${c.x('Preis', 'Price')} | ${ch.price ? ch.price + ' ' + c.x('Gold', 'gold') : '–'} |`, '');
      }
      return out;
    },
  },
  {
    id: 'weapons', de: 'Waffen', en: 'Weapons', title: ['Waffen', 'Weapons'],
    build: (c) => {
      const cols = ['dmg', 'cooldown', 'amount', 'area', 'speed', 'duration', 'pierce', 'extra'] as const;
      const out: string[] = [
        c.x(`Alle Waffen feuern von selbst. Die Tabellen zeigen die Grundwerte je Stufe, vor Boni durch Passive, Figur und Shop. Abklingzeit und Dauer in Sekunden.`, `All weapons fire on their own. The tables show base values per level, before bonuses from passives, character and shop. Cooldown and duration in seconds.`),
        '', c.x('**Übersicht:** ', '**Overview:** ') + WEAPONS.filter((w) => !w.special).map((w) => `[${wName(w.id)}](#${anchor(wName(w.id))})`).join(' · '), '',
      ];
      for (const w of WEAPONS.filter((q) => !q.special)) {
        out.push(`## ${c.img(wIcon(w), wName(w.id), 32)} ${wName(w.id)}`, '', t(`w.${w.id}.desc`), '',
          `- ${c.x('Element', 'Element')}: ${[c.img('icon_el_' + w.element, '', 16), c.link('elements', t('el.' + w.element))].filter(Boolean).join(' ')}`,
          `- ${c.x('Muster', 'Pattern')}: ${(BEHAVIOR[w.behavior] ?? [w.behavior, w.behavior])[c.lang === 'de' ? 0 : 1]}`,
          `- ${c.x('Freischaltung', 'Unlock')}: ${unlockOf(w.unlock, c)}`);
        if (w.evo) out.push(`- ${c.x('Evolution', 'Evolution')}: ${c.x('mit', 'with')} ${c.img('icon_p_' + w.evo.passive, '', 16)} ${c.link('passives', t(`p.${w.evo.passive}.name`))} → ${c.img(wIcon(WEAPONS.find((q) => q.id === w.evo!.into)!), '', 16)} **${c.link('evos', wName(w.evo.into))}**`);
        const fus = FUSIONS.filter((f) => f.a === w.id || f.b === w.id);
        for (const f of fus) out.push(`- ${c.x('Fusion', 'Fusion')}: ${c.x('mit', 'with')} ${wName(f.a === w.id ? f.b : f.a)} → **${c.link('evos', wName(f.into))}**`);
        const rows = Array.from({ length: MAX_WEAPON_LEVEL }, (_, i) => weaponRaw(w, i + 1));
        const shown = cols.filter((k) => rows.some((r) => r[k] !== 0)); // Spalten ohne Bedeutung für diese Waffe weglassen
        out.push('', `| ${c.x('Stufe', 'Level')} | ${shown.map((k) => t('wst.' + k)).join(' | ')} |`, `|---|${shown.map(() => '---:').join('|')}|`);
        rows.forEach((s, i) => out.push(`| ${i + 1} | ${shown.map((k) => num(s[k], c.lang)).join(' | ')} |`));
        out.push('');
      }
      return out;
    },
  },
  {
    id: 'evos', de: 'Evolutionen-und-Fusionen', en: 'Evolutions-and-Fusions', title: ['Evolutionen und Fusionen', 'Evolutions and Fusions'],
    build: (c) => {
      const out = [c.x('## Evolutionen', '## Evolutions'), '',
        c.x(`Waffe auf Stufe ${MAX_WEAPON_LEVEL} plus passendes Passiv, dann eine Boss-Truhe öffnen.`, `Weapon at level ${MAX_WEAPON_LEVEL} plus the matching passive, then open a boss chest.`), '',
        `| | ${c.x('Evolution', 'Evolution')} | ${c.x('aus', 'from')} | ${c.x('Passiv', 'Passive')} | ${t('wst.dmg')} | ${t('wst.cooldown')} | ${t('wst.amount')} | ${c.x('Wirkung', 'Effect')} |`, '|---|---|---|---|---:|---:|---:|---|'];
      for (const e of WEAPONS.filter((q) => q.special === 'evo')) {
        const b = evoBase(e.id)!; const s = weaponRaw(e, 1);
        out.push(`| ${c.img(wIcon(e), wName(e.id), 32)} | **${wName(e.id)}** | ${c.link('weapons', wName(b.id))} | ${c.img('icon_p_' + b.evo!.passive, '', 16)} ${t(`p.${b.evo!.passive}.name`)} | ${num(s.dmg, c.lang)} | ${num(s.cooldown, c.lang)} | ${num(s.amount, c.lang)} | ${t(`w.${e.id}.desc`)} |`);
      }
      out.push('', c.x('## Fusionen', '## Fusions'), '',
        c.x(`Beide Waffen auf Stufe ${MAX_WEAPON_LEVEL}: Die Fusion erscheint als erste Karte beim Level-up und ersetzt beide Waffen.`, `Both weapons at level ${MAX_WEAPON_LEVEL}: the fusion appears as the first level-up card and replaces both weapons.`), '',
        `| | ${c.x('Fusion', 'Fusion')} | ${c.x('aus', 'from')} | ${t('wst.dmg')} | ${t('wst.cooldown')} | ${t('wst.amount')} | ${c.x('Wirkung', 'Effect')} |`, '|---|---|---|---:|---:|---:|---|');
      for (const f of FUSIONS) {
        const w = WEAPONS.find((q) => q.id === f.into)!; const s = weaponRaw(w, 1);
        out.push(`| ${c.img(wIcon(w), wName(w.id), 32)} | **${wName(w.id)}** | ${wName(f.a)} + ${wName(f.b)} | ${num(s.dmg, c.lang)} | ${num(s.cooldown, c.lang)} | ${num(s.amount, c.lang)} | ${t(`w.${w.id}.desc`)} |`);
      }
      return out;
    },
  },
  {
    id: 'passives', de: 'Passive', en: 'Passives', title: ['Passive', 'Passives'],
    build: (c) => {
      const out = [c.x('Passive verbessern einen Wert für den ganzen Lauf. Jedes gehört außerdem zu einer Evolution.', 'Passives improve one stat for the whole run. Each one is also part of an evolution.'), '',
        `| | ${c.x('Passiv', 'Passive')} | ${c.x('Stufe 1–5 (Summe)', 'Level 1–5 (total)')} | ${c.x('Evolution für', 'Evolves')} | ${c.x('Freischaltung', 'Unlock')} |`, '|---|---|---|---|---|'];
      for (const p of PASSIVES) {
        let sum = 0; const steps = p.per.map((v) => { sum += v; return delta(p.stat, sum, c.lang); });
        const evos = WEAPONS.filter((w) => w.evo?.passive === p.id).map((w) => `${wName(w.id)} → ${wName(w.evo!.into)}`);
        out.push(`| ${c.img('icon_p_' + p.id, t(`p.${p.id}.name`), 32)} | **${t(`p.${p.id}.name`)}**<br>${t(`p.${p.id}.desc`)} | ${steps.join('<br>')} | ${evos.join('<br>') || '–'} | ${unlockOf(p.unlock, c)} |`);
      }
      return out;
    },
  },
  {
    id: 'elements', de: 'Elemente', en: 'Elements', title: ['Elemente und Kombos', 'Elements and combos'],
    build: (c) => {
      const E: Record<string, [string, string]> = {
        fire: ['Brand: 3 s Schaden über Zeit (30 % des Treffers je Sekunde).', 'Burn: 3 s of damage over time (30 % of the hit per second).'],
        ice: ['Unterkühlung: verlangsamt 2,5 s; ab 5 Stapeln eingefroren für 1,3 s (nicht bei Bossen).', 'Chill: slows for 2.5 s; at 5 stacks the enemy freezes for 1.3 s (not bosses).'],
        volt: ['Schock für 2 s; löst Zerspringen und Netzwurm aus.', 'Shock for 2 s; triggers Shatter and Net Worm.'],
        virus: ['Infektion: stapelt bis 10, Schaden über Zeit je Stapel, 4 s.', 'Infection: stacks up to 10, damage over time per stack, 4 s.'],
        light: ['Blendung 3 s: +10 % erlittener Schaden, Fernkämpfer schießen nicht.', 'Blind for 3 s: +10 % damage taken, ranged enemies cannot shoot.'],
        shadow: ['Null-Marken (bis 5, je +5 % erlittener Schaden, 4 s). Gegner unter 8 % Leben werden hingerichtet (nicht Bosse).', 'Null marks (up to 5, +5 % damage taken each, 4 s). Enemies under 8 % health are executed (not bosses).'],
        wind: ['Rückstoß ×1,4; verteilt Brand auf Nachbarn.', 'Knockback ×1.4; spreads burn to neighbours.'],
      };
      const out = [c.x('Jede Waffe hat ein Element. Treffer hinterlassen einen Zustand, und manche Zustände reagieren miteinander. Alle Zustände werden mit dem Wert „Statuskraft“ stärker.', 'Every weapon has an element. Hits leave a status, and some statuses react with each other. All statuses scale with the “status power” stat.'), '',
        `| | ${c.x('Element', 'Element')} | ${c.x('Wirkung', 'Effect')} | ${c.x('Waffen', 'Weapons')} |`, '|---|---|---|---|'];
      for (const el of Object.keys(E)) out.push(`| ${c.img('icon_el_' + el, t('el.' + el), 24)} | **${t('el.' + el)}** | ${E[el][c.lang === 'de' ? 0 : 1]} | ${WEAPONS.filter((w) => !w.special && w.element === el).map((w) => wName(w.id)).join(', ') || '–'} |`);
      out.push('', c.x('## Kombos', '## Combos'), '', `| ${c.x('Kombo', 'Combo')} | ${c.x('Auslöser und Wirkung', 'Trigger and effect')} |`, '|---|---|');
      for (let i = 1; i <= 7; i++) out.push(`| **${t('combo.' + i)}** | ${t('combo.' + i + '.desc')} |`);
      return out;
    },
  },
  {
    id: 'enemies', de: 'Gegner', en: 'Enemies', title: ['Gegner', 'Enemies'],
    build: (c) => {
      const out = [c.x(`Leben und Schaden wachsen mit der Zeit (siehe ${c.link('stages')}). **Eliten** leuchten und haben ×${ELITE.hp} Leben, ×${ELITE.dmg} Schaden, ×${ELITE.xp} Erfahrung und lassen immer etwas fallen.`, `Health and damage grow over time (see ${c.link('stages')}). **Elites** glow and have ×${ELITE.hp} health, ×${ELITE.dmg} damage, ×${ELITE.xp} experience and always drop something.`), '',
        `| | ${c.x('Gegner', 'Enemy')} | ${c.x('Verhalten', 'Behaviour')} | ${t('stat.maxHp')} | ${c.x('Tempo', 'Speed')} | ${c.x('Schaden', 'Damage')} | XP | ${c.x('Sektoren', 'Sectors')} |`, '|---|---|---|---:|---:|---:|---:|---|'];
      for (const e of ENEMIES) {
        const st = STAGES.filter((s) => s.waves.some((w) => w.mix.some(([id]) => id === e.id)) || s.events.some((ev) => ev.enemy === e.id)).map((s) => t(`s.${s.id}.name`));
        out.push(`| ${c.img('enemy_' + e.id, t(`e.${e.id}.name`), 40)} | **${t(`e.${e.id}.name`)}**<br>${t(`e.${e.id}.desc`)} | ${(AI[e.ai] ?? [e.ai, e.ai])[c.lang === 'de' ? 0 : 1]}${e.armor ? `, ${c.x('Rüstung', 'armour')} ${e.armor}` : ''} | ${e.hp} | ${e.speed} | ${e.dmg} | ${e.xp} | ${st.join(', ') || c.x('nur von Bossen gerufen', 'summoned by bosses only')} |`);
      }
      return out;
    },
  },
  {
    id: 'bosses', de: 'Bosse', en: 'Bosses', title: ['Bosse', 'Bosses'],
    build: (c) => {
      const out = [c.x(`In jedem Sektor kommen drei Bosse: bei ${BOSS_TIMES.map((s) => s / 60).join(', ')} Minuten. Jeder Angriff wird vorher angezeigt (Ausrufezeichen, rote Linien und Kreise). Bei weniger Leben wechseln Bosse in die nächste Phase. Jeder Boss lässt eine Truhe fallen.`, `Each sector has three bosses: at minutes ${BOSS_TIMES.map((s) => s / 60).join(', ')}. Every attack is telegraphed (exclamation mark, red lines and circles). With less health, bosses enter their next phase. Every boss drops a chest.`), ''];
      for (const s of STAGES) {
        out.push(`## ${t(`s.${s.id}.name`)}`, '');
        s.bosses.forEach((id, i) => {
          const b = BOSSES.find((q) => q.id === id)!;
          out.push(`### ${c.img('boss_' + id, t(`b.${id}.name`), 64)} ${t(`b.${id}.name`)}${b.final ? c.x(' (Endgegner)', ' (final boss)') : ''}`, '',
            `${t(`b.${id}.desc`)} ${c.x(`Minute ${BOSS_TIMES[i] / 60}, ${b.hp} Leben, Tempo ${b.speed}, Kontaktschaden ${b.dmg}.`, `Minute ${BOSS_TIMES[i] / 60}, ${b.hp} health, speed ${b.speed}, contact damage ${b.dmg}.`)}`, '');
          for (const ph of b.phases) out.push(`- ${c.x(`ab ${Math.round(ph.below * 100)} % Leben, alle ${num(ph.every, c.lang)} s`, `from ${Math.round(ph.below * 100)} % health, every ${num(ph.every, c.lang)} s`)}: ${ph.attacks.map((a) => attack(a, c.x)).join(', ')}`);
          out.push('');
        });
      }
      return out;
    },
  },
  {
    id: 'stages', de: 'Sektoren', en: 'Sectors', title: ['Sektoren', 'Sectors'],
    build: (c) => {
      const out = [c.x(`Vier Sektoren mit eigener Besonderheit. Wer einen Sektor geschafft hat, kann ihn im **Hart-Modus** spielen: Leben ×${HARD.hp}, Schaden ×${HARD.dmg}, Tempo ×${HARD.speed}, Spawnrate ×${HARD.rate}, dafür Gold ×${HARD.gold}.`, `Four sectors, each with its own feature. Once you clear a sector you can play it in **hard mode**: health ×${HARD.hp}, damage ×${HARD.dmg}, speed ×${HARD.speed}, spawn rate ×${HARD.rate}, but gold ×${HARD.gold}.`), ''];
      for (const s of STAGES) {
        out.push(`## ${t(`s.${s.id}.name`)}`, '', floorImg(s.id, c.rel), '', `*${t(`s.${s.id}.desc`)}*`, '',
          `- ${c.x('Besonderheit', 'Feature')}: ${t(`s.${s.id}.feature`)}`,
          `- ${c.link('bosses', c.x('Bosse', 'Bosses'))}: ${s.bosses.map((b) => t(`b.${b}.name`)).join(', ')}`,
          `- ${c.link('relics', c.x('Relikte', 'Relics'))}: ${s.relics.map((r) => t(`r.${r}.name`)).join(', ')}`,
          `- ${c.x('Freischaltung', 'Unlock')}: ${unlockOf(s.unlock, c)}`, '',
          `| ${c.x('Minuten', 'Minutes')} | ${c.x('Gegner je s', 'Spawns/s')} | max. | ${c.x('Leben', 'Health')} | Elite | ${c.x('Mischung', 'Mix')} |`, '|---|---:|---:|---:|---:|---|');
        for (const w of s.waves) out.push(`| ${w.from}–${w.to} | ${num(w.rate[0], c.lang, 1)}–${num(w.rate[1], c.lang, 1)} | ${w.max} | ×${num(w.hp, c.lang, 1)} | ${num(w.elite * 100, c.lang, 1)} % | ${w.mix.map(([e]) => t(`e.${e}.name`)).join(', ')} |`);
        out.push('', `**${c.x('Ereignisse', 'Events')}:** ` + s.events.map((e) => `${fmtMin(e.at)} ${t('event.' + e.type)} (${e.n}× ${t(`e.${e.enemy}.name`)})`).join(' · '), '');
      }
      out.push(c.x('Spawnrate und Leben steigen zusätzlich über die Zeit: bis Minute 30 auf das 2,2-Fache bzw. das 1,4-Fache.', 'Spawn rate and health also rise over time: by minute 30 to 2.2× and 1.4× respectively.'));
      return out;
    },
  },
  {
    id: 'relics', de: 'Relikte-und-Gegenstaende', en: 'Relics-and-Items', title: ['Relikte und Gegenstände', 'Relics and items'],
    build: (c) => {
      const out = [c.x(`## Relikte`, '## Relics'), '',
        c.x(`In jedem Lauf liegt das erste noch nicht gefundene Relikt des Sektors versteckt, ${RELIC_DISTANCE[0]}–${RELIC_DISTANCE[1]} Pixel vom Start. Ein Pfeil am Bildrand zeigt die Richtung. Gefundene Relikte wirken dauerhaft.`, `Each run hides the sector’s first relic you have not found yet, ${RELIC_DISTANCE[0]}–${RELIC_DISTANCE[1]} pixels from the start. An arrow at the screen edge points the way. Found relics are permanent.`), '',
        `| | ${c.x('Relikt', 'Relic')} | ${c.x('Sektor', 'Sector')} | ${c.x('Wirkung', 'Effect')} | ${c.x('Voraussetzung', 'Requires')} |`, '|---|---|---|---|---|'];
      for (const r of RELICS) out.push(`| ${c.img('icon_r_' + r.id, t(`r.${r.id}.name`), 32)} | **${t(`r.${r.id}.name`)}** | ${t(`s.${r.stage}.name`)} | ${t(`r.${r.id}.desc`)} | ${r.unlock ? unlockOf(r.unlock, c) : '–'} |`);
      out.push('', c.x('## Gegenstände am Boden', '## Items on the ground'), '',
        `| | ${c.x('Gegenstand', 'Item')} | ${c.x('Chance je Gegner', 'Chance per enemy')} | ${c.x('Wirkung', 'Effect')} |`, '|---|---|---:|---|');
      for (const it of ITEMS) {
        const req = it.requires ? RELICS.find((r) => r.effect === it.requires) : undefined;
        out.push(`| ${c.img(sprites.has(it.sprite) || sprites.has(it.sprite + '_0') ? it.sprite : 'icon_i_' + it.id, t(`i.${it.id}.name`), 24)} | **${t(`i.${it.id}.name`)}** | ${it.chance ? num(it.chance * 100, c.lang, 2) + ' %' : c.x('Boss, Elite-Jagd', 'boss, elite hunt')} | ${t(`i.${it.id}.desc`)}${req ? c.x(` (nach dem Relikt ${t(`r.${req.id}.name`)})`, ` (after the relic ${t(`r.${req.id}.name`)})`) : ''} |`);
      }
      out.push('', c.x(`Die Chancen steigen mit Glück. Werte: Heilung ${ITEM_VALUES.heal}, Goldbeutel ${ITEM_VALUES.gold}, Münze ${ITEM_VALUES.coin}, Zeitstopp ${ITEM_VALUES.freeze} s, Formatierung ${ITEM_VALUES.bombDmg} Schaden.`, `Chances rise with luck. Values: heal ${ITEM_VALUES.heal}, gold bag ${ITEM_VALUES.gold}, coin ${ITEM_VALUES.coin}, time stop ${ITEM_VALUES.freeze} s, format ${ITEM_VALUES.bombDmg} damage.`));
      return out;
    },
  },
  {
    id: 'shop', de: 'Shop', en: 'Shop', title: ['Shop', 'Shop'],
    build: (c) => {
      const out = [c.x('Gold aus den Läufen kaufst du hier in dauerhafte Verbesserungen um. Im Shop kannst du alles zurückgeben und bekommst das Gold voll zurück.', 'Gold from your runs buys permanent upgrades here. You can refund everything in the shop for the full gold.'), '',
        `| ${c.x('Verbesserung', 'Upgrade')} | ${c.x('je Stufe', 'per level')} | ${c.x('Stufen', 'Levels')} | ${c.x('Preise', 'Prices')} | ${c.x('Summe', 'Total')} |`, '|---|---|---:|---|---:|'];
      for (const s of SHOP) {
        const prices = Array.from({ length: s.max }, (_, i) => shopPrice(s, i));
        const eff = s.stat ? delta(s.stat, s.per, c.lang) : c.x(`+${s.per} Ladung`, `+${s.per} charge`);
        out.push(`| **${t('shop.' + s.id)}** | ${eff} | ${s.max} | ${prices.join(' / ')} | ${prices.reduce((a, b) => a + b, 0)} |`);
      }
      return out;
    },
  },
  {
    id: 'ach', de: 'Erfolge', en: 'Achievements', title: ['Erfolge', 'Achievements'],
    build: (c) => {
      const TYPE: Record<string, [string, string, string]> = { char: ['Figur', 'Character', 'c'], weapon: ['Waffe', 'Weapon', 'w'], stage: ['Sektor', 'Sector', 's'], relic: ['Relikt', 'Relic', 'r'], passive: ['Passiv', 'Passive', 'p'] };
      const out = [c.x(`${ACHIEVEMENTS.length} Erfolge. Viele schalten Figuren, Waffen, Passive, Relikte oder Sektoren frei, alle geben Gold.`, `${ACHIEVEMENTS.length} achievements. Many unlock characters, weapons, passives, relics or sectors, all give gold.`), '',
        `| ${c.x('Erfolg', 'Achievement')} | ${c.x('Bedingung', 'Condition')} | ${c.x('Gold', 'Gold')} | ${c.x('Schaltet frei', 'Unlocks')} |`, '|---|---|---:|---|'];
      for (const a of ACHIEVEMENTS) {
        const u = a.unlocks; const ty = u ? TYPE[u.type] : undefined;
        out.push(`| <a id="${a.id}"></a>**${t('achn.' + a.id)}** | ${achText(a)} | ${a.gold} | ${u && ty ? `${ty[c.lang === 'de' ? 0 : 1]}: ${t(`${ty[2]}.${u.id}.name`)}` : '–'} |`);
      }
      return out;
    },
  },
];

/** Anker wie GitHub: klein, Leerzeichen zu -, Satzzeichen weg */
function anchor(s: string): string { return s.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s+/g, '-'); }

function buildLang(lang: Lang): void {
  setLang(lang);
  const dir = lang === 'de' ? 'wiki' : 'wiki/en';
  const rel = lang === 'de' ? '' : '../';
  const x = (de: string, en: string) => (lang === 'de' ? de : en);
  const file = (p: Page) => (lang === 'de' ? p.de : p.en) + '.md';
  const title = (p: Page) => p.title[lang === 'de' ? 0 : 1];
  const link = (id: string, text?: string) => { const p = PAGES.find((q) => q.id === id)!; return `[${text ?? title(p)}](${file(p)})`; };
  const ctx: Ctx = { lang, x, rel, link, img: (k, a, s) => img(k, a, rel, s) };
  for (const p of PAGES) {
    const nav = p.id === 'home' ? '' : `[${x('Wiki-Start', 'Wiki home')}](README.md) · ${PAGES.filter((q) => q.id !== 'home').map((q) => (q === p ? `**${title(q)}**` : link(q.id))).join(' · ')}\n\n`;
    const head = `<!-- ${x('Automatisch erzeugt mit npm run wiki – nicht von Hand bearbeiten', 'Generated by npm run wiki – do not edit by hand')} -->\n\n# ${title(p)}\n\n`;
    files.set(`${dir}/${file(p)}`, head + nav + p.build(ctx).join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n');
  }
}

buildLang('de');
buildLang('en');
writeImages();

// Missing keys show up as the key itself – fail loudly
const missing = new Set<string>();
for (const [p, body] of files) if (typeof body === 'string') for (const m of body.matchAll(/\b(?:[cwpebsri]|el|achn|wst|stat|combo|event|shop)\.[a-z_]+(?:\.[a-z]+)?\b/g)) if (!/\.(md|png)$/.test(m[0])) missing.add(`${p}: ${m[0]}`);
if (missing.size) { console.error('Fehlende Texte im Wiki:\n' + [...missing].slice(0, 20).join('\n')); process.exit(1); }

if (CHECK) {
  // Bilder nur auf Vorhandensein prüfen: PNG-Bytes können je nach zlib-Version abweichen
  const stale = [...files].filter(([p, b]) => !existsSync(join(root, p)) || (typeof b === 'string' && readFileSync(join(root, p), 'utf8') !== b));
  const extra = existsSync(join(root, 'wiki/img')) ? readdirSync(join(root, 'wiki/img')).filter((f) => !files.has('wiki/img/' + f)) : [];
  if (stale.length || extra.length) { console.error(`Wiki veraltet: ${[...stale.map(([p]) => p), ...extra].slice(0, 10).join(', ')} … Bitte npm run wiki ausführen.`); process.exit(1); }
  console.log('Wiki aktuell.');
} else {
  rmSync(join(root, 'wiki'), { recursive: true, force: true });
  for (const [p, b] of files) { mkdirSync(dirname(join(root, p)), { recursive: true }); writeFileSync(join(root, p), b); }
  console.log(`Wiki geschrieben: ${[...files.keys()].filter((p) => p.endsWith('.md')).length} Seiten, ${used.size} Bilder`);
}
