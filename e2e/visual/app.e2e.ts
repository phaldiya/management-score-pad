import { expect, test, type Page } from '@playwright/test';

import { openFromMenu, setStepperValue } from '../helpers.ts';

/**
 * Avatars are auto-picked with Math.random at setup, which would vary every run.
 * Pin Math.random to a constant before the app loads so getRandomAvatar always
 * takes the first still-available avatar — deterministic regardless of how many
 * times Math.random is called, so players get fixed (and distinct) avatars and
 * screenshots stay stable without masking.
 */
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
});

/** Set up a game with the given players and navigate to the game page. */
async function setupGame(page: Page, players: string[]) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  for (let i = 0; i < players.length; i++) {
    if (i >= 3) {
      await page.getByRole('button', { name: 'Add Player' }).click();
    }
    await page.getByPlaceholder(`Player ${i + 1}`).fill(players[i]);
  }
  await page.getByRole('button', { name: /Start Game/ }).click();
  await expect(page).toHaveURL(/#\/game/);
}

/** Play through all rounds to reach the "Game Complete!" state. */
async function playFullGame(page: Page, players: string[]) {
  await setupGame(page, players);

  const maxCards = Math.floor(52 / players.length);
  const cardSequence: number[] = [];
  for (let c = maxCards; c >= 1; c--) cardSequence.push(c);
  for (let c = 2; c <= maxCards; c++) cardSequence.push(c);

  for (let round = 0; round < cardSequence.length; round++) {
    const cardCount = cardSequence[round];

    // Bids: all zeros when cardCount=1, otherwise first player bids 1
    const bids = new Array(players.length).fill(0);
    if (cardCount > 1) bids[0] = 1;

    // Results: first player gets all cards, rest get 0
    const results = new Array(players.length).fill(0);
    results[0] = cardCount;

    // Open bid popup and submit
    const actionButton = page.locator('button', { hasText: /Start First Play|Next Play/ });
    await actionButton.click();
    await expect(page.getByText('Place Bids')).toBeVisible();
    for (let i = 0; i < bids.length; i++) {
      const row = page.locator('div.flex.items-center.gap-2', { hasText: players[i] });
      await setStepperValue(row.locator('input[type="number"]'), bids[i]);
    }
    await page.getByRole('button', { name: 'Play!' }).click();

    // Open results popup and submit
    await page.getByRole('button', { name: 'Enter Results' }).click();
    await expect(page.getByRole('heading', { name: /Enter Results/ })).toBeVisible();
    const resultInputs = page.locator('input[type="number"]');
    for (let i = 0; i < results.length; i++) {
      await setStepperValue(resultInputs.nth(i), results[i]);
    }
    await page.getByRole('button', { name: 'Submit Results' }).click();
  }

  await expect(page.getByRole('button', { name: 'Game Complete!' })).toBeVisible();
}

test.describe('Avatar Picker', () => {
  test('avatar picker open on setup page', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.getByPlaceholder('Player 1').fill('Alice');
    await page.getByPlaceholder('Player 2').fill('Bob');
    await page.getByPlaceholder('Player 3').fill('Charlie');
    // Pin Alice's avatar to a fixed choice so the grid's selected highlight is deterministic.
    await page.getByRole('button', { name: 'Change avatar for Alice' }).click();
    await page.locator('.grid button').nth(0).click();
    await page.getByRole('button', { name: 'Change avatar for Alice' }).click();
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot('avatar-picker-open.png');
  });
});

test.describe('Visual Regression', () => {
  test('setup page default state', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot('setup-default.png');
  });

  test('setup page with players filled', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.getByPlaceholder('Player 1').fill('Alice');
    await page.getByPlaceholder('Player 2').fill('Bob');
    await page.getByPlaceholder('Player 3').fill('Charlie');
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot('setup-players-filled.png');
  });

  test('setup page with duplicate error', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.getByPlaceholder('Player 1').fill('Alice');
    await page.getByPlaceholder('Player 2').fill('alice');
    await page.getByPlaceholder('Player 3').fill('Bob');
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot('setup-duplicate-error.png');
  });

  test('game page empty scoreboard', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.getByPlaceholder('Player 1').fill('Alice');
    await page.getByPlaceholder('Player 2').fill('Bob');
    await page.getByPlaceholder('Player 3').fill('Charlie');
    await page.getByRole('button', { name: /Start Game/ }).click();
    await expect(page).toHaveURL(/#\/game/);
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot('game-empty-scoreboard.png');
  });

  test('game page after one completed round', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.getByPlaceholder('Player 1').fill('Alice');
    await page.getByPlaceholder('Player 2').fill('Bob');
    await page.getByPlaceholder('Player 3').fill('Charlie');
    await page.getByRole('button', { name: /Start Game/ }).click();

    // Place bids: 5+5+5=15 (valid for 17 cards)
    await page.getByRole('button', { name: 'Start First Play' }).click();
    for (const name of ['Alice', 'Bob', 'Charlie']) {
      const row = page.locator('div.flex.items-center.gap-2', { hasText: name });
      await setStepperValue(row.locator('input[type="number"]'), 5);
    }
    await page.getByRole('button', { name: 'Play!' }).click();

    // Enter results: 10+5+2=17
    await page.getByRole('button', { name: 'Enter Results' }).click();
    const resultInputs = page.locator('input[type="number"]');
    await setStepperValue(resultInputs.nth(0), 10);
    await setStepperValue(resultInputs.nth(1), 5);
    await setStepperValue(resultInputs.nth(2), 2);
    await page.getByRole('button', { name: 'Submit Results' }).click();

    await expect(page.getByRole('button', { name: /Next Play/ })).toBeVisible();
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot('game-one-round-completed.png');
  });
});

