// Bilder aus dem laufenden Spiel je Sektor (zum Prüfen der Optik): node scripts/look.mjs <ordner> [stage,...] [char]
// Umgebung: ZOOM (Standard 2), WEAPONS=id,id (feste Waffen statt der Startwaffe)
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const out = process.argv[2] ?? 'look';
const stages = (process.argv[3] ?? 'hall,cooling,voltage,neural').split(',');
const char = process.argv[4] ?? 'bit';
mkdirSync(out, { recursive: true });
const PORT = 5193;
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
try {
  for (let i = 0; i < 60; i++) { try { await fetch(`http://localhost:${PORT}/`); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => console.log('Seitenfehler:', e.message));
  await page.addInitScript(() => { try { localStorage.clear(); } catch { /* egal */ } });
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForSelector('.screen-title', { timeout: 60000 });
  await page.screenshot({ path: `${out}/title.png` });
  await page.addScriptTag({ type: 'module', url: '/scripts/trailer/api.ts' });
  await page.waitForFunction(() => !!window.trailer);
  for (const st of stages) {
    const weapons = process.env.WEAPONS ? process.env.WEAPONS.split(',') : undefined;
    await page.evaluate(([st, char, zoom, weapons]) => { window.trailer.run({ char, stage: st, fast: 420, keep: 160, crowd: 120, zoom, weapons }); }, [st, char, Number(process.env.ZOOM ?? 2), weapons]);
    if (process.env.HIDE) await page.evaluate((h) => { for (const L of h.split(',')) window.sn.scene.view[L].setVisible(false); }, process.env.HIDE);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${out}/${st}.png` });
    await page.evaluate(() => { window.sn.scene.cameras.main.setZoom(1); window.sn.scene.view.zoom = 1; });
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${out}/${st}-wide.png` });
  }
  await browser.close();
} finally { vite.kill(); }
