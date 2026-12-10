#!/usr/bin/env node
/**
 * Bilder für die Spielanleitung (docs/Anleitung.md, docs/Manual.md): Titel, Figurenwahl, Spiel, Level-up, Pause,
 * je auf Deutsch und Englisch. Braucht einen Build (npm run build); startet selbst vite preview.
 *
 *   node scripts/manual-shots.mjs
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const ROOT = new URL('..', import.meta.url).pathname;
const PORT = 4183;
const OUT = ROOT + 'docs/img/';
mkdirSync(OUT, { recursive: true });

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
const wait = async () => { for (let i = 0; i < 100; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) return; } catch { /* */ } await new Promise((r) => setTimeout(r, 300)); } throw new Error('preview'); };

try {
  await wait();
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const lang of ['de', 'en']) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    await page.addInitScript(() => { try { localStorage.clear(); } catch { /* */ } });
    await page.goto(`http://localhost:${PORT}/`);
    await page.waitForSelector('.screen-title');
    await page.evaluate((l) => { const a = window.sn.app; a.save.settings.lang = l; a.save.tutorialDone = true; a.save.gold = 1250; a.applySettings(); a.show('title'); }, lang);
    await page.waitForTimeout(600);
    const shot = (name) => page.screenshot({ path: `${OUT}manual-${name}-${lang}.png` });
    await shot('title');
    await page.locator('.t-play').click();
    await page.waitForSelector('.screen-chars');
    await page.waitForTimeout(400);
    await shot('chars');
    await page.locator('.ch-go').click();
    await page.locator('.st-start').click();
    await page.waitForSelector('.hud');
    // ein paar Minuten vorspulen (der Bot spielt), dann echtes Bild
    await page.evaluate(() => { const w = window.sn.scene.w; w.hurt = () => undefined; window.sn.fast(330); });
    await page.waitForTimeout(2500);
    await shot('run');
    await page.evaluate(() => { const w = window.sn.scene.w; w.gainXp(w.need + 0.1); });
    await page.waitForSelector('.levelup');
    await page.waitForTimeout(700);
    await shot('levelup');
    await page.locator('.upcard').first().click();
    await page.waitForTimeout(500);
    await page.keyboard.press('Escape');
    await page.waitForSelector('.pause');
    await page.waitForTimeout(400);
    await shot('pause');
    await page.close();
    console.log('Bilder fertig:', lang);
  }
  await browser.close();
} finally {
  server.kill();
}
