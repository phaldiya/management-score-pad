import { expect, type Page } from '@playwright/test';

import { openFromMenu, setStepperValue, test } from '../helpers.ts';

const PLAYERS = ['Alice', 'Bob', 'Charlie'];
// 3 players → 17 cards. Bids must NOT total 17 (dealer rule); results MUST total 17.
const BIDS = [5, 5, 5]; // total=15 ≠ 17 ✓
const RESULTS = [5, 5, 7]; // total=17 ✓ — Alice and Bob meet their bids, Charlie misses

async function gotoSetup(page: Page) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
}

async function startGame(page: Page) {
  for (let i = 0; i < PLAYERS.length; i++) {
    await page.getByPlaceholder(`Player ${i + 1}`).fill(PLAYERS[i]);
  }
  await page.getByRole('button', { name: /Start Game/ }).click();
  await expect(page).toHaveURL(/#\/game/);
}

async function playRound(page: Page, bids: number[], results: number[]) {
  await page.locator('button', { hasText: /Start First Play|Next Play/ }).click();
  await expect(page.getByText('Place Bids')).toBeVisible();
  for (let i = 0; i < bids.length; i++) {
    const row = page.locator('div.flex.items-center.gap-2', { hasText: PLAYERS[i] });
    await setStepperValue(row.locator('input[type="number"]'), bids[i]);
  }
  await page.getByRole('button', { name: 'Play!' }).click();

  await page.getByRole('button', { name: 'Enter Results' }).click();
  await expect(page.getByRole('heading', { name: /Enter Results/ })).toBeVisible();
  for (let i = 0; i < results.length; i++) {
    const row = page.locator('div.flex.items-center.gap-2', { hasText: PLAYERS[i] });
    await setStepperValue(row.locator('input[type="number"]'), results[i]);
  }
  await page.getByRole('button', { name: 'Submit Results' }).click();
}

/** Compress a fresh 3-player classic game into a transfer URL path (QR code payload). */
async function buildClassicTransferUrl(page: Page): Promise<string> {
  return page.evaluate(async () => {
    const down = Array.from({ length: 17 }, (_, i) => 17 - i);
    const state = {
      gameId: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
      gamePhase: 'playing',
      gameMode: 'classic',
      players: [
        { id: 'p1', name: 'Alice', avatar: 'bottts:Zoe' },
        { id: 'p2', name: 'Bob', avatar: 'bottts:Zoe' },
        { id: 'p3', name: 'Charlie', avatar: 'bottts:Zoe' },
      ],
      rounds: [],
      currentRoundIndex: -1,
      cardSequence: [...down, ...down.slice(0, -1).reverse()],
      maxCardsPerPlayer: 17,
      totalGames: 33,
    };
    const payload = JSON.stringify({ v: 1, state });
    const input = new TextEncoder().encode(payload);
    const cs = new CompressionStream('deflate');
    const writer = cs.writable.getWriter();
    writer.write(input);
    writer.close();
    const reader = cs.readable.getReader();
    const chunks: Uint8Array[] = [];
    let totalLength = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      totalLength += value.length;
    }
    const compressed = new Uint8Array(totalLength);
    let offset = 0;
    for (const chunk of chunks) {
      compressed.set(chunk, offset);
      offset += chunk.length;
    }
    let binary = '';
    for (const byte of compressed) {
      binary += String.fromCharCode(byte);
    }
    const encoded = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return `/#/import?d=${encoded}`;
  });
}

function readActiveGameMode(page: Page) {
  return page.evaluate(() => {
    const gameId = localStorage.getItem('management-score-pad-active');
    if (!gameId) return null;
    const raw = localStorage.getItem(`management-score-pad-${gameId}`);
    return raw ? (JSON.parse(raw).gameMode ?? null) : null;
  });
}

