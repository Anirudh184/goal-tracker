import { expect, type APIRequestContext, type Page } from '@playwright/test';
import { createDb } from '@goal-tracker/db';
import { E2E_DATABASE_URL } from './env';

export const START = new Date('2026-12-18T12:00:00Z');
export const PASSWORD = 'correct horse battery';

export const minutes = (n: number) => new Date(START.getTime() + n * 60_000);
export const days = (n: number) => minutes(n * 24 * 60);

export const at = (moment: Date, address = '10.0.0.1') => ({
  'x-test-now': moment.toISOString(),
  'x-forwarded-for': address,
});

export function connect() {
  const { pool } = createDb(E2E_DATABASE_URL);
  return {
    /** The same SQL the owner runs to set or change the password (QLT-12). */
    setPassword: (password: string) =>
      pool.query("UPDATE users SET password_hash = crypt($1, gen_salt('bf', 12))", [password]),
    clearPassword: () => pool.query("UPDATE users SET password_hash = ''"),
    passwordHash: async (): Promise<string> =>
      (await pool.query('SELECT password_hash FROM users')).rows[0].password_hash,
    clearGoals: () => pool.query('TRUNCATE goals CASCADE'),
    rows: async <T>(query: string): Promise<T[]> => (await pool.query(query)).rows as T[],
    close: () => pool.end(),
  };
}

export const login = (request: APIRequestContext, password: string, headers: Record<string, string>) =>
  request.post('/api/session', { data: { password }, headers });

export async function signIn(page: Page, password = PASSWORD) {
  await page.goto('/login');
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL('/');
}
