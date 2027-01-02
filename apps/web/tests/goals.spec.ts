import { expect, test, type Page } from '@playwright/test';
import { at, connect, PASSWORD, signIn, START } from './support/app';

// START is 18 December 2026, 5:30 PM in Asia/Kolkata. NIGHT is 11:30 PM the same day.
const NIGHT = new Date('2026-12-18T18:00:00Z');
const address = '10.1.0.1';

const SAVED = '/';
const GOAL_PAGE = /\/goals\/[0-9a-f-]{36}$/;

const database = connect();
test.beforeAll(() => database.setPassword(PASSWORD));
test.afterAll(() => database.close());
test.beforeEach(async ({ page }) => {
  await database.clearGoals();
  await page.setExtraHTTPHeaders(at(START, address));
  await signIn(page);
});

const goalJson = (extra: object = {}) =>
  JSON.stringify({ version: 1, title: 'Read six books', questions: [{ text: 'Did you read?' }], ...extra });

async function preview(page: Page, text: string) {
  await page.goto('/goals/new');
  await page.getByLabel('Goal JSON').fill(text);
  await page.getByRole('button', { name: 'Preview' }).click();
}
const save = (page: Page) => page.getByRole('button', { name: 'Save goal' });
const shown = (page: Page) => page.locator('main');
const goalRows = () =>
  database.rows<{ title: string; state: string; end_date: string; tracking_start: string }>(
    'SELECT title, state, end_date::text, tracking_start::text FROM goals ORDER BY sort_order',
  );

async function add(page: Page, text: string) {
  await preview(page, text);
  await save(page).click();
  await expect(page).toHaveURL(SAVED);
}

async function openGoal(page: Page, title: string) {
  await page.getByRole('link', { name: title, exact: true }).click();
  await expect(page).toHaveURL(GOAL_PAGE);
}

test('a preview shows every default and the minimum question, then saves', async ({ page }) => {
  await preview(page, goalJson());
  await expect(shown(page)).toContainText('2026-12-18');
  await expect(shown(page)).toContainText('2027-03-18');
  await expect(shown(page)).toContainText('mon, tue, wed, thu, fri, sat, sun');
  await expect(shown(page)).toContainText('Did you read?');
  await expect(shown(page)).toContainText('Minimum');
  expect(await goalRows()).toEqual([]);
  await save(page).click();
  await expect(page.getByRole('heading', { name: 'Read six books' })).toBeVisible();
  expect(await goalRows()).toEqual([
    { title: 'Read six books', state: 'active', end_date: '2027-03-18', tracking_start: '2026-12-18' },
  ]);
});

test('errors are listed together and nothing is saved (GOAL-03)', async ({ page }) => {
  await preview(page, '{"version": 1, "start_date": "18-12-2026", "questions": [{"text": "a"}]}');
  await expect(shown(page)).toContainText('title is missing.');
  await expect(shown(page)).toContainText('start_date must be a real date written as YYYY-MM-DD.');
  await expect(save(page)).toHaveCount(0);
  expect(await goalRows()).toEqual([]);
});