test.describe('Game Mode', () => {
  test.beforeEach(async ({ page }) => {
    await gotoSetup(page);
  });

  test('setup page defaults to Classic with scoring rules shown', async ({ page }) => {
    const classic = page.getByRole('button', { name: 'Classic' }).first();
    const advance = page.getByRole('button', { name: 'Advance' }).first();
    const pro = page.getByRole('button', { name: 'Pro' }).first();
    await expect(classic).toHaveAttribute('aria-pressed', 'true');
    await expect(advance).toHaveAttribute('aria-pressed', 'false');
    await expect(pro).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByText('Exact bid scores bid × 10').first()).toBeVisible();
    await expect(page.getByText('Last play counts double').first()).toBeVisible();
  });

  test('switching to Advance updates rules and shows the + badge on the app icon', async ({ page }) => {
    await expect(page.getByTestId('advance-mode-badge')).toHaveCount(0);

    await page.getByRole('button', { name: 'Advance' }).first().click();

    await expect(page.getByRole('button', { name: 'Advance' }).first()).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Exact bid scores 10 + 5 × bid').first()).toBeVisible();
    await expect(page.getByText('Last play counts double').first()).toBeVisible();
    await expect(page.getByTestId('advance-mode-badge').first()).toBeVisible();
  });

  test('switching to Pro updates rules and shows the ± badge on the app icon', async ({ page }) => {
    await expect(page.getByTestId('pro-mode-badge')).toHaveCount(0);

    await page.getByRole('button', { name: 'Pro' }).first().click();

    await expect(page.getByRole('button', { name: 'Pro' }).first()).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Missed bid scores −5 for each hand over or under').first()).toBeVisible();
    await expect(page.getByText('From the 3rd exact bid in a row, bids of 1 or more add +10').first()).toBeVisible();
    await expect(page.getByText('Last play counts double').first()).toBeVisible();
    await expect(page.getByTestId('pro-mode-badge').first()).toBeVisible();
    await expect(page.getByTestId('advance-mode-badge')).toHaveCount(0);
  });

  test('game mode is stored with the game state and restored on reload', async ({ page }) => {
    await page.getByRole('button', { name: 'Advance' }).first().click();
    await startGame(page);

    expect(await readActiveGameMode(page)).toBe('advance');

    await page.reload();
    await expect(page.getByTestId('advance-mode-badge').first()).toBeVisible();
  });

  test('mode can be switched on the game page before the first play', async ({ page }) => {
    await startGame(page);
    expect(await readActiveGameMode(page)).toBe('classic');

    await page.getByRole('button', { name: 'Advance' }).click();
    expect(await readActiveGameMode(page)).toBe('advance');
    await expect(page.getByTestId('advance-mode-badge').first()).toBeVisible();
  });

  test('mode toggle is not available after the first play starts', async ({ page }) => {
    await startGame(page);
    await playRound(page, BIDS, RESULTS);
    await expect(page.getByRole('button', { name: 'Classic', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Advance', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Pro', exact: true })).toHaveCount(0);
  });

  test('classic mode scores bid × 10', async ({ page }) => {
    await startGame(page);
    await playRound(page, BIDS, RESULTS);

    // Alice and Bob met bid 5 → 50 each; Charlie missed → 0.
    const row = page.locator('tbody tr').first();
    await expect(row).toContainText('50');
    const cells = row.locator('td');
    await expect(cells.nth(1)).toContainText('50');
    await expect(cells.nth(2)).toContainText('50');
    await expect(cells.nth(3)).toContainText('0');
  });

  test('advance mode scores 10 + 5 × bid', async ({ page }) => {
    await page.getByRole('button', { name: 'Advance' }).first().click();
    await startGame(page);
    await playRound(page, BIDS, RESULTS);

    // Alice and Bob met bid 5 → 35 each; Charlie missed → 0.
    const row = page.locator('tbody tr').first();
    const cells = row.locator('td');
    await expect(cells.nth(1)).toContainText('35');
    await expect(cells.nth(2)).toContainText('35');
    await expect(cells.nth(3)).toContainText('0');
  });

  test('pro mode rewards high bids and charges for every hand off', async ({ page }) => {
    await page.getByRole('button', { name: 'Pro' }).first().click();
    await startGame(page);
    // Bids total 10 ≠ 17 ✓; results total 17 ✓.
    await playRound(page, [0, 5, 5], [1, 5, 11]);

    // Alice missed nil by 1 → −5; Bob met bid 5 → 35; Charlie missed bid 5 by 6 → −30.
    const row = page.locator('tbody tr').first();
    const cells = row.locator('td');
    await expect(cells.nth(1)).toContainText('-5');
    await expect(cells.nth(2)).toContainText('35');
    await expect(cells.nth(3)).toContainText('-30');
  });

  test('pro mode gives a streak bonus and doubles the last play', async ({ page }) => {
    await page.getByRole('button', { name: 'Pro' }).first().click();
    await startGame(page);
    const cell = (play: number, column: number) => page.locator('tbody tr').nth(play).locator('td').nth(column);

    // Alice makes every bid, Bob is always 1 over, and Charlie takes the rest.
    await playRound(page, [0, 0, 15], [0, 1, 16]);
    await playRound(page, [0, 0, 14], [0, 1, 15]);
    await expect(page.getByText('streak bonus')).toHaveCount(0);
    await playRound(page, [2, 0, 12], [2, 1, 12]);
    await expect(cell(2, 1)).toContainText('30');
    await expect(cell(2, 1)).toContainText('+10 streak bonus');
    await expect(cell(2, 2)).not.toContainText('streak bonus');
    await expect(page.getByText('Last play counts double')).toHaveCount(0);

    // Shorten the saved game, so the next play is its last.
    await page.evaluate(() => {
      const key = `management-score-pad-${localStorage.getItem('management-score-pad-active')}`;
      const game = JSON.parse(localStorage.getItem(key) ?? '{}');
      localStorage.setItem(key, JSON.stringify({ ...game, totalGames: 4, cardSequence: game.cardSequence.slice(0, 4) }));
    });
    await page.reload();
    await page.getByRole('button', { name: 'Restore Game' }).click();
    await expect(page.getByRole('button', { name: /Next Play/ })).toBeVisible();
    await expect(page.getByText('Last play counts double')).toBeVisible();
    await playRound(page, [2, 0, 11], [2, 1, 11]);
    // Bid 2 is worth 20, doubled to 40, plus the streak bonus.
    await expect(cell(3, 1)).toContainText('50');
    await expect(cell(3, 2)).toContainText('-10');
    await expect(cell(3, 0)).toContainText('Last play counts double');
  });

  test('a Power Play is announced before the bids, marked on its card and counts double', async ({ page }) => {
    // With this, the first two picks are play 25 and play 1, so Advance doubles play 1 and Classic does not.
    await page.addInitScript(() => {
      Math.random = () => 0;
    });
    await page.reload();
    await page.getByRole('button', { name: 'Advance' }).first().click();
    await startGame(page);
    const firstCell = page.locator('tbody tr').first().locator('td').nth(1);

    await expect(page.getByText('Power Play counts double')).toBeVisible();
    await playRound(page, [2, 0, 14], [2, 1, 14]);
    await expect(firstCell).toContainText('40');
    await expect(page.getByRole('button', { name: 'View play 1 details, Power Play' })).toBeVisible();
    await expect(page.getByText('Power Play counts double')).toHaveCount(0);

    await firstCell.hover();
    await expect(page.getByRole('tooltip')).toContainText(/Bid 2, won 2.*10 \+ 5 × 2\s*20.*Power Play\s*× 2.*Score\s*40/s);
    await page.getByRole('button', { name: 'Menu', exact: true }).hover();
    await expect(page.getByRole('tooltip')).toHaveCount(0);

    await page.reload();
    await page.getByRole('button', { name: 'Restore Game' }).click();
    await expect(firstCell).toContainText('40');

    await page.getByRole('button', { name: /^Game mode/ }).click();
    // Classic would take back the double of play 1. Pro only adds play 2, which has not started yet.
    const switchPopup = page.getByRole('dialog');
    const classic = switchPopup.getByRole('button', { name: 'Classic' });
    await expect(classic).toBeDisabled();
    await expect(classic).toContainText('Can’t switch: play 1 would no longer count double');
    await switchPopup.getByRole('button', { name: 'Pro' }).click();
    await switchPopup.getByRole('button', { name: 'Switch Mode' }).click();
    await expect(page.getByRole('button', { name: /^Game mode/ })).toHaveAccessibleName('Game mode: Pro');
    await expect(firstCell).toContainText('40');
  });

  test('restoring a stored game overrides the selected game mode', async ({ page }) => {
    // Save a classic game, then flip the mode preference to advance (as if changed in another session).
    await startGame(page);
    expect(await readActiveGameMode(page)).toBe('classic');
    await page.evaluate(() => localStorage.setItem('management-score-pad-mode', 'advance'));

    // A fresh visit offers to restore the stored game — its classic mode must win over the advance preference.
    await page.goto('/');
    await page.getByRole('button', { name: 'Restore Game' }).click();
    await expect(page).toHaveURL(/#\/game/);
    await expect(page.getByText('No plays yet')).toBeVisible();
    await expect(page.getByTestId('advance-mode-badge')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Classic', exact: true })).toHaveAttribute('aria-pressed', 'true');
  });

  test('importing a game via QR code overrides the selected game mode', async ({ page }) => {
    // Select Advance, then import a classic game via a QR payload.
    await page.getByRole('button', { name: 'Advance' }).first().click();
    await expect(page.getByTestId('advance-mode-badge').first()).toBeVisible();

    // Import the classic game — its mode must win over the advance selection.
    const transferUrl = await buildClassicTransferUrl(page);
    await page.goto(transferUrl);
    await page.getByRole('button', { name: 'Import Game' }).click();
    await expect(page).toHaveURL(/#\/game/);
    await expect(page.getByText('No plays yet')).toBeVisible();
    await expect(page.getByTestId('advance-mode-badge')).toHaveCount(0);
    expect(await readActiveGameMode(page)).toBe('classic');
  });

  test('the mode button in the header switches the mode mid-game', async ({ page }) => {
    const modeButton = page.getByRole('button', { name: /^Game mode:/ });
    await expect(modeButton).toBeHidden();
    await startGame(page);
    await playRound(page, BIDS, RESULTS);

    await expect(modeButton).toHaveAccessibleName('Game mode: Classic');
    await expect(modeButton.getByTestId('classic-mode-icon')).toBeVisible();
    await modeButton.click();
    await expect(page.getByRole('heading', { name: 'Switch Game Mode' })).toBeVisible();

    // Switch Classic → Pro and confirm; completed round is re-scored (50/50/0 → 35/35/−10).
    await page.getByRole('button', { name: 'Pro' }).click();
    await page.getByRole('button', { name: 'Switch Mode' }).click();
    await expect(page.getByRole('heading', { name: 'Switch Game Mode' })).toHaveCount(0);

    const cells = page.locator('tbody tr').first().locator('td');
    await expect(cells.nth(1)).toContainText('35');
    await expect(cells.nth(2)).toContainText('35');
    await expect(cells.nth(3)).toContainText('-10');
    await expect(page.getByTestId('pro-mode-badge').first()).toBeVisible();
    await expect(modeButton).toHaveAccessibleName('Game mode: Pro');
    await expect(modeButton.getByTestId('pro-mode-icon')).toBeVisible();
    expect(await readActiveGameMode(page)).toBe('pro');
  });

  test('has no hidden ways to switch the mode', async ({ page }) => {
    await startGame(page);
    const switchPopup = page.getByRole('heading', { name: 'Switch Game Mode' });
    await page.locator('header img').click({ clickCount: 6 });
    await expect(switchPopup).toBeHidden();

    await openFromMenu(page, 'Game Rules');
    await page.getByRole('tab', { name: 'Scoring' }).click();
    await page.getByRole('columnheader', { name: 'Pro' }).click({ clickCount: 4 });
    await expect(switchPopup).toBeHidden();
  });

  test('Shift+M opens the mode switch dialog and Escape closes it', async ({ page }) => {
    await startGame(page);

    // Opening over another popup replaces it — popups never stack.
    await openFromMenu(page, 'Game Rules');
    await expect(page.getByRole('heading', { name: 'Game Rules' })).toBeVisible();
    await page.keyboard.press('Shift+M');
    await expect(page.getByRole('heading', { name: 'Switch Game Mode' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Game Rules' })).toHaveCount(0);

    // Confirm is disabled while the current mode is selected.
    await expect(page.getByRole('button', { name: 'Switch Mode' })).toBeDisabled();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { name: 'Switch Game Mode' })).toHaveCount(0);
    expect(await readActiveGameMode(page)).toBe('classic');
  });

  test('a new game defaults to the last game mode', async ({ page }) => {
    await page.getByRole('button', { name: 'Advance' }).first().click();
    await startGame(page);

    // Abandon and start over — setup page should come back in Advance mode.
    await openFromMenu(page, 'New Game');
    await expect(page.getByRole('button', { name: 'Advance' }).first()).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('advance-mode-badge').first()).toBeVisible();

    // Even in a fresh session (only the mode preference kept), Advance stays the default.
    await page.evaluate(() => {
      const mode = localStorage.getItem('management-score-pad-mode');
      localStorage.clear();
      if (mode) localStorage.setItem('management-score-pad-mode', mode);
    });
    await page.reload();
    await expect(page.getByRole('button', { name: 'Advance' }).first()).toHaveAttribute('aria-pressed', 'true');
  });
});
