import type { TestProject } from 'vitest/node';
import { createTempDatabase } from './tempDatabase.js';

/** Creates one migrated temporary database for the whole run and drops it afterwards. */
export default async function setup(project: TestProject): Promise<() => Promise<void>> {
  const temp = await createTempDatabase({ migrate: true });
  project.provide('databaseUrl', temp.url);
  return async () => {
    await temp.drop();
  };
}

declare module 'vitest' {
  export interface ProvidedContext {
    databaseUrl: string;
  }
}
