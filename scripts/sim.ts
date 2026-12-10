/**
 * Balance-Simulation ohne Grafik, schneller als Echtzeit. Ein Bot spielt jede Figur viele Male.
 * Profile: "first" = erster Lauf (ungeübt, ohne Shop/Relikte, nur Startfreischaltungen),
 *          "good"  = geübter Spieler mit mittlerem Shop-Ausbau, allen Waffen und den Relikten der Stage.
 * Aufruf: npm run sim -- [--runs 12] [--profile first,good] [--stages hall] [--chars all] [--out docs/BALANCE.md] [--json out.json]
 * Läuft parallel über alle Kerne (Kindprozesse).
 */
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { World, type RunConfig } from '../src/core/world';
import { botSteer, botChoose } from '../src/core/bot';
import { CHARACTERS } from '../src/data/characters';
import { STAGES, RUN_LENGTH } from '../src/data/stages';
import { WEAPONS } from '../src/data/weapons';
import { PASSIVES } from '../src/data/passives';
import { RELICS } from '../src/data/relics';

interface Job { char: string; stage: string; profile: 'first' | 'good'; seed: number; hard: boolean; }
interface Result extends Job { time: number; won: boolean; level: number; kills: number; damage: Record<string, number>; evos: string[]; fusions: string[]; weapons: string[]; maxE: number; worstMs: number; }

const GOOD_SHOP = { s_might: 3, s_maxhp: 3, s_armor: 2, s_regen: 2, s_cooldown: 1, s_area: 2, s_growth: 2, s_magnet: 2, s_revive: 1, s_luck: 1, s_move: 1 };

function runJob(j: Job): Result {
  const good = j.profile === 'good';
  const cfg: RunConfig = {
    char: j.char, stage: j.stage, hard: j.hard, seed: j.seed,
    shop: good ? GOOD_SHOP : {},
    relics: good ? RELICS.filter((r) => r.stage === 'hall' || r.stage === j.stage).map((r) => r.id) : [],
    unlockedWeapons: good ? WEAPONS.filter((w) => w.unlock).map((w) => w.id) : [],
    unlockedPassives: good ? PASSIVES.filter((p) => p.unlock).map((p) => p.id) : [],
    relicToFind: null,
  };
  const w = new World(cfg);
  const skill = good ? 1 : 0.25;
  let maxE = 0, worst = 0;
  const dt = 1 / 60;
  while (!w.over && w.time < RUN_LENGTH + 120) {
    botSteer(w, { skill });
    const t0 = performance.now();
    w.update(dt);
    const ms = performance.now() - t0; if (ms > worst) worst = ms;
    w.fx.clear();
    botChoose(w, { skill });
    if (w.eCount > maxE) maxE = w.eCount;
  }
  return { ...j, time: w.time, won: w.won, level: w.level, kills: w.run.kills, damage: w.run.damage, evos: w.run.evolutions, fusions: w.run.fusions,
    weapons: w.weapons.map((x) => x.def.id), maxE, worstMs: worst };
}

// ---------- Kindprozess ----------
if (process.argv[2] === '--worker') {
  const jobs: Job[] = JSON.parse(process.argv[3]);
  const out = jobs.map(runJob);
  process.stdout.write(JSON.stringify(out));
  process.exit(0);
}

// ---------- Steuerung ----------
const arg = (k: string, d: string) => { const i = process.argv.indexOf('--' + k); return i >= 0 ? process.argv[i + 1] : d; };
const runs = Number(arg('runs', '10'));
const profiles = arg('profile', 'first,good').split(',') as Job['profile'][];
const stages = arg('stages', 'hall') === 'all' ? STAGES.map((s) => s.id) : arg('stages', 'hall').split(',');
const chars = arg('chars', 'all') === 'all' ? CHARACTERS.map((c) => c.id) : arg('chars', 'all').split(',');
const hard = process.argv.includes('--hard');
const jobs: Job[] = [];
let seed = 1000;
for (const profile of profiles) for (const stage of stages) for (const char of chars) for (let r = 0; r < runs; r++) jobs.push({ char, stage, profile, seed: seed++, hard });

