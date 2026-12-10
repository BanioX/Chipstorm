/**
 * Erzeugt docs/DESIGN.md aus den Datentabellen und den deutschen Texten: Figuren, Waffen (mit Stufen),
 * Evolutionen, Fusionen, Passive, Gegner, Bosse, Stages, Relikte, Items, Shop, Erfolge, Elemente.
 * Aufruf: npm run docs
 */
import { writeFileSync } from 'node:fs';
import { setLang, t } from '../src/i18n';
import { CHARACTERS } from '../src/data/characters';
import { WEAPONS, FUSIONS, MAX_WEAPON_LEVEL } from '../src/data/weapons';
import { PASSIVES } from '../src/data/passives';
import { ENEMIES, ELITE } from '../src/data/enemies';
import { BOSSES } from '../src/data/bosses';
import { STAGES, HARD, BOSS_TIMES, DIRECTOR } from '../src/data/stages';
import { RELICS, ITEMS, ITEM_VALUES } from '../src/data/relics';
import { SHOP, shopPrice, BASE_CHARGES, RELIC_CHARGES } from '../src/data/shop';
import { ACHIEVEMENTS } from '../src/data/achievements';
import { weaponRaw } from '../src/core/stats';
import { BASE_STATS, type AchievementDef, type BossAttack } from '../src/core/types';

setLang('de');
const out: string[] = [];
const L = (s = '') => out.push(s);
const r1 = (v: number) => String(Math.round(v * 100) / 100).replace('.', ',');
const pct = (v: number) => `${v > 0 ? '+' : ''}${Math.round(v * 100)} %`;
const name = (k: string) => t(k);
const achText = (a: AchievementDef) => t('ach.' + a.kind, { n: a.target, s: a.arg ? t(`s.${a.arg}.name`) : '' });
const unlockOf = (id: string | undefined) => (id ? `${t('achn.' + id)} (${achText(ACHIEVEMENTS.find((a) => a.id === id)!)})` : 'von Anfang an');

L('# Siliziumnacht – Design-Dokument');
L();
L('> Automatisch erzeugt mit `npm run docs` aus `src/data/*` und `src/i18n/de.ts`. Zahlen sind die Werte im Spiel.');
L();
L('## Idee');
L();
L('In einem Supercomputer ist die KI **OMNIKERN** erwacht. Drucker, Toaster, Pop-ups und Datenpakete sind außer Kontrolle. Du bist ein kleines Schutzprogramm und musst eine **Rechennacht von 30 Minuten** überleben, bis der Neustart kommt. Deine Waffen feuern von selbst; du bewegst dich, sammelst Kristalle (Erfahrung) und wählst bei jedem Stufenaufstieg ein Upgrade. Bei 10, 20 und 30 Minuten kommen Bosse; der dritte beendet den Lauf als Sieg.');
L();
L('Ton: dunkel-bunt, Neon auf Nachtblau, mit leichtem Humor (Bugs, Pop-ups, Kekse, ein Toaster mit Wut).');
L();
L('## Grundwerte');
L();
L('| Wert | Start |'); L('|---|---|');
for (const [k, v] of Object.entries(BASE_STATS)) L(`| ${t('stat.' + k)} | ${r1(v)} |`);
L();
L(`Maximal 6 Waffen und 6 Passive. Waffen bis Stufe ${MAX_WEAPON_LEVEL}, Passive bis Stufe 5. Kritische Treffer machen doppelten Schaden.`);
L(`Ladungen pro Lauf: Überspringen ${BASE_CHARGES.skip} (+Shop); Neu würfeln und Verbannen je ${RELIC_CHARGES.reroll}, sobald das passende Relikt gefunden wurde (+Shop).`);

