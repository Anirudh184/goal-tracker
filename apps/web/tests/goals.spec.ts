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
  await page.getByLabel('Goal from Claude').fill(text);
  await page.getByRole('button', { name: 'Preview' }).click();
}
const save = (page: Page) => page.getByRole('button', { name: 'Add goal' });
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

test('the add page starts empty and offers the planner, the note and a file button (FR-010)', async ({ page }) => {
  await page.goto('/goals/new');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Add a goal');
  await expect(shown(page)).toContainText('Plan it in a Claude chat with the goal planner');
  await expect(shown(page)).toContainText('Chat text around it is fine. Only the goal is read.');
  await expect(page.getByLabel('Goal from Claude')).toHaveValue('');
  await expect(page.getByRole('button', { name: 'Choose a .json file' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Your goals' })).toHaveAttribute('href', '/');
});

test('a preview shows every default, marked, and the minimum question, then saves (GOAL-05, FR-011)', async ({
  page,
}) => {
  await preview(page, goalJson());
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Read six books');
  await expect(page.getByRole('link', { name: 'Edit the JSON' })).toBeVisible();
  const starts = shown(page).locator('div', { has: page.getByText('Starts', { exact: true }) }).last();
  await expect(starts).toContainText('Today, 18 December');
  await expect(starts).not.toContainText('default');
  const ends = shown(page).locator('div', { has: page.getByText('Ends', { exact: true }) }).last();
  await expect(ends).toContainText('18 March');
  await expect(ends).toContainText('default');
  const days = shown(page).locator('div', { has: page.getByText('Asked on', { exact: true }) }).last();
  await expect(days).toContainText('Every day');
  await expect(days).toContainText('default');
  await expect(shown(page)).toContainText('Did you read?');
  await expect(shown(page)).toContainText('Minimum');
  await expect(shown(page)).toContainText('Scoring starts tonight.');
  expect(await goalRows()).toEqual([]);
  await save(page).click();
  await expect(page).toHaveURL(SAVED);
  expect(await goalRows()).toEqual([
    { title: 'Read six books', state: 'active', end_date: '2027-03-18', tracking_start: '2026-12-18' },
  ]);
});

test('the preview shows what was given without the default mark, and each value of the goal (GOAL-05)', async ({
  page,
}) => {
  await preview(
    page,
    goalJson({
      why: 'Sharper evenings',
      identity: 'I am a reader',
      obstacle_plan: 'Read one page',
      start_date: '2026-12-18',
      end_date: '2027-02-01',
      active_days: ['mon', 'wed'],
      target: { unit: 'books', start: 0, goal: 6 },
      questions: [{ text: 'Did you read?' }, { text: 'Scrolled in bed?', good_answer: 'no', weekdays: ['mon'] }],
      actions: [{ text: 'One page', minutes: 10 }],
    }),
  );
  const text = shown(page);
  await expect(text).toContainText('Sharper evenings');
  await expect(text).toContainText('I am a reader');
  await expect(text).toContainText('Read one page');
  await expect(text).toContainText('1 February');
  await expect(text).toContainText('Mon, Wed');
  await expect(text).toContainText('0 to 6 books');
  await expect(text).toContainText('Good answer: No');
  await expect(text).toContainText('One page');
  await expect(text).not.toContainText('default');
});

test('the preview says when scoring starts: tonight, the next day, or the start date (research.md B)', async ({
  page,
}) => {
  await preview(page, goalJson({ start_date: '2027-01-04' }));
  await expect(shown(page)).toContainText('Scoring starts on 4 January.');
  await expect(shown(page)).toContainText('4 January');

  await page.setExtraHTTPHeaders(at(NIGHT, address));
  await preview(page, goalJson());
  await expect(shown(page)).toContainText('Scoring starts on 19 December.');
});

test('a warning box lists unknown fields (GOAL-04)', async ({ page }) => {
  await preview(page, goalJson({ mood: 'happy' }));
  await expect(page.getByRole('status').filter({ hasText: 'mood' })).toContainText(
    'mood is not a field, so it is ignored.',
  );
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
  // The file button enables once the page's script has loaded.
  await expect(page.getByRole('button', { name: 'Choose a .json file' })).toBeEnabled();
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'goal.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  await expect(page.getByLabel('Goal from Claude')).toHaveValue(text);
  await page.getByRole('button', { name: 'Preview' }).click();
  await expect(shown(page)).toContainText('colour is not a field, so it is ignored.');
  await expect(shown(page)).toContainText('18 March');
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

test('the goal page shows name, status, progress and the text the goal was written with (FR-013)', async ({
  page,
}) => {
  await add(
    page,
    goalJson({
      why: 'Sharper evenings',
      identity: 'I am a reader',
      obstacle_plan: 'Read one page in bed',
      questions: [
        { text: 'Did you read at least one page?', minimum: true },
        { text: 'Scrolled in bed?', good_answer: 'no' },
        { text: 'Picked tomorrow\'s time?', weekdays: ['mon', 'wed'] },
      ],
      active_days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
    }),
  );
  await openGoal(page, 'Read six books');
  const main = shown(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Read six books');
  await expect(page.getByRole('link', { name: 'Your goals' })).toHaveAttribute('href', '/');
  await expect(main).toContainText('On track');
  await expect(main).toContainText('Day 1 of 91');
  await expect(main).toContainText('Ends 18 March');
  await expect(main.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
  await expect(main.getByRole('heading', { level: 2, name: 'Why' })).toBeVisible();
  await expect(main).toContainText('Sharper evenings');
  await expect(main.getByRole('heading', { level: 2, name: 'Who I am' })).toBeVisible();
  await expect(main).toContainText('I am a reader');
  await expect(main.getByRole('heading', { level: 2, name: 'If things get in the way' })).toBeVisible();
  await expect(main).toContainText('Read one page in bed');

  const list = main.getByRole('list', { name: 'Nightly questions' }).getByRole('listitem');
  await expect(list).toHaveCount(3);
  await expect(list.nth(0)).toContainText('Did you read at least one page?');
  await expect(list.nth(0)).toContainText('Minimum');
  await expect(list.nth(1)).toContainText('Good answer: No');
  await expect(list.nth(2)).toContainText('Mon, Wed');
  await expect(list.nth(2)).not.toContainText('Minimum');
});

test('a goal without a reason, identity or plan leaves those parts out (FR-013)', async ({ page }) => {
  await add(page, goalJson());
  await openGoal(page, 'Read six books');
  const main = shown(page);
  for (const name of ['Why', 'Who I am', 'If things get in the way']) {
    await expect(main.getByRole('heading', { level: 2, name })).toHaveCount(0);
  }
});

test('the goal page is read-only and has no calendar (FR-013, DSH-10, DSH-11)', async ({ page }) => {
  await add(page, goalJson());
  await openGoal(page, 'Read six books');
  const main = shown(page);
  await expect(main.locator('input, textarea, select, [contenteditable]')).toHaveCount(0);
  await expect(main.getByRole('button')).toHaveText(['Archive goal']);
  await expect(main).not.toContainText(/Last 4 weeks|Edit|Calendar/);
});

test('archive asks first, keeps history and offers no way back (GOAL-08)', async ({ page }) => {
  await add(page, goalJson());
  await openGoal(page, 'Read six books');
  await page.getByRole('button', { name: 'Archive goal' }).click();
  await expect(shown(page)).toContainText('Archive "Read six books"?');
  await page.getByRole('button', { name: 'Keep it' }).click();
  expect((await goalRows())[0]?.state).toBe('active');

  const url = page.url();
  await page.getByRole('button', { name: 'Archive goal' }).click();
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
