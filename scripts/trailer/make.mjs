#!/usr/bin/env node
/**
 * Trailer bauen: nimmt das echte Spiel Bild für Bild auf (feste Zeit je Bild, darum flüssig auch ohne Grafikkarte),
 * rendert Musik und Soundeffekte des Spiels offline und schneidet alles in Kapiteln zusammen, auf Deutsch und Englisch.
 *
 *   npm run trailer              alles (Aufnahme, Texte, Ton, Schnitt)
 *   npm run trailer -- --only=specials   nur ein Kapitel aufnehmen (zum Ausprobieren)
 *
 * Ergebnis: trailer/chipstorm-trailer-de.mp4 und -en.mp4 (1920×1080, 30 Bilder/s), dazu -720p.mp4 (unter 50 MB, fürs Repo).
 * Schon aufgenommene Szenen und der Ton werden wiederverwendet; --fresh fängt neu an, --audio rendert nur den Ton neu.
 * Braucht ffmpeg und Chromium (Playwright). Startet selbst einen Vite-Dev-Server.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const ROOT = new URL('../..', import.meta.url).pathname;
const OUT = join(ROOT, 'trailer');
const TMP = join(OUT, 'tmp');
const FPS = 30;
const PORT = 5191;
const BASE = `http://localhost:${PORT}`;
const URL_PLAY = 'chipstorm.hyseni-alban.workers.dev';
const LANGS = ['de', 'en'];
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true]));

// ---------------------------------------------------------------- Drehbuch

const CHARS = ['bit', 'bulwark', 'prisma', 'nanna', 'volta', 'jackpot', 'kelvin', 'nox'];
const STAGES = ['hall', 'cooling', 'voltage', 'neural'];
const STAGE_MUSIC = { hall: 'hall', cooling: 'cooling', voltage: 'voltage', neural: 'neural' };
const SPECIALS = ['pulse_evo', 'orbit_evo', 'heat_evo', 'scanner_evo', 'chain_evo', 'disk_evo', 'mine_evo', 'nanite_evo', 'cryo_evo', 'strike_evo',
  'rear_evo', 'spread_evo', 'worm_evo', 'wave_evo', 'slash_evo', 'mortar_evo', 'plasmanet', 'thermo', 'eclipse', 'botnet'];
const BOSSES = { hall: ['rack', 'hydra', 'root'], cooling: ['compressor', 'leviathan', 'zero'], voltage: ['transformer', 'arc', 'moloch'], neural: ['hallu', 'gradient', 'omni'] };
const BOSS_LIST = STAGES.flatMap((s) => BOSSES[s].map((id) => ({ id, stage: s })));

const CARDS = {
  programs: { de: ['Programme', '8 Helden aus dem Netz, jedes mit eigener Waffe'], en: ['Programs', '8 heroes from the net, each with a weapon of its own'] },
  sectors: { de: ['Sektoren', '4 Welten im Inneren des Supercomputers'], en: ['Sectors', '4 worlds inside the supercomputer'] },
  specials: { de: ['Specials', '16 Evolutionen · 4 Fusionen'], en: ['Specials', '16 evolutions · 4 fusions'] },
  bosses: { de: ['Bosse', '12 Bosse · 3 in jedem Sektor'], en: ['Bosses', '12 bosses · 3 in every sector'] },
  finale: { de: ['Finale', 'Die Rechennacht wird laut'], en: ['Finale', 'The compute night gets loud'] },
};

/** Szenen in Reihenfolge. dur in Sekunden. */
function script() {
  const s = [];
  s.push({ kind: 'intro', dur: 7, chapter: 'intro' });
  let n = 0;
  const card = (key) => s.push({ kind: 'card', key, n: ++n, dur: 2.4, chapter: key });
  card('programs');
  CHARS.forEach((c, i) => s.push({ kind: 'char', char: c, stage: STAGES[i % 4], dur: 2.4, chapter: 'programs', cap: { kind: 'char', id: c, n: i + 1, of: CHARS.length } }));
  card('sectors');
  STAGES.forEach((st, i) => s.push({ kind: 'stage', stage: st, char: ['bit', 'kelvin', 'volta', 'nox'][i], dur: 5, chapter: 'sectors', cap: { kind: 'stage', id: st, n: i + 1 } }));
  card('specials');
  SPECIALS.forEach((id, i) => s.push({ kind: 'special', weapon: id, stage: STAGES[i % 4], char: CHARS[i % 8], dur: 2.7, chapter: 'specials', cap: { kind: 'special', id, n: i + 1, of: SPECIALS.length } }));
  card('bosses');
  BOSS_LIST.forEach((b, i) => s.push({ kind: 'boss', boss: b.id, stage: b.stage, char: CHARS[(i + 3) % 8], dur: 3.4, chapter: 'bosses', cap: { kind: 'boss', id: b.id, stage: b.stage, n: i + 1, of: BOSS_LIST.length } }));
  card('finale');
  s.push({ kind: 'swarm', dur: 5.5, chapter: 'finale', cap: { kind: 'swarm' } });
  s.push({ kind: 'outro', dur: 7.5, chapter: 'outro', cap: { kind: 'outro', url: URL_PLAY } });
  let t = 0;
  s.forEach((x, i) => { x.i = i; x.t0 = t; x.frames = Math.round(x.dur * FPS); t += x.frames / FPS; });
  return { shots: s, total: t };
}