test.describe('Game Rules', () => {
  test('menu open during a game', async ({ page }) => {
    await setupGame(page, ['Alice', 'Bob', 'Charlie']);
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await expect(page.getByRole('navigation').getByRole('list')).toBeVisible();
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot('menu-open.png');
  });

  test('game rules setup tab', async ({ page }) => {
    await setupGame(page, ['Alice', 'Bob', 'Charlie']);
    await openFromMenu(page, 'Game Rules');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot('game-rules-setup-tab.png');
  });

  test('game rules gameplay tab', async ({ page }) => {
    await setupGame(page, ['Alice', 'Bob', 'Charlie']);
    await openFromMenu(page, 'Game Rules');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('tab', { name: 'Gameplay' }).click();
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot('game-rules-gameplay-tab.png');
  });

  test('game rules scoring tab', async ({ page }) => {
    await setupGame(page, ['Alice', 'Bob', 'Charlie']);
    await openFromMenu(page, 'Game Rules');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('tab', { name: 'Scoring' }).click();
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot('game-rules-scoring-tab.png');
  });

  test('game rules share tab', async ({ page }) => {
    await setupGame(page, ['Alice', 'Bob', 'Charlie']);
    await openFromMenu(page, 'Game Rules');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('tab', { name: 'Share' }).click();
    await expect(page.getByRole('img', { name: 'QR code to open Management Score Pad' })).toBeVisible();
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot('game-rules-share-tab.png');
  });
});

test.describe('Max Players & Layout', () => {
  test('setup page with 9 players (max reached, no Add Player button)', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const names = ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Henry', 'Isabella'];
    for (let i = 0; i < names.length; i++) {
      if (i >= 3) {
        await page.getByRole('button', { name: 'Add Player' }).click();
      }
      await page.getByPlaceholder(`Player ${i + 1}`).fill(names[i]);
    }
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot('setup-9-players-max.png');
  });

  test('game scoreboard with 6 players', async ({ page }) => {
    await setupGame(page, ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank']);
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot('game-scoreboard-6-players.png');
  });

  test('game scoreboard with 9 players', async ({ page }) => {
    await setupGame(page, ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Henry', 'Isabella']);
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot('game-scoreboard-9-players.png');
  });

  test('bid popup with 6 players', async ({ page }) => {
    await setupGame(page, ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank']);
    await page.getByRole('button', { name: 'Start First Play' }).click();
    await expect(page.getByText('Place Bids')).toBeVisible();
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot('bid-popup-6-players.png');
  });

  test('bid popup with 6 players on a sideways phone', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'visual-mobile', 'phones only');
    await page.setViewportSize({ width: 832, height: 340 });
    await setupGame(page, ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank']);
    await page.getByRole('button', { name: 'Start First Play' }).click();
    await expect(page.getByText('Place Bids')).toBeVisible();
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot('bid-popup-6-players-sideways.png');
  });
});

test.describe('Winner Screen', () => {
  test('scoreboard with Game Complete button (3 players)', async ({ page }) => {
    await playFullGame(page, ['Alice', 'Bob', 'Charlie']);
    // The totals count up to their final value.
    await expect(page.locator('thead')).toContainText('240');
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot('winner-scoreboard-complete.png');
  });

  test('winner popup with 3 players', async ({ page }) => {
    await playFullGame(page, ['Alice', 'Bob', 'Charlie']);
    await page.getByRole('button', { name: 'Game Complete!' }).click();
    await page.waitForTimeout(500);
    await page.evaluate(() => document.querySelectorAll('.confetti-piece').forEach((el) => el.remove()));
    await expect(page).toHaveScreenshot('winner-popup-3-players.png');
  });

  test('winner popup with 6 players', async ({ page }) => {
    await playFullGame(page, ['P1', 'P2', 'P3', 'P4', 'P5', 'P6']);
    await page.getByRole('button', { name: 'Game Complete!' }).click();
    await page.waitForTimeout(500);
    await page.evaluate(() => document.querySelectorAll('.confetti-piece').forEach((el) => el.remove()));
    await expect(page).toHaveScreenshot('winner-popup-6-players.png');
  });
});

test.describe('Dark Mode', () => {
  test.use({ colorScheme: 'dark' });

  test('setup page', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveScreenshot('dark-setup.png');
  });

  test('bid popup with 6 players', async ({ page }) => {
    await setupGame(page, ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank']);
    await page.getByRole('button', { name: 'Start First Play' }).click();
    await expect(page.getByText('Place Bids')).toBeVisible();
    await expect(page).toHaveScreenshot('dark-bid-popup-6-players.png');
  });

  test('winner popup with 3 players', async ({ page }) => {
    await playFullGame(page, ['Alice', 'Bob', 'Charlie']);
    await page.getByRole('button', { name: 'Game Complete!' }).click();
    await page.waitForTimeout(500);
    await page.evaluate(() => document.querySelectorAll('.confetti-piece').forEach((el) => el.remove()));
    await expect(page).toHaveScreenshot('dark-winner-popup-3-players.png');
  });
});
