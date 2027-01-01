import { expect, type Page } from '@playwright/test';

import { openFromMenu, test } from '../helpers.ts';

const PLAYERS = ['Alexandria Stone', 'Bob', 'Christopher', 'Dave', 'Evangeline', 'Frank'];
const MIN_TARGET = 44;

test.use({ hasTouch: true, isMobile: true });

async function fillPlayers(page: Page) {
  await page.goto('/');
  for (const [i, name] of PLAYERS.entries()) {
    if (i >= 3) await page.getByRole('button', { name: 'Add Player' }).tap();
    await page.getByPlaceholder(`Player ${i + 1}`).fill(name);
  }
}

async function startGame(page: Page) {
  await fillPlayers(page);
  await page.getByRole('button', { name: /Start Game/ }).tap();
  await expect(page).toHaveURL(/#\/game/);
}

async function playFirstRound(page: Page) {
  const dialog = page.getByRole('dialog');
  await page.getByRole('button', { name: 'Start First Play' }).tap();
  await dialog.getByRole('button', { name: 'Play!' }).tap();
  await page.getByRole('button', { name: 'Enter Results' }).tap();
  const increase = dialog.getByRole('button', { name: 'Increase result for Bob' });
  for (let i = 0; i < 8; i++) await increase.tap();
  await dialog.getByRole('button', { name: 'Submit Results' }).tap();
  await expect(dialog).toBeHidden();
}

async function findSmallButtons(page: Page) {
  return page
    .locator('button:visible')
    .evaluateAll(
      (buttons, min) =>
        buttons
          .map((button) => ({ name: button.ariaLabel ?? button.textContent, rect: button.getBoundingClientRect() }))
          .filter(({ rect }) => Math.round(rect.width) < min || Math.round(rect.height) < min)
          .map(({ name, rect }) => `${name}: ${rect.width}x${rect.height}`),
      MIN_TARGET,
    );
}

/** Safari on iPhone zooms the page in when a field with smaller text gets focus. */
async function findZoomingFields(page: Page) {
  return page
    .locator('input:visible')
    .evaluateAll((inputs) =>
      inputs.filter((input) => Number.parseFloat(getComputedStyle(input).fontSize) < 16).map((input) => input.ariaLabel),
    );
}

const SCREENS = [
  { name: 'portrait phone', viewport: { width: 375, height: 667 } },
  { name: 'landscape phone', viewport: { width: 832, height: 340 } },
  { name: 'tablet', viewport: { width: 768, height: 1024 } },
];

for (const { name, viewport } of SCREENS) {
  test.describe(name, () => {
    test.use({ viewport });

    test('has finger-sized buttons and fields that do not zoom', async ({ page }) => {
      const dialog = page.getByRole('dialog');
      const check = async () => {
        expect(await findSmallButtons(page)).toEqual([]);
        expect(await findZoomingFields(page)).toEqual([]);
      };

      await fillPlayers(page);
      await check();
      await page.getByRole('button', { name: /Start Game/ }).tap();
      await check();
      await page.getByRole('button', { name: 'Start First Play' }).tap();
      await expect(dialog).toBeVisible();
      await check();
      await dialog.getByRole('button', { name: 'Play!' }).tap();
      await page.getByRole('button', { name: 'Enter Results' }).tap();
      await expect(dialog).toBeVisible();
      await check();
    });

    test('has finger-sized buttons when correcting a play', async ({ page }) => {
      await startGame(page);
      await playFirstRound(page);
      await page.getByRole('button', { name: 'View play 1 details' }).tap();
      await expect(page.getByRole('button', { name: 'Edit play 1' })).toBeInViewport({ ratio: 1 });
      expect(await findSmallButtons(page)).toEqual([]);
      await page.getByRole('button', { name: 'Edit play 1' }).tap();
      await expect(page.getByRole('dialog', { name: /Edit Play/ })).toBeVisible();
      expect(await findSmallButtons(page)).toEqual([]);
      expect(await findZoomingFields(page)).toEqual([]);
    });

    test('shows all six players without scrolling sideways', async ({ page }) => {
      await startGame(page);
      await playFirstRound(page);
      for (const player of PLAYERS) {
        await expect(page.getByRole('columnheader', { name: player })).toBeInViewport({ ratio: 1 });
      }
      await expect(page.locator('tbody tr').first()).toBeInViewport({ ratio: 0.9 });
    });
  });
}

test.describe('landscape phone setup', () => {
  test.use({ viewport: { width: 832, height: 340 } });

  test('can be scrolled to the start button by touch', async ({ page }) => {
    await page.goto('/');
    const startButton = page.getByRole('button', { name: 'Enter player names to start' });
    await expect(startButton).not.toBeInViewport({ ratio: 1 });

    const client = await page.context().newCDPSession(page);
    await client.send('Input.synthesizeScrollGesture', {
      x: 700,
      y: 250,
      yDistance: -400,
      gestureSourceType: 'touch',
    });
    await expect(startButton).toBeInViewport({ ratio: 1 });
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 375, height: 667 } });

  test('has a finger-sized menu without keyboard shortcuts', async ({ page }) => {
    await startGame(page);
    await page.getByRole('button', { name: 'Menu', exact: true }).tap();
    await expect(page.getByRole('button', { name: 'Game Rules' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Keyboard Shortcuts' })).toBeHidden();
    expect(await findSmallButtons(page)).toEqual([]);

    await page.touchscreen.tap(40, 500);
    await expect(page.getByRole('button', { name: 'Game Rules' })).toBeHidden();
    await expect(page.getByRole('dialog')).toBeHidden();
  });

  test('tapping a played card opens its details, where the last play can be deleted', async ({ page }) => {
    await startGame(page);
    await playFirstRound(page);

    await page.getByRole('button', { name: 'View play 1 details' }).tap();
    await expect(page.getByRole('dialog', { name: /Details/ })).toBeVisible();
    await page.getByRole('button', { name: 'Delete This Play' }).tap();
    await page.getByRole('dialog', { name: 'Delete Last Play?' }).getByRole('button', { name: 'Yes, Delete' }).tap();
    await expect(page.getByRole('button', { name: 'Start First Play' })).toBeVisible();
  });

  test('tapping a score explains it, until the next tap', async ({ page }) => {
    await startGame(page);
    await playFirstRound(page);
    const tooltip = page.getByRole('tooltip');
    const score = page.locator('tbody tr').first().locator('td').nth(1);

    await score.tap();
    await expect(tooltip).toContainText(/Bid 0, won 0.*Exact zero bid\s*10/s);
    await score.tap();
    await expect(tooltip).toHaveCount(0);

    await score.tap();
    await expect(tooltip).toBeVisible();
    await page.getByText('Insights').tap();
    await expect(tooltip).toHaveCount(0);
  });

  test('keeps the screen awake during a game and lets go afterwards', async ({ page }) => {
    await page.addInitScript(() => {
      const held = { count: 0 };
      Object.assign(window, { heldLocks: held });
      Object.defineProperty(navigator, 'wakeLock', {
        value: {
          request: async () => {
            held.count++;
            const lock = {
              released: false,
              release: async () => {
                lock.released = true;
                held.count--;
              },
            };
            return lock;
          },
        },
      });
    });
    const heldLocks = () => page.evaluate(() => (window as unknown as { heldLocks: { count: number } }).heldLocks.count);

    await fillPlayers(page);
    expect(await heldLocks()).toBe(0);
    await page.getByRole('button', { name: /Start Game/ }).tap();
    await expect.poll(heldLocks).toBe(1);
    await openFromMenu(page, 'New Game');
    await expect.poll(heldLocks).toBe(0);
  });
});

test.describe('dark mode', () => {
  test.use({ viewport: { width: 375, height: 667 }, colorScheme: 'dark' });

  test('darkens the app but keeps playing cards white', async ({ page }) => {
    await startGame(page);
    const brightness = (selector: string) =>
      page
        .locator(selector)
        .first()
        .evaluate((element) => {
          const context = document.createElement('canvas').getContext('2d') as CanvasRenderingContext2D;
          context.fillStyle = getComputedStyle(element).backgroundColor;
          context.fillRect(0, 0, 1, 1);
          const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
          return (red + green + blue) / 3;
        });

    expect(await brightness('header')).toBeLessThan(60);
    await page.getByRole('button', { name: 'Start First Play' }).tap();
    expect(await brightness('[role="dialog"] > div')).toBeLessThan(60);
    expect(await brightness('[role="dialog"] .light-only')).toBe(255);
  });
});
