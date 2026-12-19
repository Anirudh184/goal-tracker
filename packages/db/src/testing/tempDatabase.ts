import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { runMigrations } from '../migrate.js';

/** The server where tests create temporary databases (TEST_DATABASE_URL). */
export function adminUrl(): string {
  return process.env.TEST_DATABASE_URL || 'postgres://127.0.0.1:5432/postgres';
}

function withDatabase(url: string, name: string): string {
  const parsed = new URL(url);
  parsed.pathname = `/${name}`;
  return parsed.toString();
}

export interface TempDatabase {
  url: string;
  drop: () => Promise<void>;
}

/**
 * Creates an empty database with a unique name that starts with `goaltracker_test_`,
 * so it can never collide with or touch another database on the server.
 */
export async function createTempDatabase(options: { migrate: boolean }): Promise<TempDatabase> {
  const name = `goaltracker_test_${process.pid}_${randomBytes(4).toString('hex')}`;
  const admin = new pg.Client({ connectionString: adminUrl() });
  await admin.connect();
  try {
    await admin.query(`CREATE DATABASE ${name}`);
  } finally {
    await admin.end();
  }
  const url = withDatabase(adminUrl(), name);
  if (options.migrate) await runMigrations(url);

  return {
    url,
    drop: async () => {
      const client = new pg.Client({ connectionString: adminUrl() });
      await client.connect();
      try {
        await client.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
      } finally {
        await client.end();
      }
    },
  };
}
