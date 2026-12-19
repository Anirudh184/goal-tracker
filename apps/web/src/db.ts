import { createDb, type Db } from '@goal-tracker/db';

// One pool per process, kept across the reloads of `next dev`.
const cache = globalThis as { goalTrackerDb?: Db };

export function getDb(): Db {
  if (!cache.goalTrackerDb) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL is not set');
    cache.goalTrackerDb = createDb(url).db;
  }
  return cache.goalTrackerDb;
}
