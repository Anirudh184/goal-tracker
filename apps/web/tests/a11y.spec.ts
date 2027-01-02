import { expect, test, type Page } from '@playwright/test';
import { at, connect, PASSWORD, signIn, START } from './support/app';
import { addGoal, minimumFirst, tap } from './support/goals';

// QLT-05: buttons at least 44 by 44 pixels, and names for screen readers.
// Constitution VII: the words streak, broken, failed, lost and missed are never shown.
const address = '10.6.0.1';
const FORBIDDEN = /\b(streak|broken|failed|lost|missed)\b/i;
const ist = (date: string, time: string) => new Date(`${date}T${time}:00+05:30`);

const database = connect();
test.beforeAll(() => database.setPassword(PASSWORD));
test.afterAll(() => database.close());
test.beforeEach(async ({ page }) => {
  await database.clearGoals();
  await database.rows('DELETE FROM push_subscriptions');
  await page.setExtraHTTPHeaders(at(START, address));
  await signIn(page);
});

const setNow = (page: Page, moment: Date) => page.setExtraHTTPHeaders(at(moment, address));

async function answerAll(page: Page, date: string, time: string, value: boolean) {
  const questions = await database.rows<{ goal_id: string; id: string }>('SELECT goal_id, id FROM questions');
  for (const q of questions) {
    await page.request.put(`/api/check-ins/${q.goal_id}/${date}/answers/${q.id}`, {
      data: { value },
      headers: at(ist(date, time), address),
    });
  }
}

async function expectUsable(page: Page, where: string) {
  const targets = page.locator('main').locator('button, a[href], input, textarea');
  const count = await targets.count();
  for (let i = 0; i < count; i++) {
    const target = targets.nth(i);
    if (!(await target.isVisible())) continue;
    const box = await target.boundingBox();
    const label = `${where}: ${(await target.textContent())?.trim() || (await target.getAttribute('aria-label')) || 'unnamed'}`;
    expect(box?.height ?? 0, `${label} is at least 44 pixels high`).toBeGreaterThanOrEqual(43.5);
    if ((await target.evaluate((el) => el.tagName)) !== 'INPUT') {
      expect(box?.width ?? 0, `${label} is at least 44 pixels wide`).toBeGreaterThanOrEqual(43.5);
    }
    await expect(target, `${label} has a name`).toHaveAccessibleName(/\S/);
  }
}

async function expectKind(page: Page, where: string) {
  const text = await page.locator('body').innerText();
  expect(text, `${where} uses a forbidden word`).not.toMatch(FORBIDDEN);
}

test('buttons are big enough and named on every page, and no page uses a forbidden word', async ({ page }) => {
  // No goals.
  for (const path of ['/', '/check-in', '/goals/new', '/settings', '/setup']) {
    await page.goto(path);
    await expectUsable(page, path);
    await expectKind(page, path);
  }

  // A goal with a bad day, then slipping, then an unanswered day.
  const id = await addGoal(page, at(START, address), 'Read six books');
  await answerAll(page, '2026-12-18', '20:00', false);
  await answerAll(page, '2026-12-19', '20:00', false);
  await setNow(page, ist('2026-12-22', '10:00')); // 20th, 21st unanswered
  for (const path of ['/', '/check-in', '/check-in?date=2026-12-21', `/goals/${id}`, '/settings']) {
    await page.goto(path);
    await expectUsable(page, path);
    await expectKind(page, path);
  }
  await page.goto('/check-in');
  await tap(page, minimumFirst[0] as string, 'No');
  await tap(page, minimumFirst[1] as string, 'No');
  await expectUsable(page, 'result line');
  await expectKind(page, 'result line');

  // An invalid paste and a paste with an unknown field.
  await page.goto('/goals/new');
  await page.getByLabel('Goal from Claude').fill('{"version":1,"title":"","start_date":"nope","mystery":1}');
  await page.getByRole('button', { name: 'Preview' }).click();
  await expect(page.locator('main')).toContainText('Fix these');
  await expectUsable(page, 'invalid paste');
  await expectKind(page, 'invalid paste');
  await page
    .getByLabel('Goal from Claude')
    .fill(JSON.stringify({ version: 1, title: 'Walk', mystery: 1, questions: [{ text: 'Did you walk?' }] }));
  await page.getByRole('button', { name: 'Preview' }).click();
  await expect(page.locator('main')).toContainText('mystery is not a field');
  await expectUsable(page, 'unknown field');
  await expectKind(page, 'unknown field');
});

test('status, dots and badges have text for screen readers (QLT-05)', async ({ page }) => {
  await addGoal(page, at(START, address), 'Read six books');
  await answerAll(page, '2026-12-18', '20:00', false);
  await page.goto('/');
  const row = page.getByRole('article').first();
  await expect(row).toContainText(/On track|Slipping|Off track/);
  const dots = row.getByRole('list', { name: 'Last 14 days' }).getByRole('listitem');
  await expect(dots).toHaveCount(14);
  for (let i = 0; i < 14; i++) await expect(dots.nth(i)).toHaveText(/\d+ \w+: \w+/);
});

test('every screen in its main states is usable and kind, and asks nothing of another address (FR-003, FR-009, SC-003)', async ({
  page,
}) => {
  const requested: string[] = [];
  page.on('request', (request) => requested.push(request.url()));

  const id = await addGoal(page, at(START, address), 'Read six books');
  await page.goto('/');
  await expectUsable(page, 'dashboard');
  await expectKind(page, 'dashboard');
  const origin = new URL(page.url()).origin;

  await page.goto('/check-in');
  await expectUsable(page, 'check-in');
  await expectKind(page, 'check-in');

  await answerAll(page, '2026-12-18', '20:00', true);
  await page.goto('/check-in');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Today is answered');
  await expectUsable(page, 'check-in result');
  await expectKind(page, 'check-in result');

  await page.goto('/goals/new');
  await page
    .getByLabel('Goal from Claude')
    .fill(JSON.stringify({ version: 1, title: 'Walk', questions: [{ text: 'Did you walk?' }] }));
  await page.getByRole('button', { name: 'Preview' }).click();
  await expect(page.getByRole('button', { name: 'Add goal' })).toBeVisible();
  await expectUsable(page, 'preview');
  await expectKind(page, 'preview');

  for (const path of [`/goals/${id}`, '/settings', '/setup']) {
    await page.goto(path);
    await expectUsable(page, path);
    await expectKind(page, path);
  }

  await page.context().clearCookies();
  await page.goto('/login');
  await expect(page.getByLabel('Password')).toBeVisible();
  await expectUsable(page, 'sign in');
  await expectKind(page, 'sign in');

  // Fonts and everything else come from the app itself (FR-009, Constitution VII).
  const outside = requested.filter((url) => /^https?:/.test(url) && !url.startsWith(origin));
  expect(outside).toEqual([]);
});
