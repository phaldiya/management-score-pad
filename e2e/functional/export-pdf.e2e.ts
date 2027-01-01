import { readFile } from 'node:fs/promises';

import { expect, type Page } from '@playwright/test';

import { openFromMenu, test } from '../helpers.ts';

async function startPlay(page: Page) {
  await page.goto('/');
  for (const [i, name] of ['Alice', 'Bob', 'Charlie'].entries()) {
    await page.getByPlaceholder(`Player ${i + 1}`).fill(name);
  }
  await page.getByRole('button', { name: /Start Game/ }).click();
  await page.getByRole('button', { name: 'Start First Play' }).click();
  await page.getByRole('button', { name: 'Play!' }).click();
  await expect(page.getByRole('button', { name: 'Enter Results' })).toBeVisible();
}

test.describe('Export PDF', () => {
  test('is in the menu once there is a play to export', async ({ page }) => {
    await page.goto('/');
    const menuButton = page.getByRole('button', { name: 'Menu', exact: true });
    await menuButton.click();
    await expect(page.getByRole('button', { name: 'Game Rules' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Export PDF' })).toBeHidden();
    await page.keyboard.press('Escape');

    await startPlay(page);
    await menuButton.click();
    await expect(page.getByRole('button', { name: 'Export PDF' })).toBeVisible();
  });

  for (const [how, exportPdf] of [
    ['the menu', (page: Page) => openFromMenu(page, 'Export PDF')],
    ['Ctrl+P', (page: Page) => page.keyboard.press('Control+p')],
  ] as const) {
    test(`downloads a one-page PDF from ${how} on a computer`, async ({ page }) => {
      await startPlay(page);
      const downloadPromise = page.waitForEvent('download');
      await exportPdf(page);
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toMatch(/^management-\d{4}-\d{2}-\d{2}-scoreboard\.pdf$/);

      const file = await readFile(await download.path(), 'latin1');
      expect(file.startsWith('%PDF-')).toBe(true);
      expect(file).toContain('/Count 1');
      // A blank page would be far smaller than this.
      expect(file.length).toBeGreaterThan(50_000);
    });
  }

  test('says so when the PDF cannot be created', async ({ page }) => {
    await startPlay(page);
    await page.evaluate(() => {
      HTMLCanvasElement.prototype.toBlob = (callback) => callback(null);
    });
    await openFromMenu(page, 'Export PDF');
    const dialog = page.getByRole('dialog', { name: 'PDF Not Created' });
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true });

    test('opens the share sheet with the PDF', async ({ page }) => {
      await page.addInitScript(() => {
        const shared: string[] = [];
        Object.assign(window, { shared });
        Object.assign(navigator, {
          canShare: () => true,
          share: async ({ files }: { files: File[] }) => {
            // Browsers refuse to share unless it directly follows a tap.
            shared.push(`${files[0].type} ${files[0].name} ${navigator.userActivation.isActive}`);
          },
        });
      });
      await startPlay(page);
      await openFromMenu(page, 'Export PDF');
      await expect
        .poll(() => page.evaluate(() => (window as unknown as { shared: string[] }).shared))
        .toEqual([expect.stringMatching(/^application\/pdf management-[\d-]+-scoreboard\.pdf true$/)]);
    });
  });
});
