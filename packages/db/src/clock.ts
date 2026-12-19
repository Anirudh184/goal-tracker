/**
 * The clock seam for tests (research.md, Decision 16). It returns the real time. It returns
 * the given instant only when ALLOW_TEST_CLOCK is exactly `true`, which is set for test runs
 * and never on Railway. In every other case the override is ignored.
 */
export function now(override?: string | null): Date {
  if (override && process.env.ALLOW_TEST_CLOCK === 'true') {
    const instant = new Date(override);
    if (Number.isNaN(instant.getTime())) {
      throw new Error(`x-test-now is not a valid date: ${override}`);
    }
    return instant;
  }
  return new Date();
}
