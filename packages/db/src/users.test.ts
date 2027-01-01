import { sql } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { connectTestDb } from './testing/db.js';
import { getOwner } from './users.js';

const test = connectTestDb();
beforeEach(() => test.reset());
afterAll(() => test.close());

const setPassword = (password: string) =>
  test.db.execute(sql`UPDATE users SET password_hash = crypt(${password}, gen_salt('bf', 4))`);

describe('getOwner (TEC-02, QLT-12, QLT-14)', () => {
  it('returns an empty hash on a new database, with the time settings', async () => {
    expect(await getOwner(test.db)).toEqual({
      passwordHash: '',
      timeZone: 'Asia/Kolkata',
      eveningTime: '23:00:00',
    });
  });

  it('reads a changed hash at once', async () => {
    await setPassword('first password here');
    const first = (await getOwner(test.db)).passwordHash;
    await setPassword('second password here');
    const second = (await getOwner(test.db)).passwordHash;
    expect(first).toMatch(/^\$2a\$/);
    expect(second).toMatch(/^\$2a\$/);
    expect(second).not.toBe(first);
  });
});