test('a .json file in a code block with chat text and an unknown field (GOAL-01, 02, 04)', async ({
  page,
}) => {
  await page.goto('/goals/new');
  const text = `Here you go:\n\`\`\`json\n${goalJson({ colour: 'red', start_date: '2026-09-01' })}\n\`\`\`\nEnjoy`;
  await page
    .getByLabel('Or choose a .json file')
    .setInputFiles({ name: 'goal.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  await expect(page.getByLabel('Goal JSON')).toHaveValue(text);
  await page.getByRole('button', { name: 'Preview' }).click();
  await expect(shown(page)).toContainText('colour is not a field, so it is ignored.');
  await expect(shown(page)).toContainText('2027-03-18');
  await save(page).click();
  await expect(page).toHaveURL(SAVED);
  expect(await database.rows('SELECT source, raw_json FROM goal_imports')).toEqual([
    { source: 'file', raw_json: text },
  ]);
});

test('markup is shown as text, and over 100 KB is refused (QLT-07)', async ({ page }) => {
  const markup = '<img src=x onerror=alert(1)>';
  await preview(page, goalJson({ title: markup }));
  await expect(shown(page)).toContainText(markup);
  await expect(page.locator('main img')).toHaveCount(0);

  await preview(page, goalJson({ why: 'x'.repeat(101 * 1024) }));
  await expect(shown(page)).toContainText('This is over 100 KB, which is too big for a goal.');
});

test('after the evening time the first day is the next day', async ({ page }) => {
  await page.setExtraHTTPHeaders(at(NIGHT, address));
  await add(page, goalJson());
  expect((await goalRows())[0]?.tracking_start).toBe('2026-12-19');
});

test('the same title asks before adding (GOAL-06)', async ({ page }) => {
  await add(page, goalJson());
  await preview(page, goalJson({ title: ' read SIX books ' }));
  await expect(shown(page)).toContainText('You already have an active goal called "read SIX books".');
  await expect(save(page)).toBeDisabled();
  await page.getByLabel('Add it anyway').check();
  await save(page).click();
  await expect(page).toHaveURL(SAVED);
  expect(await goalRows()).toHaveLength(2);
});

test('the fifth and sixth goals warn about focus and are still added (GOAL-07)', async ({ page }) => {
  for (const title of ['a', 'b', 'c', 'd']) await add(page, goalJson({ title }));
  for (const [title, total] of [['e', 5], ['f', 6]] as const) {
    await preview(page, goalJson({ title }));
    await expect(shown(page)).toContainText(`This will be ${total} active goals.`);
    await save(page).click();
    await expect(page).toHaveURL(SAVED);
  }
  expect(await goalRows()).toHaveLength(6);
});

test('archive asks first, keeps history and offers no way back (GOAL-08)', async ({ page }) => {
  await add(page, goalJson());
  await openGoal(page, 'Read six books');
  await page.getByRole('button', { name: 'Archive' }).click();
  await expect(shown(page)).toContainText('Archive "Read six books"?');
  await page.getByRole('button', { name: 'Keep it' }).click();
  expect((await goalRows())[0]?.state).toBe('active');

  const url = page.url();
  await page.getByRole('button', { name: 'Archive' }).click();
  await page.getByRole('button', { name: 'Archive goal' }).click();
  await expect(page).toHaveURL('/');
  expect((await goalRows())[0]?.state).toBe('archived');
  expect(await database.rows('SELECT 1 FROM questions')).toHaveLength(1);

  await page.goto(url);
  await expect(shown(page)).toContainText('Archived');
  await expect(page.locator('main button')).toHaveCount(0);

  const again = await page.request.post(`/api${new URL(url).pathname}/archive`, {
    data: { confirm: true },
    headers: at(START, address),
  });
  expect(again.status()).toBe(409);
});

test('the requests refuse bad input and save nothing', async ({ page }) => {
  const headers = at(START, address);
  const post = (url: string, data: object) => page.request.post(url, { data, headers });
  const invalid = await post('/api/goals', { text: '{}', source: 'paste', confirmDuplicate: false });
  expect(invalid.status()).toBe(422);
  expect((await invalid.json()).errors.length).toBeGreaterThan(1);
  expect((await post('/api/goals', { text: goalJson(), source: 'claude' })).status()).toBe(400);
  expect((await post('/api/goals/preview', {})).status()).toBe(400);
  expect((await post('/api/goals/not-an-id/archive', { confirm: true })).status()).toBe(404);
  expect(await goalRows()).toEqual([]);

  await post('/api/goals', { text: goalJson(), source: 'paste' });
  const duplicate = await post('/api/goals', { text: goalJson(), source: 'paste' });
  expect(duplicate.status()).toBe(409);
  expect((await duplicate.json()).duplicateOf).toMatch(/^[0-9a-f-]{36}$/);
  const [row] = await database.rows<{ id: string }>('SELECT id FROM goals');
  expect((await post(`/api/goals/${row?.id}/archive`, {})).status()).toBe(400);
  expect(await goalRows()).toHaveLength(1);
});
