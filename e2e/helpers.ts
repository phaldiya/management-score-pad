import { expect, type Locator, type Page, test as base } from '@playwright/test';

/** Power Plays are picked at random. This puts them at the end of the game, past the plays most tests score. */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.addInitScript(() => {
      Math.random = () => 0.999;
    });
    await use(page);
  },
});

/** Set a read-only stepper input to `value` by clicking its sibling +/- buttons. */
export async function setStepperValue(input: Locator, value: number) {
  const stepper = input.locator('..');
  // Wait for the form to initialize the value before computing the click delta.
  await expect(input).toHaveValue(/\d/);
  const current = Number(await input.inputValue()) || 0;
  const delta = value - current;
  if (delta !== 0) {
    const button = delta > 0 ? stepper.locator('button').last() : stepper.locator('button').first();
    // Dispatch all clicks in one round-trip; per-click Playwright clicks are too slow for full-game tests.
    await button.evaluate((btn, clicks) => {
      for (let i = 0; i < clicks; i++) {
        (btn as HTMLButtonElement).click();
      }
    }, Math.abs(delta));
  }
  await expect(input).toHaveValue(String(value));
}

type MenuItem = 'Transfer Game' | 'Export PDF' | 'New Game' | 'Game Rules' | 'Game History' | 'Keyboard Shortcuts';

export async function openFromMenu(page: Page, item: MenuItem) {
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('navigation').getByRole('button', { name: item }).click();
}
