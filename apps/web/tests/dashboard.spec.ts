import { expect, test, type Page } from '@playwright/test';
import { at, connect, PASSWORD, signIn, START } from './support/app';
import { addGoal, minimumFirst, tap } from './support/goals';

// Times are Asia/Kolkata; the evening time is 11 PM. 18 December 2026 is a Friday.
const ist = (date: string, time: string) => new Date(`${date}T${time}:00+05:30`);
const address = '10.3.0.1';

const database = connect();
test.beforeAll(() => database.setPassword(PASSWORD));
test.afterAll(() => database.close());
test.beforeEach(async ({ page }) => {
  await database.clearGoals();
  await page.setExtraHTTPHeaders(at(START, address));
  await signIn(page);
});

const setNow = (page: Page, moment: Date) => page.setExtraHTTPHeaders(at(moment, address));
const rows = (page: Page) => page.getByRole('article');
const added = (page: Page, moment: Date, title: string, extra?: object) =>
  addGoal(page, at(moment, address), title, minimumFirst, extra);

/** Answers both questions of every goal due on a date, all with one answer, as the owner would. */
async function answerAll(page: Page, date: string, time: string, answer: boolean) {
  await setNow(page, ist(date, time));
  const ids = await database.rows<{ goal_id: string; id: string }>(
    'SELECT goal_id, id FROM questions ORDER BY position',
  );
  for (const q of ids) {
    const response = await page.request.put(`/api/check-ins/${q.goal_id}/${date}/answers/${q.id}`, {
      data: { value: answer },
      headers: at(ist(date, time), address),
    });
    expect(response.status()).toBe(200);
  }
}

test('no goals shows how to add the first one (DSH-07)', async ({ page }) => {
  await page.goto('/');
  await expect(rows(page)).toHaveCount(0);
  await expect(page.locator('main')).toContainText('No goals yet');
  await expect(page.getByRole('link', { name: 'Add your first goal' })).toHaveAttribute('href', '/goals/new');
  await expect(page.getByRole('link', { name: /Answer today/ })).toHaveCount(0);
});

test('JSON without dates added on 18 December shows "Day 1 of 91" (DSH-04)', async ({ page }) => {
  await added(page, START, 'Read six books');
  await page.goto('/');
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toContainText('Day 1 of 91');
  await expect(rows(page).first()).toContainText('On track');
  await expect(rows(page).first()).toContainText('New');
});

test('a goal started 1 December and added at 3 PM on the 18th is on day 18 and scored from the 18th (GOAL-05)', async ({
  page,
}) => {
  const moment = ist('2026-12-18', '15:00');
  await added(page, moment, 'Read six books', { start_date: '2026-12-01' });
  await setNow(page, moment);
  await page.goto('/');
  await expect(rows(page).first()).toContainText(/Day 18 of \d+/);
  const [goal] = await database.rows<{ tracking_start: string }>('SELECT tracking_start::text FROM goals');
  expect(goal?.tracking_start).toBe('2026-12-18');
});

test('a goal added at 11:30 PM starts the next day: Day 1, New, nothing scheduled yet (GOAL-05)', async ({ page }) => {
  const moment = ist('2026-12-18', '23:30');
  await added(page, moment, 'Read six books');
  const [goal] = await database.rows<{ tracking_start: string }>('SELECT tracking_start::text FROM goals');
  expect(goal?.tracking_start).toBe('2026-12-19');
  await setNow(page, moment);
  await page.goto('/');
  const row = rows(page).first();
  await expect(row).toContainText('Day 1 of 91');
  await expect(row).toContainText('New');
  const dots = row.getByRole('list', { name: 'Last 14 days' }).getByRole('listitem');
  await expect(dots).toHaveCount(14);
  await expect(dots.last()).toHaveText('18 December: Not scheduled');
  await expect(page.getByRole('link', { name: /Answer today/ })).toHaveCount(0);
});

test('a goal that starts on 4 January says so, and a finished one says when (DSH-08)', async ({ page }) => {
  await added(page, START, 'Read six books', { start_date: '2027-01-04' });
  await added(page, START, 'Run');
  await page.goto('/');
  const [future, running] = [rows(page).nth(0), rows(page).nth(1)];
  await expect(future).toContainText('Starts on 4 January');
  await expect(future).not.toContainText('Day ');
  await expect(running).toContainText('Day 1 of 91');

  await setNow(page, ist('2027-03-19', '10:00'));
  await signIn(page); // the first sign-in is more than 90 days old by now (QLT-02)
  await page.goto('/');
  await expect(rows(page).nth(1)).toContainText('Finished on 18 March');
  await expect(rows(page).nth(1)).not.toContainText('Day ');
  await expect(rows(page).nth(1)).not.toContainText('Two good days');
});