// ---------------------------------------------------------------- Werkzeuge

const sh = (cmd, a, opts = {}) => new Promise((res, rej) => {
  const p = spawn(cmd, a, { stdio: ['ignore', 'ignore', 'pipe'], ...opts });
  let err = '';
  p.stderr.on('data', (d) => { err += d; if (err.length > 20000) err = err.slice(-20000); });
  p.on('close', (c) => (c === 0 ? res() : rej(new Error(`${cmd} ${a.join(' ')}\n${err.slice(-2000)}`))));
});

/** ffmpeg, der JPEG-Bilder über stdin annimmt */
function encoder(file) {
  const p = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-pix_fmt', 'yuv420p', file], { stdio: ['pipe', 'ignore', 'inherit'] });
  const done = new Promise((res, rej) => p.on('close', (c) => (c === 0 ? res() : rej(new Error('ffmpeg ' + file)))));
  return {
    async write(buf) { if (!p.stdin.write(buf)) await new Promise((r) => p.stdin.once('drain', r)); },
    async end() { p.stdin.end(); await done; },
  };
}

async function waitHttp(url, ms = 60000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    try { const r = await fetch(url); if (r.ok) return; } catch { /* noch nicht */ }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error('Server antwortet nicht: ' + url);
}

const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

// ---------------------------------------------------------------- Aufnahme der Spielszenen

