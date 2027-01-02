import { test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { at, connect, PASSWORD, signIn, START } from './support/app';

// Saves one phone-size picture of each screen, for the owner's side-by-side check with the designs
// (SC-006). Not part of the normal run: SCREENS=1 pnpm --filter @goal-tracker/web exec playwright test tests/screens.spec.ts
test.skip(process.env.SCREENS !== '1', 'pictures are taken only when asked for');
test.use({ viewport: { width: 390, height: 844 } });

const address = '10.7.0.1';
const OUT = resolve(process.cwd(), '../../specs/002-screen-designs/screens');
const ist = (date: string, time: string) => new Date(`${date}T${time}:00+05:30`);

const database = connect();
test.beforeAll(() => database.setPassword(PASSWORD));
test.afterAll(() => database.close());

/** Waits for the screen's heading, hides the development badge, and saves the picture. */
async function shot(page: Page, name: string, heading: string | RegExp) {
  await page.getByRole('heading', { level: 1, name: heading }).waitFor();
  await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
}

test('one picture of each of the eight screens', async ({ page }) => {
  mkdirSync(OUT, { recursive: true });
  await database.clearGoals();
  await database.rows('DELETE FROM push_subscriptions');

  // The sign-in page, before anyone is signed in.
  await page.setExtraHTTPHeaders(at(START, address));
  await page.goto('/login');
  await shot(page, 'SignIn', 'Goal Tracker');
  await signIn(page);

  const lines = [{ text: 'Did you read at least one page?' }, { text: 'Did you read 20 pages?' }, { text: 'Did you scroll your phone in bed?', good_answer: 'no' }];
  const add = (title: string, extra: object = {}) =>
    page.request
      .post('/api/goals', {
        data: {
          text: JSON.stringify({ version: 1, title, questions: lines, why: 'Evenings that leave me sharper', identity: 'I am someone who reads every day', obstacle_plan: 'If I get home late, I read one page in bed', ...extra }),
          source: 'paste',
        },
        headers: at(ist('2026-12-15', '12:00'), address),
      })
      .then(async (r) => ((await r.json()) as { id: string }).id);
  const first = await add('Read six books');
  await add('Train 4 days a week');
  await add('Sleep before midnight');

  // Two bad days on the first goal, so the dashboard shows more than green.
  const questions = await database.rows<{ goal_id: string; id: string }>('SELECT goal_id, id FROM questions');
  for (const date of ['2026-12-16', '2026-12-17']) {
    for (const q of questions.filter((q) => q.goal_id === first)) {
      await page.request.put(`/api/check-ins/${q.goal_id}/${date}/answers/${q.id}`, {
        data: { value: false },
        headers: at(ist(date, '20:00'), address),
      });
    }
  }

  await page.setExtraHTTPHeaders(at(ist('2026-12-18', '20:00'), address));
  await page.goto('/');
  await shot(page, 'Main', 'Your goals');

  await page.goto('/check-in');
  await page.getByRole('button', { name: 'Yes' }).first().click();
  await page.getByRole('button', { name: 'No' }).nth(1).click();
  await shot(page, 'CheckIn', 'Read six books');

  // Answer everything through the requests, then the summary.
  for (const q of questions) {
    await page.request.put(`/api/check-ins/${q.goal_id}/2026-12-18/answers/${q.id}`, {
      data: { value: true },
      headers: at(ist('2026-12-18', '20:00'), address),
    });
  }
  await page.goto('/check-in');
  await shot(page, 'CheckInDone', 'Today is answered');

  await page.goto('/goals/new');
  await page.getByLabel('Goal from Claude').fill(
    JSON.stringify({ version: 1, title: 'Read six books', why: 'I want evenings that leave me sharper.', mood: 'happy', questions: [{ text: 'Did you read at least one page?', minimum: true }, { text: 'Did you read 20 pages?' }, { text: 'Did you scroll your phone in bed?', good_answer: 'no' }] }, null, 2),
  );
  await shot(page, 'AddGoal', 'Add a goal');
  await page.getByRole('button', { name: 'Preview' }).click();
  await page.getByRole('button', { name: 'Add goal' }).waitFor();
  await shot(page, 'Preview', 'Read six books');

  await database.rows("INSERT INTO push_subscriptions (user_id, endpoint, keys, last_success_at) SELECT id, 'https://push.example.test/screens', '{\"p256dh\":\"p\",\"auth\":\"a\"}', '2026-12-17T17:30:00Z' FROM users");
  await page.goto('/settings');
  await shot(page, 'Settings', 'Settings');

  await page.goto(`/goals/${first}`);
  await shot(page, 'Goal', 'Read six books');
});
