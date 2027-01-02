import { expect, test, type Page } from '@playwright/test';
import { at, connect, PASSWORD, signIn, START } from './support/app';
import { addGoal, minimumFirst, tap } from './support/goals';

// Times are Asia/Kolkata; the evening time is 11 PM. 20 December 2026 is a Sunday.
const ist = (day: number, time: string) => new Date(`2026-12-${day}T${time}:00+05:30`);
const address = '10.2.0.1';
const [minimum, pages] = minimumFirst as [string, string];

const database = connect();
test.beforeAll(() => database.setPassword(PASSWORD));
test.afterAll(() => database.close());
test.beforeEach(async ({ page }) => {
  await database.clearGoals();
  await page.setExtraHTTPHeaders(at(START, address));
  await signIn(page);
});

const setNow = (page: Page, moment: Date) => page.setExtraHTTPHeaders(at(moment, address));
const main = (page: Page) => page.locator('main');
const added = (page: Page, title: string, extra?: object) =>
  addGoal(page, at(START, address), title, minimumFirst, extra);
const answered = () =>
  database.rows<{ date: string; value: boolean }>(
    'SELECT c.date::text, a.value FROM answers a JOIN check_ins c ON c.id = a.check_in_id ORDER BY a.tapped_at',
  );

test('one goal per screen, a result card, then the next goal (CHK-01, 02, 09, FR-005..007)', async ({ page }) => {
  await added(page, 'Read six books');
  await added(page, 'Run');
  await page.goto('/check-in');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Read six books');
  await expect(main(page)).toContainText('Goal 1 of 2');
  await expect(main(page)).not.toContainText('Run');
  await expect(page.getByRole('link', { name: 'Close check-in' })).toHaveAttribute('href', '/');
  // Nothing is chosen at the start, and the main button waits for every answer.
  await expect(main(page).getByRole('button')).toHaveText(['Yes', 'No', 'Yes', 'No']);
  await expect(main(page).locator('button[aria-pressed="true"]')).toHaveCount(0);
  const wait = page.getByRole('link', { name: '2 left to answer' });
  await expect(wait).toHaveAttribute('aria-disabled', 'true');

  await tap(page, minimum, 'No');
  await expect(page.getByRole('link', { name: '1 left to answer' })).toBeVisible();
  await tap(page, pages, 'No');
  const card = main(page).getByRole('status');
  await expect(card).toContainText('0 of 2 today.');
  await expect(card).toContainText('Still on track: one day like this does not change it.');
  await expect(card).toContainText("Tomorrow's small step: read at least one page.");
  await expect(page.getByRole('link', { name: 'Next goal' })).not.toHaveAttribute('aria-disabled', 'true');
  await page.getByRole('link', { name: 'Next goal' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Run');
  await expect(main(page)).toContainText('Goal 2 of 2');
  await tap(page, minimum, 'Yes');
  await tap(page, pages, 'Yes');
  await expect(main(page)).toContainText('2 of 2 today. Still on track.');
  await page.getByRole('link', { name: 'Done' }).click();

  // The last screen: one card per goal, and the time the answers can be changed until.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Today is answered');
  await expect(main(page)).toContainText('You can change an answer until 11 PM tomorrow.');
  await expect(main(page)).toContainText('2 of 2 today. Still on track.');
  await expect(main(page).getByRole('heading', { level: 2 })).toHaveText(['Read six books', 'Run']);
  await expect(page.getByRole('link', { name: 'Change answers' })).toHaveCount(2);
  await expect(page.getByRole('link', { name: 'Done' })).toHaveAttribute('href', '/');
});

test('leaving halfway keeps the answers, and a change recalculates (CHK-03, 04)', async ({ page }) => {
  await added(page, 'Read six books');
  await page.goto('/check-in');
  await tap(page, minimum, 'Yes');
  await page.goto('/settings');
  await page.goto('/check-in');
  await expect(
    page.getByRole('group', { name: minimum }).getByRole('button', { name: 'Yes' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await tap(page, pages, 'Yes');
  await expect(main(page)).toContainText('2 of 2 today.');
  await tap(page, pages, 'No');
  await expect(main(page)).toContainText('1 of 2 today.');
  expect(await answered()).toHaveLength(2);
});

test('a reminder for the 20th opened at 12:20 AM saves to the 20th (CHK-06)', async ({ page }) => {
  // Added on the 20th, so no earlier day counts against it.
  await addGoal(page, at(ist(20, '20:00'), address), 'Read six books');
  await setNow(page, ist(21, '00:20'));
  await page.goto('/check-in?date=2026-12-20');
  await expect(main(page)).toContainText('Yesterday · 20 December');
  await tap(page, minimum, 'Yes');
  await tap(page, pages, 'No');
  await expect(main(page)).toContainText(
    "1 of 2 on 20 December. Still on track: one day like this does not change it. Today's small step: read at least one page.",
  );
  expect((await answered()).map((a) => a.date)).toEqual(['2026-12-20', '2026-12-20']);
});

test('today comes first, yesterday is a quiet link, older days are not offered (CHK-05)', async ({
  page,
}) => {
  await added(page, 'Read six books');
  await setNow(page, ist(21, '21:00'));
  await page.goto('/check-in');
  await expect(main(page)).toContainText('Today · Monday');
  const link = page.getByRole('link', { name: 'Answer yesterday instead' });
  await expect(link).toHaveAttribute('href', '/check-in?date=2026-12-20');
  // Only yesterday is offered, never an older day.
  await expect(main(page).getByRole('link', { name: /instead|yesterday/i })).toHaveCount(1);
  await link.click();
  await expect(main(page)).toContainText('Yesterday · 20 December');
  await expect(page.getByRole('link', { name: 'Back to today' })).toBeVisible();
});

test('a closed day says so, opens today and refuses answers (CHK-04, CHK-06)', async ({ page }) => {
  const id = await added(page, 'Read six books');
  await setNow(page, ist(20, '21:00'));
  await page.goto('/check-in');
  const [question] = await database.rows<{ id: string }>('SELECT id FROM questions ORDER BY position');

  await setNow(page, ist(21, '23:00'));
  // The screen was opened before the day closed, so the tap comes too late.
  await page.getByRole('group', { name: minimum }).getByRole('button', { name: 'Yes' }).click();
  await expect(main(page)).toContainText('That day has closed.');
  expect(await answered()).toEqual([]);

  await page.goto('/check-in?date=2026-12-20');
  await expect(main(page)).toContainText('That day has closed.');
  await expect(main(page)).toContainText('Today ·');
  await expect(page.getByRole('link', { name: 'Answer yesterday instead' })).toHaveCount(0);

  const late = await page.request.put(`/api/check-ins/${id}/2026-12-20/answers/${question?.id}`, {
    data: { value: true },
    headers: at(ist(21, '23:00'), address),
  });
  expect(late.status()).toBe(409);
  expect(await late.json()).toEqual({ closed: true });
  const days = await database.rows("SELECT outcome FROM goal_days WHERE date = '2026-12-20'");
  expect(days).toEqual([{ outcome: 'not_answered' }]);
});

test('nothing to answer on a day with no due goals (CHK-11)', async ({ page }) => {
  await added(page, 'Weekdays only', { active_days: ['mon', 'tue', 'wed', 'thu', 'fri'] });
  await setNow(page, ist(20, '21:00'));
  await page.goto('/check-in');
  await expect(main(page)).toContainText('Nothing to answer today');
  await expect(main(page).getByRole('button')).toHaveCount(0);
});

test('the requests give the due goals and the result of a tap', async ({ page }) => {
  const id = await added(page, 'Read six books');
  const headers = at(ist(20, '21:00'), address);
  const state = await (await page.request.get('/api/check-in?date=2026-12-20', { headers })).json();
  expect(state).toMatchObject({ date: '2026-12-20', open: true, goals: [{ id, answers: {} }] });
  const [first] = state.goals[0].questions as { id: string }[];
  const url = `/api/check-ins/${id}/2026-12-20/answers/${first?.id}`;
  const saved = await page.request.put(url, { data: { value: true }, headers });
  expect(await saved.json()).toEqual({
    score: { good: 1, due: 2 },
    status: 'on_track',
    previousStatus: 'on_track',
    statusChanged: false,
    dayIsAnswered: false,
    nextStep: null,
  });
  expect((await page.request.put(url, { data: { value: 'yes' }, headers })).status()).toBe(400);
  expect((await page.request.get('/api/check-in?date=soon', { headers })).status()).toBe(400);
});
