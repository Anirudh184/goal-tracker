import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { at, connect, login, PASSWORD, signIn, START } from './support/app';
import { E2E_SESSION_SECRET } from './support/env';
import { addGoal, tap } from './support/goals';

// QLT-11: logs never hold the password, answers, notes, goal text, keys or notification addresses.
const address = '10.5.0.1';
const database = connect();
const WRONG = 'a wrong password nobody should log';
const TITLE = 'Quux secret goal title';
const QUESTIONS = ['Did you wibble the zorp today?', 'Did you frobnicate twenty times?'];
const ENDPOINT = 'https://push.example.test/very-private-endpoint-123';
const KEYS = { p256dh: 'BPrivateKeyMaterialExample', auth: 'privateAuthSecretExample' };
const ALLOWED = new Set(['event', 'route', 'status', 'durationMs', 'errorCode']);

test.beforeAll(() => database.setPassword(PASSWORD));
test.afterAll(() => database.close());

test('a full session leaves no secret in the logs (QLT-11)', async ({ page }) => {
  await database.clearGoals();
  await database.rows('DELETE FROM push_subscriptions');
  await page.setExtraHTTPHeaders(at(START, address));
  await login(page.request, WRONG, at(START, address)); // a wrong password
  await signIn(page);
  await addGoal(page, at(START, address), TITLE, QUESTIONS);
  await page.goto('/check-in');
  await tap(page, QUESTIONS[0] as string, 'Yes');
  await tap(page, QUESTIONS[1] as string, 'No');
  await page.request.post('/api/push/subscriptions', { data: { endpoint: ENDPOINT, keys: KEYS } });
  await page.request.post('/api/push/test');
  await page.goto('/');
  await page.goto('/settings');

  await expect
    .poll(() => readFileSync('.test-logs/web.log', 'utf8').includes('/api/push/test'), { timeout: 10_000 })
    .toBe(true);
  const log = readFileSync('.test-logs/web.log', 'utf8');

  for (const secret of [PASSWORD, WRONG, TITLE, QUESTIONS[0], QUESTIONS[1], ENDPOINT, KEYS.p256dh, KEYS.auth, E2E_SESSION_SECRET]) {
    expect(log, `the log holds "${secret}"`).not.toContain(secret as string);
  }
  // Every line the app writes itself is JSON with only the allowed fields.
  const own = log.split('\n').filter((line) => line.startsWith('{'));
  expect(own.length).toBeGreaterThan(5);
  for (const line of own) {
    expect(Object.keys(JSON.parse(line) as object).filter((k) => !ALLOWED.has(k)), line).toEqual([]);
  }
});