async function captureGame(browser, shots) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
  page.on('pageerror', (e) => console.log('Seitenfehler:', e.message));
  await page.addInitScript(() => { try { localStorage.clear(); } catch { /* egal */ } });
  await page.goto(BASE + '/');
  await page.waitForSelector('.screen-title', { timeout: 60000 });
  await page.evaluate(() => { window.sn.app.save.settings.lang = 'de'; window.sn.app.applySettings(); });
  await page.addScriptTag({ type: 'module', url: '/scripts/trailer/api.ts' });
  await page.waitForFunction(() => !!window.trailer);
  await page.evaluate(() => window.sn.scene.game.loop.sleep());

  let T = 10000; // Phaser-Zeit in ms
  const step = async (vt) => {
    await page.evaluate(([T, vt]) => { window.trailer.tick(vt); window.sn.scene.game.step(T, 1000 / 30); window.trailer.anim(vt); }, [T, vt]);
    T += 1000 / FPS;
  };
  const sfx = [];

  for (const s of shots) {
    if (s.kind === 'card') continue;
    const file = join(TMP, `shot-${String(s.i).padStart(3, '0')}.mp4`);
    if (existsSync(file) && !args.fresh) { log('vorhanden', s.kind, s.i); continue; }
    log('Szene', s.i, s.kind, s.char ?? '', s.weapon ?? s.boss ?? s.stage ?? '');
    let pre = 24;
    if (s.kind === 'intro' || s.kind === 'outro') {
      await page.evaluate((top) => window.trailer.title(top), s.kind === 'outro' ? 40 : 49);
      pre = 4;
    } else if (s.kind === 'char') {
      await page.evaluate((o) => window.trailer.run(o), { char: s.char, stage: s.stage, fast: 75, keep: 70, crowd: 40 });
    } else if (s.kind === 'stage') {
      await page.evaluate((o) => window.trailer.run(o), { char: s.char, stage: s.stage, fast: 160, keep: 120, crowd: 60 });
    } else if (s.kind === 'special') {
      await page.evaluate((o) => window.trailer.run(o), { char: s.char, stage: s.stage, weapons: [s.weapon], keep: 80, crowd: 60, zoom: 4 });
    } else if (s.kind === 'boss') {
      await page.evaluate((o) => window.trailer.run(o), { char: s.char, stage: s.stage, fast: 120, keep: 25, crowd: 10, zoom: 4 });
      pre = 6;
    } else if (s.kind === 'swarm') {
      await page.evaluate((o) => window.trailer.run(o), { char: 'nox', stage: 'neural', fast: 360, keep: 600, crowd: 450 });
    }
    // Vorlauf: Gegner rücken an, Waffen laufen warm
    for (let f = 0; f < pre; f++) await step(s.t0 - (pre - f) / FPS);
    if (s.kind === 'boss') await page.evaluate((id) => window.trailer.boss(id), s.boss);
    await page.evaluate(() => { window.trailer.takeLog(); window.trailer.record(true); });
    const enc = encoder(file);
    for (let f = 0; f < s.frames; f++) {
      const vt = s.t0 + f / FPS;
      if (s.kind === 'intro' || s.kind === 'outro') await page.evaluate((k) => window.trailer.logo(k), s.kind === 'intro' ? f / FPS : 9);
      await step(vt);
      await enc.write(await page.screenshot({ type: 'jpeg', quality: 93 }));
    }
    await enc.end();
    const got = await page.evaluate(() => { window.trailer.record(false); return window.trailer.takeLog(); });
    writeFileSync(file.replace('.mp4', '.sfx.json'), JSON.stringify(got));
    sfx.push(...got);
  }
  await page.close();
  return sfx;
}

// ---------------------------------------------------------------- Texte und Tafeln

async function studioPage(browser) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.log('Studio-Fehler:', e.message));
  await page.goto(BASE + '/scripts/trailer/studio.html');
  await page.waitForFunction(() => window.studio?.ready());
  return page;
}

async function renderTexts(page, shots) {
  for (const lang of LANGS) {
    for (const s of shots) {
      if (s.kind === 'card') {
        const file = join(TMP, `card-${lang}-${s.n}.mp4`);
        if (existsSync(file) && !args.fresh) continue;
        const [title, sub] = CARDS[s.key][lang];
        await page.evaluate(([n, title, sub, lang]) => window.studio.card(n, title, sub, lang), [s.n, title, sub, lang]);
        await page.waitForTimeout(150);
        const enc = encoder(file);
        for (let f = 0; f < s.frames; f++) {
          await page.evaluate((t) => window.studio.anim(t), f / FPS);
          await enc.write(await page.screenshot({ type: 'jpeg', quality: 95 }));
        }
        await enc.end();
      } else if (s.cap || s.kind === 'intro') {
        const cap = s.cap ?? { kind: 'intro' };
        await page.evaluate(([c, lang]) => window.studio.caption(c, lang), [cap, lang]);
        await page.waitForTimeout(120);
        await page.screenshot({ path: join(TMP, `cap-${lang}-${s.i}.png`), omitBackground: true });
      }
    }
    log('Texte fertig:', lang);
  }
  await page.evaluate(() => window.studio.clear());
}

// ---------------------------------------------------------------- Ton