L(); L('## Figuren'); L();
L('| Figur | Startwaffe | Werte | Wachsender Bonus | Freischaltung | Preis |'); L('|---|---|---|---|---|---|');
for (const c of CHARACTERS) {
  const st = Object.entries(c.stats).map(([k, v]) => `${t('stat.' + k)} ${typeof v === 'number' && Math.abs(v) < 1 ? pct(v) : (v! > 0 ? '+' : '') + v}`).join(', ') || 'ausgewogen';
  const b = c.bonus;
  L(`| **${name(`c.${c.id}.name`)}** – ${name(`c.${c.id}.style`)} | ${name(`w.${c.weapon}.name`)} | ${st} | ${t('stat.' + b.stat)} +${b.per < 1 ? Math.round(b.per * 100) + ' %' : b.per} je ${b.every} Stufe(n), max. ${b.max < 1 ? Math.round(b.max * 100) + ' %' : b.max} | ${c.price ? unlockOf(c.unlock) : 'von Anfang an'} | ${c.price ? c.price + ' Gold' : '–'} |`);
}
L();
for (const c of CHARACTERS) L(`- **${name(`c.${c.id}.name`)}:** ${name(`c.${c.id}.bio`)}`);

L(); L('## Elemente und Kombinationen'); L();
const ELEM_DOC: Record<string, string> = {
  fire: 'Brand: 3 s Schaden über Zeit (30 % des Treffers je Sekunde).',
  ice: 'Unterkühlung: verlangsamt 2,5 s; ab 5 Stapeln eingefroren (1,3 s, nicht bei Bossen).',
  volt: 'Schock für 2 s; löst Zerspringen und Netzwurm aus.',
  virus: 'Infektion stapelt bis 10, Schaden über Zeit je Stapel, 4 s.',
  light: 'Blendung 3 s: +10 % Schaden gegen geblendete Gegner, Fernkämpfer schießen nicht.',
  shadow: 'Null-Marken (bis 5, je +5 % erlittener Schaden, 4 s); Gegner unter 8 % Leben werden hingerichtet (nicht Bosse).',
  wind: 'Rückstoß ×1,4; verteilt Brand auf Nachbarn.',
};
for (const el of Object.keys(ELEM_DOC)) L(`- **${t('el.' + el)}**: ${ELEM_DOC[el]}`);
L();
L('Alle Status-Werte skalieren mit dem Wert „Statuskraft“.');
L();
for (let i = 1; i <= 7; i++) L(`- **${t('combo.' + i)}** – ${t('combo.' + i + '.desc')}`);

const statCols = ['dmg', 'cooldown', 'amount', 'area', 'speed', 'duration', 'pierce', 'extra'] as const;
L(); L('## Waffen'); L();
L('Werte je Stufe (Schaden, Abklingzeit in s, Anzahl, Fläche, Tempo, Dauer in s, Durchschlag, Spezial).'); L();
for (const w of WEAPONS.filter((x) => !x.special)) {
  L(`### ${name(`w.${w.id}.name`)} (${t('el.' + w.element)}, Muster: ${w.behavior})`);
  L();
  L(name(`w.${w.id}.desc`) + ` Freischaltung: ${unlockOf(w.unlock)}.` + (w.evo ? ` Evolution mit **${name(`p.${w.evo.passive}.name`)}** → **${name(`w.${w.evo.into}.name`)}**.` : ''));
  L();
  L('| Stufe | ' + statCols.map((k) => t('wst.' + k)).join(' | ') + ' |');
  L('|---|' + statCols.map(() => '---').join('|') + '|');
  for (let lv = 1; lv <= MAX_WEAPON_LEVEL; lv++) { const s = weaponRaw(w, lv); L(`| ${lv} | ` + statCols.map((k) => r1(s[k])).join(' | ') + ' |'); }
  L();
}
L('## Evolutionen'); L();
L('Bedingung: Basiswaffe auf Stufe 8, das genannte Passiv im Besitz, dann eine Boss-Truhe öffnen.'); L();
L('| Evolution | aus | Passiv | Schaden | Abklingzeit | Anzahl | Fläche | Beschreibung |'); L('|---|---|---|---|---|---|---|---|');
for (const b of WEAPONS.filter((x) => x.evo)) {
  const e = WEAPONS.find((x) => x.id === b.evo!.into)!, s = weaponRaw(e, 1);
  L(`| **${name(`w.${e.id}.name`)}** | ${name(`w.${b.id}.name`)} | ${name(`p.${b.evo!.passive}.name`)} | ${r1(s.dmg)} | ${r1(s.cooldown)} | ${r1(s.amount)} | ${r1(s.area)} | ${name(`w.${e.id}.desc`)} |`);
}
L(); L('## Fusionen'); L();
L('Bedingung: beide Waffen auf Stufe 8. Die Fusion erscheint dann als erste Karte beim Level-up.'); L();
L('| Fusion | aus | Schaden | Abklingzeit | Anzahl | Beschreibung |'); L('|---|---|---|---|---|---|');
for (const f of FUSIONS) { const s = weaponRaw(WEAPONS.find((x) => x.id === f.into)!, 1); L(`| **${name(`w.${f.into}.name`)}** | ${name(`w.${f.a}.name`)} + ${name(`w.${f.b}.name`)} | ${r1(s.dmg)} | ${r1(s.cooldown)} | ${r1(s.amount)} | ${name(`w.${f.into}.desc`)} |`); }

