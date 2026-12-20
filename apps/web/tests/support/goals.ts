import { expect, type Page } from '@playwright/test';

export const minimumFirst = ['Did you read at least one page?', 'Did you read 20 pages?'];

/** Adds a goal through the app, at the moment given in `headers`. */
export async function addGoal(
  page: Page,
  headers: Record<string, string>,
  title: string,
  questions: string[] = minimumFirst,
  extra: object = {},
): Promise<string> {
  const text = JSON.stringify({ version: 1, title, questions: questions.map((q) => ({ text: q })), ...extra });
  const response = await page.request.post('/api/goals', { data: { text, source: 'paste' }, headers });
  expect(response.status()).toBe(201);
  return ((await response.json()) as { id: string }).id;
}

/** Taps Yes or No for one question. */
export async function tap(page: Page, question: string, answer: 'Yes' | 'No') {
  const button = page.getByRole('group', { name: question }).getByRole('button', { name: answer });
  // Waits for the save, so a test that leaves the page next cannot cut it off.
  await Promise.all([page.waitForResponse((r) => r.url().includes('/answers/')), button.click()]);
  await expect(button).toHaveAttribute('aria-pressed', 'true');
}
