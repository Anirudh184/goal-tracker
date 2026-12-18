import { defineConfig, devices } from '@playwright/test';

// Specs run at phone size. The web server for tests turns on the test clock,
// so each scenario can set its own moment with the `x-test-now` header.
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  use: {
    baseURL: 'http://localhost:3100',
    ...devices['Pixel 7'],
  },
  webServer: {
    command: 'pnpm exec next dev --port 3100',
    url: 'http://localhost:3100/api/health',
    reuseExistingServer: true,
    env: { ALLOW_TEST_CLOCK: 'true' },
  },
});