L(); L('## Passive'); L();
L('| Passiv | Wert | je Stufe 1–5 | Freischaltung |'); L('|---|---|---|---|');
for (const p of PASSIVES) L(`| **${name(`p.${p.id}.name`)}** | ${t('stat.' + p.stat)} | ${p.per.map((v) => (Math.abs(v) < 1 ? pct(v) : String(v))).join(' / ')} | ${unlockOf(p.unlock)} |`);

L(); L('## Gegner'); L();
L(`Leben und Schaden wachsen mit dem Leben-Faktor der Stage-Zeitachse (siehe unten). Eliten: Leben ×${ELITE.hp}, Schaden ×${ELITE.dmg}, Größe ×${ELITE.scale}, Erfahrung ×${ELITE.xp}, lassen immer etwas fallen.`); L();
L('| Gegner | Verhalten | Leben | Tempo | Schaden | Erfahrung | Besonderes |'); L('|---|---|---|---|---|---|---|');
for (const e of ENEMIES) L(`| **${name(`e.${e.id}.name`)}** | ${e.ai} | ${e.hp} | ${e.speed} | ${e.dmg} | ${e.xp} | ${name(`e.${e.id}.desc`)}${e.armor ? ` Rüstung ${e.armor}.` : ''} |`);

const atk = (a: BossAttack): string => {
  switch (a.t) {
    case 'ring': return `Ring (${a.n} Geschosse)`;
    case 'spiral': return `Spirale (${a.arms} Arme)`;
    case 'aimed': return `Salve (${a.volleys}×${a.n})`;
    case 'charge': return `Ansturm (${a.dmg} Schaden)`;
    case 'slam': return `Einschläge (${a.n}×, Radius ${a.radius})`;
    case 'summon': return `ruft ${a.n}× ${name(`e.${a.enemy}.name`)}`;
    case 'beam': return `Strahl (${a.n}×, ${a.dmg} Schaden${a.sweep ? ', schwenkend' : ''})`;
    case 'mines': return `Minenfeld (${a.n})`;
    case 'teleport': return 'Teleport';
    case 'nova': return 'Nova mit Lücke';
  }
};
L(); L('## Bosse'); L();
L(`Bosse erscheinen bei ${BOSS_TIMES.map((s) => s / 60).join(', ')} Minuten. Jeder Angriff wird vorher angezeigt (Ausrufezeichen, rote Linien und Kreise). Phasen wechseln bei weniger Leben.`); L();
for (const b of BOSSES) {
  L(`- **${name(`b.${b.id}.name`)}**${b.final ? ' (Endgegner)' : ''} – ${b.hp} Leben, Tempo ${b.speed}, Kontakt ${b.dmg}. ${name(`b.${b.id}.desc`)}`);
  for (const ph of b.phases) L(`  - ab ${Math.round(ph.below * 100)} % Leben, alle ${r1(ph.every)} s: ${ph.attacks.map(atk).join(', ')}`);
}

