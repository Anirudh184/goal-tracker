import { defineConfig, devices } from '@playwright/test';
import {
  ADMIN_DATABASE_URL,
  BASE_URL,
  E2E_DATABASE_URL,
  E2E_SESSION_SECRET,
} from './tests/support/env';

// Specs run at phone size, one at a time, because they share a database. The web server
// for tests turns on the test clock, so each scenario sets its own moment with the
// `x-test-now` header. It is never reused, so specs cannot run against the dev database.
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  use: {
    baseURL: BASE_URL,
    ...devices['Pixel 7'],
  },
  webServer: {
    command: 'node tests/support/server.mjs',
    url: `${BASE_URL}/api/health`,
    reuseExistingServer: false,
    timeout: 90_000,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5_000 },
    env: {
      ALLOW_TEST_CLOCK: 'true',
      DATABASE_URL: E2E_DATABASE_URL,
      ADMIN_DATABASE_URL,
      SESSION_SECRET: E2E_SESSION_SECRET,
    },
  },
});
