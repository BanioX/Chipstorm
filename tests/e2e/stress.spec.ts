import { test, expect } from '@playwright/test';
import { boot } from './helpers';

/**
 * Stresstest: 600 Gegner, 1000 Geschosse, 300 Kristalle gleichzeitig. Prüft, dass die Zahlen erreicht werden,
 * nichts abstürzt und der Speicher nicht wächst. Die Bildrate im Test (Software-WebGL ohne GPU) ist nur ein Richtwert
 * und wird protokolliert; echte Werte liefert die Debug-Anzeige (F3) auf dem Gerät.
 */
test('Stresstest 600/1000/300', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await boot(page, '?stress');
  await page.evaluate(() => { const a = (window as any).sn.app; a.save.tutorialDone = true; a.pick = { char: 'bit', stage: 'hall', hard: false }; a.startRun(); });
  await page.waitForTimeout(6000);
  const heap0 = await page.evaluate(() => (performance as any).memory?.usedJSHeapSize ?? 0);
  await page.waitForTimeout(12000);
  const d = await page.evaluate(() => (window as any).snDebug);
  const sim = await page.evaluate(() => (window as any).sn.scene.stepMs);
  const time = await page.evaluate(() => (window as any).sn.scene.w.time);
  const heap1 = await page.evaluate(() => (performance as any).memory?.usedJSHeapSize ?? 0);
  console.log(`Stresstest: FPS ${d.fps} (min ${d.minFps}), Gegner ${d.enemies}, Geschosse ${d.proj}, Kristalle ${d.gems}, Sim ${sim.toFixed(2)} ms/Bild, Spielzeit ${time.toFixed(1)} s, Heap ${(heap0 / 1e6).toFixed(1)} → ${(heap1 / 1e6).toFixed(1)} MB`);
  expect(d.enemies).toBeGreaterThanOrEqual(590);
  expect(d.proj).toBeGreaterThanOrEqual(950);
  expect(d.gems).toBeGreaterThanOrEqual(280);
  expect(time).toBeGreaterThan(5); // Simulation läuft wirklich
  expect(sim).toBeGreaterThan(0);
  expect(sim).toBeLessThan(16);
  if (heap0) expect(heap1).toBeLessThan(heap0 * 1.6 + 8e6);
  expect(errors).toEqual([]);
});
