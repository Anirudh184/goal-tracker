import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    passWithNoTests: true,
    globalSetup: ['./src/testing/globalSetup.ts'],
    // Tests share one temporary database and clean it between tests.
    fileParallelism: false,
    testTimeout: 20_000,
  },
});
