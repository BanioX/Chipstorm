import { expect, type Page } from '@playwright/test';

export interface Sn { app: { save: Record<string, unknown> & { gold: number; shop: Record<string, number>; tutorialDone: boolean }; pick: unknown; startRun(): void; show(n: string): void }; scene: { w: Record<string, unknown> | null; blocked: string | null } }

/** Seite laden, Fehler sammeln, auf den Titel warten */
export async function boot(page: Page, query = ''): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(() => { try { localStorage.clear(); } catch { /* egal */ } });
  await page.goto('/' + query);
  await expect(page.locator('.screen-title')).toBeVisible({ timeout: 20_000 });
  return errors;
}
/** Lauf über die Menüs starten (Tutorial aus) */
export async function startRunViaMenu(page: Page): Promise<void> {
  await page.evaluate(() => { (window as unknown as { sn: Sn }).sn.app.save.tutorialDone = true; });
  await page.locator('.t-play').click();
  await expect(page.locator('.screen-chars')).toBeVisible();
  await page.locator('.ch-go').click();
  await expect(page.locator('.screen-stages')).toBeVisible();
  await page.locator('.st-start').click();
  await expect(page.locator('.hud')).toBeVisible();
}
export const runTime = (page: Page): Promise<number> => page.evaluate(() => Number((window as unknown as { sn: Sn }).sn.scene.w?.time ?? -1));
