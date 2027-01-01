import { randomBytes } from 'node:crypto';
import { createDb, type Db } from '@goal-tracker/db';
import { runMigrations } from '@goal-tracker/db/migrate';

const admin = () => process.env.TEST_DATABASE_URL || 'postgres://127.0.0.1:5432/postgres';

type Pool = ReturnType<typeof createDb>['pool'];

export interface TempDb {
  db: Db;
  pool: Pool;
  drop: () => Promise<void>;
}

/** A migrated temporary database whose name starts with goaltracker_test_, so no other database is touched. */
export async function createTempDb(): Promise<TempDb> {
  const name = `goaltracker_test_w${process.pid}_${randomBytes(4).toString('hex')}`;
  const server = createDb(admin());
  await server.pool.query(`CREATE DATABASE ${name}`);
  await server.pool.end();
  const url = new URL(admin());
  url.pathname = `/${name}`;
  await runMigrations(url.toString());
  const { db, pool } = createDb(url.toString());
  return {
    db,
    pool,
    drop: async () => {
      await pool.end();
      const cleanup = createDb(admin());
      await cleanup.pool.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
      await cleanup.pool.end();
    },
  };
}
