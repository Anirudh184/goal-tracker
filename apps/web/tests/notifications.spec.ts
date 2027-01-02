import { expect, test } from '@playwright/test';
import { at, connect, PASSWORD, signIn, START } from './support/app';
import { addGoal, minimumFirst, tap } from './support/goals';

const address = '10.4.0.1';
const database = connect();
const subscription = {
  endpoint: 'https://push.example.test/phone-1',
  keys: { p256dh: 'BPublicKeyExample', auth: 'authExample' },
};

test.beforeAll(() => database.setPassword(PASSWORD));
test.afterAll(() => database.close());
test.beforeEach(async ({ page }) => {
  await database.clearGoals();
  await database.rows('DELETE FROM push_subscriptions');
  await page.setExtraHTTPHeaders(at(START, address));
  await signIn(page);
});

const main = (page: import('@playwright/test').Page) => page.locator('main');

test('setup walks through the five steps in order (NTF-05)', async ({ page }) => {
  await page.goto('/setup');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Set up reminders');
  await expect(main(page).locator('ol > li')).toContainText([
    /Install the app/,
    /Allow notifications/,
    /Chrome.*background/i,
    /Do Not Disturb/,
    /Send a test message/,
  ]);
  await expect(page.getByRole('button', { name: 'Allow notifications' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send test message' })).toBeVisible();
});

test('settings warns when no phone is connected, and the test button says so (NTF-06)', async ({ page }) => {
  await page.goto('/settings');
  await expect(main(page)).toContainText('No phone is connected yet. Follow the setup steps to connect one.');
  await expect(page.getByRole('link', { name: 'Set up reminders' })).toHaveAttribute('href', '/setup');
  await page.getByRole('button', { name: 'Send test message' }).click();
  await expect(page.getByRole('status')).toContainText('No phone is connected yet');
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
});

test('settings says "didn\'t arrive" when the last message did not, and never "failed" (NTF-06)', async ({ page }) => {
  expect((await page.request.post('/api/push/subscriptions', { data: subscription })).status()).toBe(201);
  await page.goto('/settings');
  await expect(main(page)).not.toContainText('No phone is connected');
  await expect(main(page)).not.toContainText("didn't arrive");

  await database.rows("UPDATE push_subscriptions SET last_failure_at = now()");
  await page.goto('/settings');
  await expect(main(page)).toContainText("The last message didn't arrive. Send a test message to check.");
  await expect(main(page)).not.toContainText(/failed/i);

  await database.rows("UPDATE push_subscriptions SET last_success_at = now() + interval '1 minute'");
  await page.goto('/settings');
  await expect(main(page)).not.toContainText("didn't arrive");
});

test('a subscription is saved once per endpoint, and bad bodies are refused (NTF-05, QLT-11)', async ({ page }) => {
  await page.request.post('/api/push/subscriptions', { data: subscription });
  const changed = { ...subscription, keys: { p256dh: 'BChanged', auth: 'authChanged' } };
  expect((await page.request.post('/api/push/subscriptions', { data: changed })).status()).toBe(201);
  const rows = await database.rows<{ keys: { auth: string } }>('SELECT keys FROM push_subscriptions');
  expect(rows).toHaveLength(1);
  expect(rows[0]?.keys.auth).toBe('authChanged');

  expect((await page.request.post('/api/push/subscriptions', { data: { endpoint: 'x' } })).status()).toBe(400);
  expect((await page.request.post('/api/push/subscriptions', { data: { endpoint: 'http://insecure', keys: subscription.keys } })).status()).toBe(400);
});

test('the test request says there is no phone when none is connected (NTF-06)', async ({ page }) => {
  const response = await page.request.post('/api/push/test');
  expect(response.status()).toBe(409);
  expect(await response.json()).toEqual({ reason: 'no_phone' });
});

test('the service worker, manifest and icons need no sign-in and carry no data (NTF-05)', async ({ playwright, baseURL }) => {
  const anonymous = await playwright.request.newContext({ baseURL });
  for (const path of ['/sw.js', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/badge-96.png', '/icons/apple-touch-icon.png', '/icons/icon.svg']) {
    expect((await anonymous.get(path)).status(), path).toBe(200);
  }
  const manifest = await (await anonymous.get('/manifest.webmanifest')).json();
  expect(manifest).toMatchObject({ display: 'standalone', start_url: '/' });
  expect(manifest.icons.map((i: { sizes: string }) => i.sizes)).toEqual(['192x192', '512x512']);
  const worker = await (await anonymous.get('/sw.js')).text();
  expect(worker).toContain('push');
  expect(worker).toContain('notificationclick');
  await anonymous.dispose();
});

test('the check-in works fully with notifications blocked (QLT-08)', async ({ page }) => {
  await page.addInitScript(() => {
    // @ts-expect-error simulating a browser with no notifications
    delete window.Notification;
    // @ts-expect-error simulating a browser with no push
    delete window.PushManager;
  });
  await addGoal(page, at(START, address), 'Read six books');
  await page.goto('/check-in');
  await tap(page, minimumFirst[0] as string, 'Yes');
  await tap(page, minimumFirst[1] as string, 'Yes');
  await expect(main(page)).toContainText('2 of 2 today. Still on track.');
});

test('settings shows the reminder card with the time, the last message, and how long this phone stays in (FR-012)', async ({
  page,
}) => {
  await page.goto('/settings');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Settings');
  await expect(page.getByRole('link', { name: 'Your goals' })).toHaveAttribute('href', '/');
  // No phone yet: the card says so, and there is no last-message line.
  await expect(main(page)).toContainText('No phone is connected yet.');
  await expect(main(page)).not.toContainText('Last message arrived');

  expect((await page.request.post('/api/push/subscriptions', { data: subscription })).status()).toBe(201);
  await page.goto('/settings');
  await expect(main(page)).toContainText('This phone gets reminders');
  await expect(main(page)).toContainText('Every night at 11:00 PM');
  await expect(main(page)).not.toContainText('Last message arrived');
  await expect(page.getByRole('link', { name: 'Set up again' })).toHaveAttribute('href', '/setup');

  // 2026-12-17 17:30 UTC is 11:00 PM in Asia/Kolkata, the day before START.
  await database.rows("UPDATE push_subscriptions SET last_success_at = '2026-12-17T17:30:00Z'");
  await page.goto('/settings');
  await expect(main(page)).toContainText('Last message arrived yesterday at 11:00 PM.');

  // Signed in on 18 December 2026, so the cookie runs out 90 days later, on 18 March.
  await expect(main(page)).toContainText('Signed in until 18 March');
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send test message' })).toBeVisible();
});
