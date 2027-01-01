import { sql } from 'drizzle-orm';
import { inject } from 'vitest';
import { createDb, type Db } from '../client.js';

export interface TestDb {
  db: Db;
  close: () => Promise<void>;
  /** Removes all data except the single `users` row, so each test starts clean. */
  reset: () => Promise<void>;
}

/** Connects to the run's temporary database. */
export function connectTestDb(): TestDb {
  const { db, pool } = createDb(inject('databaseUrl'));
  return {
    db,
    close: () => pool.end(),
    reset: async () => {
      await db.execute(
        sql`TRUNCATE notifications, answers, check_ins, goal_days, actions, questions, goal_imports, goals, push_subscriptions CASCADE`,
      );
      await db.execute(sql`UPDATE users SET password_hash = '', time_zone = 'Asia/Kolkata', evening_time = '23:00'`);
    },
  };
}
