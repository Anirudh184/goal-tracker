import { expect, test } from '@playwright/test';
import { at, connect, days, login, minutes, PASSWORD, signIn, START } from './support/app';

const database = connect();
test.beforeEach(() => database.setPassword(PASSWORD));
test.afterAll(() => database.close());

test('nobody signed in: only the password page, and no data (QLT-01, QLT-03)', async ({ page }) => {
  await page.setExtraHTTPHeaders(at(START));
  for (const path of ['/', '/settings']) {
    await page.goto(path);
    await expect(page).toHaveURL('/login');
    await expect(page.getByLabel('Password')).toBeVisible();
    await expect(page.locator('input')).toHaveCount(1);
    await expect(page.getByRole('link')).toHaveCount(0);
  }
  const response = await page.request.get('/api/check-in');
  expect(response.status()).toBe(401);
  expect(await response.text()).toBe('');
});

test('a wrong password says so and stays on the password page', async ({ page }) => {
  await page.setExtraHTTPHeaders(at(START, '10.0.1.1'));
  await page.goto('/login');
  await page.getByLabel('Password').fill('not the password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.locator('main').getByRole('alert')).toHaveText("That password isn't right.");
  await expect(page).toHaveURL('/login');
});

test('changing the hash signs out and refuses the old password (QLT-12)', async ({ page, request }) => {
  await page.setExtraHTTPHeaders(at(START, '10.0.2.1'));
  await signIn(page);
  await database.setPassword('a brand new password');
  await page.goto('/');
  await expect(page).toHaveURL('/login');
  expect((await login(request, PASSWORD, at(START, '10.0.2.2'))).status()).toBe(401);
  await signIn(page, 'a brand new password');
});

test('the sixth try waits 15 minutes; a signed-in phone still works (QLT-13)', async ({
  page,
  request,
}) => {
  const address = '10.0.3.1';
  await page.setExtraHTTPHeaders(at(START, address));
  await signIn(page);
  for (let i = 0; i < 5; i++) {
    expect((await login(request, 'wrong password!!', at(START, address))).status()).toBe(401);
  }
  const sixth = await login(request, PASSWORD, at(START, address));
  expect(sixth.status()).toBe(429);
  expect(await sixth.json()).toEqual({ retryAfterSeconds: 900 });

  await page.goto('/settings');
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();

  expect((await login(request, PASSWORD, at(minutes(14), address))).status()).toBe(429);
  expect((await login(request, PASSWORD, at(minutes(16), address))).status()).toBe(200);
});

test('many tries at once still get only five (QLT-13)', async ({ request }) => {
  const headers = at(START, '10.0.4.1');
  const responses = await Promise.all(
    Array.from({ length: 12 }, () => login(request, 'wrong password!!', headers)),
  );
  const statuses = responses.map((r) => r.status());
  expect(statuses.filter((s) => s === 401)).toHaveLength(5);
  expect(statuses.filter((s) => s === 429)).toHaveLength(7);
});

test('no password set: only that message, and no way to set one (QLT-14)', async ({
  page,
  request,
}) => {
  await page.setExtraHTTPHeaders(at(START, '10.0.5.1'));
  await signIn(page);
  await database.clearPassword();
  for (const path of ['/', '/settings', '/login']) {
    await page.goto(path);
    await expect(page.locator('body')).toHaveText('No password set', { useInnerText: true });
    await expect(page.locator('main input, main button, main a')).toHaveCount(0);
  }
  expect((await login(request, 'anything at all', at(START, '10.0.5.2'))).status()).toBe(401);
  expect(await database.passwordHash()).toBe('');
});

test('signed in for 90 days from last use (QLT-02)', async ({ page }) => {
  await page.setExtraHTTPHeaders(at(START, '10.0.6.1'));
  await signIn(page);

  await page.setExtraHTTPHeaders(at(days(89), '10.0.6.1'));
  await page.goto('/');
  await expect(page).toHaveURL('/');

  // 89 days after that last use, although 178 days after signing in.
  await page.setExtraHTTPHeaders(at(days(178), '10.0.6.1'));
  await page.goto('/');
  await expect(page).toHaveURL('/');

  await page.setExtraHTTPHeaders(at(days(178 + 91), '10.0.6.1'));
  await page.goto('/');
  await expect(page).toHaveURL('/login');
});

test('the session cookie is protected, and Sign out ends it (QLT-02)', async ({ page, context }) => {
  await page.setExtraHTTPHeaders(at(START, '10.0.7.1'));
  await signIn(page);
  const [cookie] = await context.cookies();
  expect(cookie).toMatchObject({ name: 'session', httpOnly: true, secure: true, sameSite: 'Lax' });

  await page.goto('/settings');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL('/login');
  await page.goto('/');
  await expect(page).toHaveURL('/login');
});

test('the sign-in page says what the app is, labels the field and tells how long a phone stays in (FR-012)', async ({
  page,
}) => {
  await page.setExtraHTTPHeaders(at(START, '10.0.4.1'));
  await page.goto('/login');
  const main = page.locator('main');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Goal Tracker');
  await expect(main).toContainText('A few questions each night. One bad day changes nothing.');
  await expect(page.getByLabel('Password')).toBeVisible();
  await expect(main).toContainText('This phone stays signed in for 90 days.');
  const button = await page.getByRole('button', { name: 'Sign in' }).boundingBox();
  expect(button!.height).toBeGreaterThanOrEqual(52);
});