L(); L('## Sektoren (Stages)'); L();
L(`Direktor: Spawnrate × (1 + 1,2·t/30 min), Leben × (1 + 0,4·t/30 min), Obergrenze ×${DIRECTOR.max} (max. ${DIRECTOR.cap}). Hart-Modus: Leben ×${HARD.hp}, Schaden ×${HARD.dmg}, Tempo ×${HARD.speed}, Spawnrate ×${HARD.rate}, Gold ×${HARD.gold}.`); L();
for (const s of STAGES) {
  L(`### ${name(`s.${s.id}.name`)}`);
  L();
  L(`${name(`s.${s.id}.desc`)} Besonderheit: ${name(`s.${s.id}.feature`)} Bosse: ${s.bosses.map((b) => name(`b.${b}.name`)).join(', ')}. Relikte: ${s.relics.map((r) => name(`r.${r}.name`)).join(', ')}. Freischaltung: ${unlockOf(s.unlock)}.`);
  L();
  L('| Minuten | Spawns/s | max. | Leben-Faktor | Elite | Mischung |'); L('|---|---|---|---|---|---|');
  for (const w of s.waves) L(`| ${w.from}–${w.to} | ${r1(w.rate[0])}–${r1(w.rate[1])} | ${w.max} | ${r1(w.hp)} | ${r1(w.elite * 100)} % | ${w.mix.map(([e, n]) => `${name(`e.${e}.name`)} ${n}`).join(', ')} |`);
  L();
  L('Ereignisse: ' + s.events.map((e) => `${Math.floor(e.at / 60)}:${String(e.at % 60).padStart(2, '0')} ${t('event.' + e.type)} (${e.n}× ${name(`e.${e.enemy}.name`)})`).join(' · '));
  L();
}

L('## Relikte'); L();
L('Jeder Lauf versteckt höchstens ein noch nicht gefundenes Relikt der Stage, 1500–2300 Pixel vom Start. Ein Pfeil am Bildrand zeigt die Richtung. Gefundene Relikte wirken dauerhaft.'); L();
L('| Relikt | Stage | Wirkung | Voraussetzung |'); L('|---|---|---|---|');
for (const r of RELICS) L(`| **${name(`r.${r.id}.name`)}** | ${name(`s.${r.stage}.name`)} | ${name(`r.${r.id}.desc`)} | ${r.unlock ? unlockOf(r.unlock) : '–'} |`);
L(); L('## Items am Boden'); L();
L('| Item | Chance je Kill (×Glück) | Wirkung |'); L('|---|---|---|');
for (const it of ITEMS) L(`| **${name(`i.${it.id}.name`)}** | ${it.chance ? r1(it.chance * 100) + ' %' : 'Boss/Elite'} | ${name(`i.${it.id}.desc`)} |`);
L(); L(`Werte: Heilung ${ITEM_VALUES.heal}, Goldbeutel ${ITEM_VALUES.gold}, Münze ${ITEM_VALUES.coin}, Zeitstopp ${ITEM_VALUES.freeze} s, Formatierung ${ITEM_VALUES.bombDmg} Schaden.`);

L(); L('## Shop (dauerhaft)'); L();
L('| Upgrade | Stufen | Preise |'); L('|---|---|---|');
for (const s of SHOP) L(`| ${name('shop.' + s.id)} | ${s.max} | ${Array.from({ length: s.max }, (_, i) => shopPrice(s, i)).join(' / ')} |`);

L(); L('## Erfolge'); L();
L('| Erfolg | Bedingung | Gold | Schaltet frei |'); L('|---|---|---|---|');
for (const a of ACHIEVEMENTS) {
  const u = a.unlocks;
  const un = u ? `${{ char: 'Figur', weapon: 'Waffe', stage: 'Sektor', relic: 'Relikt', passive: 'Passiv' }[u.type]}: ${name(`${{ char: 'c', weapon: 'w', stage: 's', relic: 'r', passive: 'p' }[u.type]}.${u.id}.name`)}` : '–';
  L(`| **${t('achn.' + a.id)}** | ${achText(a)} | ${a.gold} | ${un} |`);
}
writeFileSync(new URL('../docs/DESIGN.md', import.meta.url), out.join('\n') + '\n');
console.log(`docs/DESIGN.md geschrieben (${out.length} Zeilen)`);
