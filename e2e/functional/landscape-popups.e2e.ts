import { expect, test, type Locator, type Page } from '@playwright/test';

import { openFromMenu, setStepperValue } from '../helpers.ts';

const PLAYERS = ['Isabella', 'Jonathan', 'Kimberly', 'Lawrence', 'Margaret', 'Nicholas'];

// Page area left on phones held sideways, once the browser's own bars are taken off.
const PHONES = [
  { name: 'iPhone 13 Pro Max', viewport: { width: 832, height: 340 } },
  { name: 'iPhone SE', viewport: { width: 667, height: 320 } },
];

async function startSixPlayerGame(page: Page) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  for (const [i, name] of PLAYERS.entries()) {
    if (i >= 3) await page.getByRole('button', { name: 'Add Player' }).click();
    await page.getByPlaceholder(`Player ${i + 1}`).fill(name);
  }
  await page.getByRole('button', { name: /Start Game/ }).click();
  await expect(page.getByRole('button', { name: 'Start First Play' })).toBeVisible();
}

/** The named button and Close are fully on screen before any scrolling. */
async function expectReachable(dialog: Locator, buttonName?: string) {
  await expect(dialog.getByRole('button', { name: 'Close' })).toBeInViewport({ ratio: 1 });
  if (buttonName) {
    await expect(dialog.getByRole('button', { name: buttonName })).toBeInViewport({ ratio: 1 });
  }
}

for (const { name, viewport } of PHONES) {
  test.describe(`Popups on a sideways ${name}`, () => {
    test.use({ viewport });

    test('a full play can be scored without scrolling', async ({ page }) => {
      await startSixPlayerGame(page);
      const dialog = page.getByRole('dialog');
      const lastPlayerButton = (label: string) => dialog.getByRole('button', { name: `Increase ${label} for` }).last();

      await page.getByRole('button', { name: 'Start First Play' }).click();
      await expectReachable(dialog, 'Play!');
      await expect(lastPlayerButton('bid')).toBeInViewport({ ratio: 1 });
      await dialog.getByRole('button', { name: 'Play!' }).click();

      await page.getByRole('button', { name: 'Enter Results' }).click();
      await expectReachable(dialog, 'Submit Results');
      await expect(lastPlayerButton('result')).toBeInViewport({ ratio: 1 });
      await setStepperValue(dialog.locator('input[type="number"]').first(), 8);
      await dialog.getByRole('button', { name: 'Submit Results' }).click();

      await page.locator('tbody tr').first().getByRole('button').first().click();
      await expect(dialog.getByRole('heading', { name: 'Details' })).toBeVisible();
      await expectReachable(dialog);
      await expect(dialog.getByText('Nicholas')).toBeInViewport({ ratio: 1 });

      await dialog.getByRole('button', { name: 'Edit play 1' }).click();
      await expectReachable(dialog, 'Save Changes');
    });

    test('every menu item is on screen', async ({ page }) => {
      await startSixPlayerGame(page);
      await page.getByRole('button', { name: 'Start First Play' }).click();
      await page.getByRole('button', { name: 'Play!' }).click();
      await page.getByRole('button', { name: 'Menu', exact: true }).click();
      const items = page.getByRole('navigation').getByRole('listitem');
      await expect(items).toHaveCount(6);
      for (const item of await items.all()) await expect(item).toBeInViewport({ ratio: 1 });
    });

    test('the page itself does not scroll once the game starts', async ({ page }) => {
      await startSixPlayerGame(page);
      const { height, scrollTop } = await page.evaluate(() => ({
        height: document.documentElement.scrollHeight,
        scrollTop: document.documentElement.scrollTop,
      }));
      expect(height).toBe(viewport.height);
      expect(scrollTop).toBe(0);
    });

    test('header popups keep their buttons on screen', async ({ page }) => {
      await startSixPlayerGame(page);
      const dialog = page.getByRole('dialog');
      // New Game only asks for confirmation once a play has started.
      await page.getByRole('button', { name: 'Start First Play' }).click();
      await dialog.getByRole('button', { name: 'Play!' }).click();

      for (const [opener, button] of [
        ['Transfer Game', 'Copy Link'],
        ['Game Rules', undefined],
        ['Keyboard Shortcuts', undefined],
        ['Game History', undefined],
        ['New Game', 'Yes, New Game'],
      ] as const) {
        await openFromMenu(page, opener);
        await expectReachable(dialog, button);
        await dialog.getByRole('button', { name: 'Close' }).click();
        await expect(dialog).toBeHidden();
      }
    });
  });
}