function audioPlan(shots, total, gameSfx) {
  const by = (ch) => shots.filter((s) => s.chapter === ch);
  const span = (list) => [list[0].t0, list[list.length - 1].t0 + list[list.length - 1].frames / FPS];
  const music = [];
  const X = 0.35; // Überblendung
  const seg = (track, [a, b], i0, i1, first = false, last = false) => music.push({ track, t0: Math.max(0, a - (first ? 0 : 0.05)), t1: Math.min(total, b + (last ? 0 : X)), i0, i1, fadeIn: first ? 1.2 : X, fadeOut: last ? 2.2 : X + 0.1 });
  seg('title', span(by('intro')), 0.4, 0.6, true);
  seg('hall', span(by('programs')), 0.35, 0.8);
  // Sektoren: Tafel + erster Sektor mit dessen Musik, danach je Sektor sein Stück
  const sec = by('sectors');
  sec.forEach((s, k) => {
    if (s.kind === 'card') return;
    const a = k === 1 ? sec[0].t0 : s.t0;
    seg(STAGE_MUSIC[s.stage], [a, s.t0 + s.frames / FPS], 0.75, 0.9);
  });
  seg('voltage', span(by('specials')), 0.55, 1);
  seg('boss', span(by('bosses')), 1, 1);
  seg('neural', span(by('finale')), 1, 1);
  seg('title', span(by('outro')), 0.8, 0.8, false, true);

  const sfx = gameSfx.map(([t, n, p, v]) => [t, n, p, v * 0.85]);
  for (const s of shots) {
    if (s.kind === 'card') { sfx.push([s.t0 + 0.05, 'unlock', 1, 1.1]); sfx.push([s.t0 + 0.1, 'teleport', 0.8, 0.7]); }
    if (s.kind === 'special') sfx.push([s.t0 + 0.12, 'evolve', 1, 0.9]);
    if (s.kind === 'boss') sfx.push([s.t0 + 0.05, 'boss', 1, 1]);
    if (s.kind === 'swarm') sfx.push([s.t0 + 0.1, 'warn', 1, 1]);
    if (s.kind === 'intro') sfx.push([1.2, 'relic', 0.9, 0.8]);
    if (s.kind === 'outro') sfx.push([s.t0 + 0.4, 'victory', 1, 0.9]);
  }
  return { total, music, sfx };
}

async function renderAudio(page, plan, file) {
  const n = await page.evaluate((p) => window.studio.renderAudio(p), plan);
  const chunks = [];
  const CH = 1 << 20;
  for (let i = 0; i < n; i += CH) chunks.push(Buffer.from(await page.evaluate(([a, b]) => window.studio.pcmChunk(a, b), [i, CH]), 'base64'));
  const data = Buffer.concat(chunks);
  const hdr = Buffer.alloc(44);
  hdr.write('RIFF', 0); hdr.writeUInt32LE(36 + data.length, 4); hdr.write('WAVE', 8); hdr.write('fmt ', 12);
  hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(2, 22); hdr.writeUInt32LE(44100, 24);
  hdr.writeUInt32LE(44100 * 4, 28); hdr.writeUInt16LE(4, 32); hdr.writeUInt16LE(16, 34); hdr.write('data', 36); hdr.writeUInt32LE(data.length, 40);
  writeFileSync(file, Buffer.concat([hdr, data]));
}

// ---------------------------------------------------------------- Schnitt

