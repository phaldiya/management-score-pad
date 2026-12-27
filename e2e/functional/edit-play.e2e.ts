import { expect, type Page, test } from '@playwright/test';

import { setStepperValue } from '../helpers.ts';

const PLAYERS = ['Alice', 'Bob', 'Charlie'];

async function playRound(page: Page, bids: number[], results: number[]) {
  const dialog = page.getByRole('dialog');
  await page.getByRole('button', { name: /Start First Play|Next Play/ }).click();
  for (const [i, bid] of bids.entries()) await setStepperValue(dialog.getByLabel(`Bid for ${PLAYERS[i]}`, { exact: true }), bid);
  await dialog.getByRole('button', { name: 'Play!' }).click();
  await page.getByRole('button', { name: 'Enter Results' }).click();
  for (const [i, won] of results.entries()) await setStepperValue(dialog.getByLabel(`Result for ${PLAYERS[i]}`, { exact: true }), won);
  await dialog.getByRole('button', { name: 'Submit Results' }).click();
  await expect(dialog).toBeHidden();
}

async function openEditor(page: Page, play: number) {
  await page.getByRole('button', { name: `View play ${play} details` }).click();
  await page.getByRole('button', { name: `Edit play ${play}` }).click();
  const editor = page.getByRole('dialog', { name: /Edit Play/ });
  await expect(editor).toBeVisible();
  return editor;
}

async function expectTotals(page: Page, totals: number[]) {
  for (const [i, total] of totals.entries()) {
    await expect(page.getByRole('columnheader', { name: PLAYERS[i] })).toContainText(new RegExp(`\\D${total}$`));
  }
}

test.describe('Editing an earlier play', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    for (const [i, name] of PLAYERS.entries()) await page.getByPlaceholder(`Player ${i + 1}`).fill(name);
    await page.getByRole('button', { name: /Start Game/ }).click();
    // 17 cards, then 16, then 15.
    await playRound(page, [5, 5, 5], [5, 5, 7]);
    await playRound(page, [4, 4, 6], [4, 4, 8]);
    await playRound(page, [3, 3, 3], [3, 3, 9]);
    await expectTotals(page, [120, 120, 0]);
  });

  test('corrects the play and every total, and keeps the later plays', async ({ page }) => {
    const editor = await openEditor(page, 1);
    await expect(editor.getByLabel('Bid for Alice', { exact: true })).toHaveValue('5');
    await expect(editor.getByLabel('Result for Charlie', { exact: true })).toHaveValue('7');

    await setStepperValue(editor.getByLabel('Bid for Bob', { exact: true }), 4);
    await setStepperValue(editor.getByLabel('Bid for Charlie', { exact: true }), 7);
    await editor.getByRole('button', { name: 'Save Changes' }).click();

    await expect(editor).toBeHidden();
    await expectTotals(page, [120, 70, 70]);
    await expect(page.locator('tbody tr')).toHaveCount(3);

    page.on('dialog', (dialog) => dialog.accept());
    await page.reload();
    await page.getByRole('button', { name: 'Restore Game' }).click();
    await expectTotals(page, [120, 70, 70]);
  });

  test('works while a later play is in progress', async ({ page }) => {
    await page.getByRole('button', { name: /Next Play/ }).click();
    await page.getByRole('button', { name: 'Play!' }).click();

    const editor = await openEditor(page, 2);
    await setStepperValue(editor.getByLabel('Result for Alice', { exact: true }), 5);
    await setStepperValue(editor.getByLabel('Result for Charlie', { exact: true }), 7);
    await editor.getByRole('button', { name: 'Save Changes' }).click();

    await expectTotals(page, [80, 120, 0]);
    await expect(page.getByRole('button', { name: 'Enter Results' })).toBeVisible();
  });

  test('cannot be saved while the bids or results break the rules', async ({ page }) => {
    const editor = await openEditor(page, 1);
    const save = editor.getByRole('button', { name: 'Save Changes' });
    await expect(save).toBeEnabled();

    await setStepperValue(editor.getByLabel('Result for Alice', { exact: true }), 6);
    await expect(editor.getByText('Won: 18 / 17 (must equal card count!)')).toBeVisible();
    await expect(save).toBeDisabled();

    await setStepperValue(editor.getByLabel('Result for Alice', { exact: true }), 5);
    await setStepperValue(editor.getByLabel('Bid for Alice', { exact: true }), 7);
    await expect(editor.getByText('Bids: 17 / 17 (cannot equal card count!)')).toBeVisible();
    await expect(save).toBeDisabled();
  });

  test('changes nothing when closed without saving', async ({ page }) => {
    for (const close of [() => page.keyboard.press('Escape'), () => page.getByRole('button', { name: 'Close' }).click()]) {
      const editor = await openEditor(page, 1);
      await setStepperValue(editor.getByLabel('Bid for Charlie', { exact: true }), 7);
      await close();
      await expect(editor).toBeHidden();
      await expectTotals(page, [120, 120, 0]);
    }
  });
});
