import { expect, test } from '@playwright/test';
import { at, connect, PASSWORD, signIn, START } from './support/app';
import { addGoal, tap } from './support/goals';

// Constitution V: the night must be easy.
const address = '10.3.0.1';
const questions = [1, 2, 3, 4].map((n) => `Did you do step ${n}?`);

const database = connect();
test.beforeAll(() => database.setPassword(PASSWORD));
test.afterAll(() => database.close());

test('three goals of four questions are done with taps only', async ({ page }) => {
  await database.clearGoals();
  await page.setExtraHTTPHeaders(at(START, address));
  await signIn(page);
  const titles = ['First', 'Second', 'Third'];
  for (const title of titles) await addGoal(page, at(START, address), title, questions);

  await page.goto('/check-in');
  for (const [index, title] of titles.entries()) {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(page.locator('input, textarea, select, [contenteditable]')).toHaveCount(0);
    for (const question of questions) await tap(page, question, 'Yes');
    for (const button of await page.locator('main button, main a').all()) {
      const box = await button.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.width).toBeGreaterThanOrEqual(44);
    }
    await expect(page.locator('main')).toContainText(`Goal ${index + 1} of 3`);
    await expect(page.locator('main')).toContainText('4 of 4 today.');
    await page.getByRole('link', { name: index < 2 ? 'Next goal' : 'Done' }).click();
  }
  expect(await database.rows('SELECT 1 FROM answers')).toHaveLength(12);
});