async function assemble(shots, total, lang, wav) {
  const list = [];
  for (const s of shots) {
    const seg = join(TMP, `seg-${lang}-${String(s.i).padStart(3, '0')}.mp4`);
    list.push(`file '${seg}'`);
    if (s.kind === 'card') { await sh('ffmpeg', ['-y', '-i', join(TMP, `card-${lang}-${s.n}.mp4`), '-c', 'copy', seg]); continue; }
    const src = join(TMP, `shot-${String(s.i).padStart(3, '0')}.mp4`);
    const cap = join(TMP, `cap-${lang}-${s.i}.png`);
    const d = s.frames / FPS;
    const [a, b] = s.kind === 'intro' ? [2.0, d - 0.6] : s.kind === 'outro' ? [0.9, d] : [0.18, d - 0.32];
    let vf = '';
    if (s.kind === 'intro') vf = ',fade=in:st=0:d=1.0';
    if (s.kind === 'outro') vf = `,fade=out:st=${(d - 1.6).toFixed(2)}:d=1.6`;
    const filt = existsSync(cap)
      ? `[1:v]format=rgba,fade=in:st=${a}:d=0.3:alpha=1${b < d ? `,fade=out:st=${b.toFixed(2)}:d=0.25:alpha=1` : ''}[c];[0:v][c]overlay=0:0:shortest=1${vf}[v]`
      : `[0:v]null${vf}[v]`;
    const inp = existsSync(cap) ? ['-i', src, '-loop', '1', '-framerate', String(FPS), '-t', d.toFixed(3), '-i', cap] : ['-i', src];
    await sh('ffmpeg', ['-y', ...inp, '-filter_complex', filt, '-map', '[v]', '-frames:v', String(s.frames), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-pix_fmt', 'yuv420p', '-r', String(FPS), seg]);
  }
  const lst = join(TMP, `list-${lang}.txt`);
  writeFileSync(lst, list.join('\n'));
  const all = join(TMP, `all-${lang}.mp4`);
  await sh('ffmpeg', ['-y', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', all]);
  // 1080p in voller Qualität (Release, Weitergabe)
  const out = join(OUT, `chipstorm-trailer-${lang}.mp4`);
  await sh('ffmpeg', ['-y', '-i', all, '-i', wav, '-map', '0:v', '-map', '1:a',
    '-c:v', 'libx264', '-preset', 'medium', '-tune', 'animation', '-crf', '23', '-pix_fmt', 'yuv420p', '-r', String(FPS),
    '-c:a', 'aac', '-b:a', '192k', '-t', total.toFixed(3), '-movflags', '+faststart', out]);
  // 720p für das Repo (unter 50 MB): Spielpixel 3× → 2×, zwei Durchgänge mit fester Bitrate
  const small = join(OUT, `chipstorm-trailer-${lang}-720p.mp4`);
  const v = ['-vf', 'scale=1280:720:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-b:v', '2050k', '-maxrate', '4000k', '-bufsize', '8000k', '-pix_fmt', 'yuv420p', '-r', String(FPS)];
  const pass = join(TMP, `pass-${lang}`);
  await sh('ffmpeg', ['-y', '-i', all, ...v, '-pass', '1', '-passlogfile', pass, '-an', '-f', 'mp4', '/dev/null']);
  await sh('ffmpeg', ['-y', '-i', all, '-i', wav, '-map', '0:v', '-map', '1:a', ...v, '-pass', '2', '-passlogfile', pass,
    '-c:a', 'aac', '-b:a', '128k', '-t', total.toFixed(3), '-movflags', '+faststart', small]);
  log('fertig:', out, small);
}

// ---------------------------------------------------------------- Ablauf

async function main() {
  if (args.fresh) rmSync(TMP, { recursive: true, force: true });
  mkdirSync(TMP, { recursive: true });
  const { shots, total } = script();
  log(`Drehbuch: ${shots.length} Szenen, ${total.toFixed(1)} s`);
  const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
  try {
    await waitHttp(BASE + '/');
    const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
    const pick = args.pick ? String(args.pick).split(',').map(Number) : null;
    const only = pick ? shots.filter((s) => pick.includes(s.i)) : args.only ? shots.filter((s) => s.chapter === args.only || s.kind === args.only) : shots;
    await captureGame(browser, only);
    if (args.only || pick) { log('nur Aufnahme:', args.only ?? args.pick); await browser.close(); return; }
    const studio = await studioPage(browser);
    await renderTexts(studio, shots);
    // Soundeffekte aller Szenen einsammeln (auch aus früheren Läufen)
    const { readFileSync } = await import('node:fs');
    const gameSfx = shots.filter((s) => s.kind !== 'card').flatMap((s) => {
      const f = join(TMP, `shot-${String(s.i).padStart(3, '0')}.sfx.json`);
      return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : [];
    });
    const wav = join(TMP, 'audio.wav');
    if (!existsSync(wav) || args.fresh || args.audio) {
      log('Ton rendern …');
      await renderAudio(studio, audioPlan(shots, total, gameSfx), wav);
    }
    await browser.close();
    for (const lang of LANGS) await assemble(shots, total, lang, wav);
  } finally {
    vite.kill();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
