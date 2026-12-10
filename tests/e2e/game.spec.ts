import { test, expect } from '@playwright/test';
import { boot, startRunViaMenu, runTime } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any */
const W = (page: import('@playwright/test').Page, fn: string) => page.evaluate(`(() => { const sn = window.sn; const w = sn.scene.w; ${fn} })()`);

test('Start: Titel erscheint, Menüs sind erreichbar', async ({ page }) => {
  const errors = await boot(page);
  await expect(page.locator('.t-play')).toBeVisible();
  // Tastatur: Enter auf dem fokussierten Spielen-Knopf öffnet die Figurenwahl
  await page.keyboard.press('Enter');
  await expect(page.locator('.screen-chars')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.screen-title')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Lauf beginnen: Zeit läuft, Spieler bewegt sich', async ({ page }) => {
  const errors = await boot(page);
  await startRunViaMenu(page);
  const x0 = await W(page, 'return w.px;') as number;
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(1200);
  await page.keyboard.up('KeyD');
  expect(await W(page, 'return w.px;') as number).toBeGreaterThan(x0 + 20);
  // Im Software-Renderer der Tests läuft das Spiel langsamer als in Echtzeit
  await expect.poll(() => runTime(page)).toBeGreaterThan(0.8);
  expect(errors).toEqual([]);
});

test('Level-up: Karte wählen', async ({ page }) => {
  const errors = await boot(page);
  await startRunViaMenu(page);
  await W(page, 'w.gainXp(w.need + 0.1);');
  await expect(page.locator('.levelup')).toBeVisible();
  const before = await W(page, 'return w.weapons.length + w.passives.length + w.weapons.reduce((a, x) => a + x.level, 0);') as number;
  await page.waitForTimeout(500); // Schutz gegen Durchklicken
  await page.locator('.upcard').first().click();
  await expect(page.locator('.levelup')).toHaveCount(0);
  expect(await W(page, 'return w.weapons.length + w.passives.length + w.weapons.reduce((a, x) => a + x.level, 0);') as number).toBeGreaterThan(before);
  // Spiel läuft weiter
  const t = await runTime(page);
  await page.waitForTimeout(500);
  expect(await runTime(page)).toBeGreaterThan(t);
  expect(errors).toEqual([]);
});

test('Pause: Esc hält an, Fortsetzen läuft weiter', async ({ page }) => {
  const errors = await boot(page);
  await startRunViaMenu(page);
  await page.waitForTimeout(500);
  await page.keyboard.press('Escape');
  await expect(page.locator('.pause')).toBeVisible();
  const t = await runTime(page);
  await page.waitForTimeout(700);
  expect(await runTime(page)).toBe(t);
  await page.locator('.pause .btn.primary').click();
  await expect(page.locator('.pause')).toHaveCount(0);
  // Esc öffnet und schließt die Pause (je ein Tastendruck)
  await page.keyboard.press('Escape');
  await expect(page.locator('.pause')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.pause')).toHaveCount(0);
  await page.waitForTimeout(500);
  expect(await runTime(page)).toBeGreaterThan(t);
  expect(errors).toEqual([]);
});

test('Game Over: Ergebnis, Gold gutgeschrieben, zurück zum Titel', async ({ page }) => {
  const errors = await boot(page);
  await startRunViaMenu(page);
  await page.waitForTimeout(800);
  await W(page, 'w.invuln = 0; w.revives = 0; w.hurt(99999);');
  await expect(page.locator('.results.lost')).toBeVisible({ timeout: 5000 });
  const gold = await page.evaluate(() => (window as any).sn.app.save.gold);
  expect(gold).toBeGreaterThanOrEqual(0);
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('chipstorm-save') || '{}').stats?.runs);
  expect(stored).toBe(1);
  await page.locator('.results .btn.back').click();
  await expect(page.locator('.screen-title')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Shop: Kauf zieht Gold ab und wird gespeichert', async ({ page }) => {
  const errors = await boot(page);
  await page.evaluate(() => { const a = (window as any).sn.app; a.save.gold = 5000; a.show('shop'); });
  await expect(page.locator('.screen-shop')).toBeVisible();
  const card = page.locator('.sh-card[data-id="s_might"]');
  await card.click();
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('chipstorm-save') || '{}'));
  expect(s.shop.s_might).toBe(1);
  expect(s.gold).toBeLessThan(5000);
  expect(errors).toEqual([]);
});

test('Titel: Sprachschalter DE/EN wechselt sofort', async ({ page }) => {
  const errors = await boot(page);
  await page.locator('.t-lang-btn', { hasText: 'EN' }).click();
  await expect(page.locator('.t-play')).toContainText('Play');
  await expect(page.locator('.t-lang-btn.on')).toHaveText('EN');
  await page.locator('.t-lang-btn', { hasText: 'DE' }).click();
  await expect(page.locator('.t-play')).toContainText('Spielen');
  expect(await page.evaluate(() => (window as any).sn.app.save.settings.lang)).toBe('de');
  expect(errors).toEqual([]);
});

test('Pause: FPS-Anzeige ein- und ausschalten', async ({ page }) => {
  const errors = await boot(page);
  await startRunViaMenu(page);
  await expect(page.locator('.debug')).toHaveCount(0);
  await page.keyboard.press('Escape');
  const tog = page.locator('.pause .se-tog');
  await tog.click();
  await expect(tog).toHaveClass(/on/);
  await expect(page.locator('.debug')).toHaveCount(1);
  await tog.click();
  await expect(page.locator('.debug')).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).sn.app.save.settings.showFps)).toBe(false);
  expect(errors).toEqual([]);
});