test('a slipping row says the way back, and an on-track row does not (DSH-06, DSH-02)', async ({ page }) => {
  await added(page, START, 'Read six books');
  await answerAll(page, '2026-12-18', '20:00', false);
  await answerAll(page, '2026-12-19', '20:00', false);
  await setNow(page, ist('2026-12-20', '10:00'));
  await page.goto('/');
  const row = rows(page).first();
  await expect(row).toContainText('Slipping for 1 day');
  await expect(row).toContainText('Two good days in a row move this up.');
  const dots = row.getByRole('list', { name: 'Last 14 days' }).getByRole('listitem');
  await expect(dots.nth(11)).toHaveText('18 December: Not a good day');
  await expect(dots.nth(12)).toHaveText('19 December: Not a good day');
  await expect(dots.nth(13)).toHaveText('20 December: Still open');

  await answerAll(page, '2026-12-20', '20:00', true);
  await answerAll(page, '2026-12-21', '20:00', true);
  await setNow(page, ist('2026-12-22', '10:00'));
  await page.goto('/');
  await expect(rows(page).first()).toContainText('On track');
  await expect(rows(page).first()).not.toContainText('Two good days');
});

test('the banner shows only while today is open and not fully answered (DSH-05)', async ({ page }) => {
  await added(page, START, 'Read six books');
  await page.goto('/');
  const banner = page.getByRole('link', { name: /Answer today/ });
  await expect(banner).toHaveAttribute('href', '/check-in');
  await expect(banner).toContainText('1 goal · about a minute');

  await page.goto('/check-in');
  await tap(page, minimumFirst[0] as string, 'Yes');
  await page.goto('/');
  await expect(banner).toBeVisible(); // one question is still open

  await page.goto('/check-in');
  await tap(page, minimumFirst[1] as string, 'Yes');
  await page.goto('/');
  await expect(banner).toHaveCount(0);
});

test('rows are in the order added and link to their goal page; Add a goal and Settings are quiet links (DSH-01)', async ({
  page,
}) => {
  const first = await added(page, START, 'Zebra goal');
  await added(page, START, 'Apple goal');
  await page.goto('/');
  await expect(rows(page).getByRole('heading')).toHaveText(['Zebra goal', 'Apple goal']);
  await expect(rows(page).first().getByRole('link', { name: 'Zebra goal' })).toHaveAttribute('href', `/goals/${first}`);
  await expect(page.getByRole('link', { name: 'Add a goal' })).toHaveAttribute('href', '/goals/new');
  await expect(page.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings');
});

test('the header and heading: mark and name, Settings button, date and "Your goals" (FR-008, FR-017)', async ({
  page,
}) => {
  await added(page, START, 'Read six books');
  await page.goto('/');
  const main = page.locator('main');
  await expect(main).toContainText('Goal Tracker');
  await expect(main.getByRole('link', { name: 'Settings' })).toBeVisible();
  await expect(main).toContainText('Friday, 18 December');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your goals');
});

test('the banner counts goals still to answer and changes as they are answered (DSH-05, FR-008)', async ({
  page,
}) => {
  const ids = [
    await added(page, START, 'First'),
    await added(page, START, 'Second'),
    await added(page, START, 'Third'),
  ];
  const banner = page.getByRole('link', { name: /Answer today/ });
  await page.goto('/');
  await expect(banner).toContainText('3 goals · about a minute');

  const questions = await database.rows<{ goal_id: string; id: string }>(
    'SELECT goal_id, id FROM questions ORDER BY position',
  );
  for (const q of questions.filter((q) => q.goal_id === ids[0])) {
    const response = await page.request.put(`/api/check-ins/${q.goal_id}/2026-12-18/answers/${q.id}`, {
      data: { value: true },
      headers: at(START, address),
    });
    expect(response.status()).toBe(200);
  }
  await page.goto('/');
  await expect(banner).toContainText('2 goals · about a minute');
});

test('the cards are articles whose whole face opens the goal, with the way back for slipping ones (DSH-02, DSH-03)', async ({
  page,
}) => {
  const id = await added(page, START, 'Read six books');
  await page.goto('/');
  const card = rows(page).first();
  await expect(card.getByRole('heading', { level: 2 })).toHaveText('Read six books');
  await expect(card).toContainText('Day 1 of 91');
  await expect(card.getByRole('list', { name: 'Last 14 days' }).getByRole('listitem')).toHaveCount(14);
  // The title link covers the card, so a tap anywhere on it opens the goal.
  const cardBox = await card.boundingBox();
  await card.click({ position: { x: 20, y: cardBox!.height - 10 } });
  await expect(page).toHaveURL(new RegExp(`/goals/${id}$`));
});

test('an archived goal leaves the dashboard (GOAL-08)', async ({ page }) => {
  const id = await added(page, START, 'Read six books');
  await page.request.post(`/api/goals/${id}/archive`, { data: { confirm: true } });
  await page.goto('/');
  await expect(rows(page)).toHaveCount(0);
  await expect(page.locator('main')).toContainText('No goals yet');
});