const nproc = Math.max(1, cpus().length);
const chunks: Job[][] = Array.from({ length: nproc }, () => []);
jobs.forEach((j, i) => chunks[i % nproc].push(j));
const self = fileURLToPath(import.meta.url);
const t0 = Date.now();
console.log(`${jobs.length} Läufe auf ${nproc} Prozessen …`);
const results: Result[] = (await Promise.all(chunks.filter((c) => c.length).map((c) => new Promise<Result[]>((res, rej) => {
  const p = spawn(process.execPath, ['--import', 'tsx', self, '--worker', JSON.stringify(c)], { stdio: ['ignore', 'pipe', 'inherit'] });
  let buf = '';
  p.stdout.on('data', (d) => (buf += d));
  p.on('close', (code) => (code === 0 ? res(JSON.parse(buf)) : rej(new Error('Kindprozess ' + code))));
})))).flat();
console.log(`fertig in ${((Date.now() - t0) / 1000).toFixed(0)} s`);

// ---------- Auswertung ----------
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const fm = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const lines: string[] = [];
const L = (s = '') => { lines.push(s); console.log(s); };
L(`# Balance-Simulation`);
L();
L(`Erzeugt mit \`npm run sim\` am ${new Date().toISOString().slice(0, 10)}: ${jobs.length} Läufe (${runs} je Figur, Profil und Sektor), Sektoren: ${stages.join(', ')}${hard ? ', Hart-Modus' : ''}.`);
L(`Bot „first“ = ungeübt (Geschick 0,25, ohne Shop, ohne Relikte, nur Startwaffen). Bot „good“ = geübt (Geschick 1, mittlerer Shop-Ausbau, alle Waffen, Relikte).`);
L(`Ziele: erster Lauf im Mittel 8–12 Minuten, guter Build überlebt 30 Minuten, keine Waffe dominiert.`);
for (const profile of profiles) {
  const rs = results.filter((r) => r.profile === profile);
  L(); L(`## Profil ${profile}`); L();
  L(`| Figur | Ø Zeit | Median | Siege | Ø Stufe | Ø Kills | max. Gegner |`);
  L(`|---|---|---|---|---|---|---|`);
  for (const c of chars) {
    const x = rs.filter((r) => r.char === c);
    L(`| ${c} | ${fm(mean(x.map((r) => r.time)))} | ${fm(median(x.map((r) => r.time)))} | ${x.filter((r) => r.won).length}/${x.length} | ${mean(x.map((r) => r.level)).toFixed(0)} | ${mean(x.map((r) => r.kills)).toFixed(0)} | ${Math.max(...x.map((r) => r.maxE))} |`);
  }
  L(`| **alle** | **${fm(mean(rs.map((r) => r.time)))}** | ${fm(median(rs.map((r) => r.time)))} | ${rs.filter((r) => r.won).length}/${rs.length} | ${mean(rs.map((r) => r.level)).toFixed(0)} | ${mean(rs.map((r) => r.kills)).toFixed(0)} | |`);
  // Waffen: Anteil am Schaden und Überlebenszeit, wenn am Ende im Besitz
  const dmg: Record<string, number[]> = {}, own: Record<string, number[]> = {};
  for (const r of rs) {
    const tot = Object.values(r.damage).reduce((a, b) => a + b, 0) || 1;
    for (const [k, v] of Object.entries(r.damage)) (dmg[k] ??= []).push(v / tot);
    for (const k of r.weapons) (own[k] ??= []).push(r.time);
  }
  L(); L(`Waffen (Ø Schadensanteil in Läufen, in denen sie Schaden machte; Ø Überlebenszeit, wenn am Ende im Besitz; Anzahl Läufe):`); L();
  L(`| Waffe | Ø Anteil | Ø Zeit mit Waffe | Läufe |`); L(`|---|---|---|---|`);
  const keys = Object.keys(dmg).sort((a, b) => mean(dmg[b]) - mean(dmg[a]));
  for (const k of keys) L(`| ${k} | ${(mean(dmg[k]) * 100).toFixed(0)} % | ${own[k] ? fm(mean(own[k])) : '–'} | ${dmg[k].length} |`);
  const evo = rs.flatMap((r) => r.evos), fus = rs.flatMap((r) => r.fusions);
  L(); L(`Evolutionen je Lauf: ${(evo.length / rs.length).toFixed(2)}, Fusionen je Lauf: ${(fus.length / rs.length).toFixed(2)}. Langsamster Simulationsschritt: ${Math.max(...rs.map((r) => r.worstMs)).toFixed(1)} ms.`);
}
const out = arg('out', '');
if (out) writeFileSync(out, lines.join('\n') + '\n');
const js = arg('json', '');
if (js) writeFileSync(js, JSON.stringify(results));
