import { sql } from 'drizzle-orm';
import { afterAll, describe, expect, it } from 'vitest';
import { createDb } from './client.js';
import { runMigrations } from './migrate.js';
import { createTempDatabase, type TempDatabase } from './testing/tempDatabase.js';

describe('first migration (TEC-11, QLT-14)', () => {
  const temps: TempDatabase[] = [];
  afterAll(async () => {
    for (const t of temps) await t.drop();
  });

  async function freshMigrated() {
    const temp = await createTempDatabase({ migrate: false });
    temps.push(temp);
    await runMigrations(temp.url);
    return { temp, ...createDb(temp.url) };
  }

  it('applies to an empty database and creates exactly one owner with an empty password', async () => {
    const { db, pool } = await freshMigrated();
    try {
      const rows = await db.execute(sql`SELECT password_hash, time_zone, evening_time FROM users`);
      expect(rows.rows).toHaveLength(1);
      expect(rows.rows[0]).toMatchObject({ password_hash: '', time_zone: 'Asia/Kolkata', evening_time: '23:00:00' });
    } finally {
      await pool.end();
    }
  });

  it('can be run twice without changing anything', async () => {
    const { temp, db, pool } = await freshMigrated();
    try {
      await runMigrations(temp.url);
      const rows = await db.execute(sql`SELECT count(*)::int AS n FROM users`);
      expect(rows.rows[0]).toMatchObject({ n: 1 });
    } finally {
      await pool.end();
    }
  });

  it('installs pgcrypto, so the documented password command works (QLT-12)', async () => {
    const { db, pool } = await freshMigrated();
    try {
      const rows = await db.execute(sql`SELECT crypt('a password', gen_salt('bf', 12)) AS hash`);
      expect(String((rows.rows[0] as { hash: string }).hash)).toMatch(/^\$2[aby]\$12\$/);
    } finally {
      await pool.end();
    }
  });

  it('treats two combined reminders for the same date as the same row', async () => {
    const { db, pool } = await freshMigrated();
    try {
      const insert = (date: string) =>
        db.execute(sql`INSERT INTO notifications (user_id, goal_id, kind, date, due_at)
          SELECT id, NULL, 'evening', ${date}::date, now() FROM users`);
      await insert('2026-12-20');
      // 23505 is Postgres' unique violation. Drizzle wraps it, so the code is on the cause.
      await expect(insert('2026-12-20')).rejects.toMatchObject({ cause: { code: '23505' } });
      await expect(insert('2026-12-21')).resolves.toBeDefined();
    } finally {
      await pool.end();
    }
  });
});
