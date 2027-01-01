import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { now } from './clock.js';

// The clock seam for tests (research.md, Decision 16). Production must ignore any override.
describe('now()', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('returns the real time when there is no override', () => {
    const before = Date.now();
    const value = now().getTime();
    expect(value).toBeGreaterThanOrEqual(before);
    expect(value).toBeLessThanOrEqual(Date.now());
  });

  it('returns the override only when ALLOW_TEST_CLOCK is true', () => {
    vi.stubEnv('ALLOW_TEST_CLOCK', 'true');
    expect(now('2026-12-18T10:00:00Z').toISOString()).toBe('2026-12-18T10:00:00.000Z');
  });

  it('ignores the override when the variable is off, unset, or anything but true', () => {
    for (const value of ['false', '', '1', 'TRUE', 'yes']) {
      vi.stubEnv('ALLOW_TEST_CLOCK', value);
      const result = now('2026-12-18T10:00:00Z').getTime();
      expect(Math.abs(result - Date.now()), `ALLOW_TEST_CLOCK=${value}`).toBeLessThan(2000);
    }
    vi.stubEnv('ALLOW_TEST_CLOCK', undefined);
    expect(Math.abs(now('2026-12-18T10:00:00Z').getTime() - Date.now())).toBeLessThan(2000);
  });

  it('refuses a malformed override when the clock is on, so a bad test is not silent', () => {
    vi.stubEnv('ALLOW_TEST_CLOCK', 'true');
    expect(() => now('not a date')).toThrow(/x-test-now/);
  });

  it('imports nothing, so the proxy can use it without the database driver', () => {
    const source = readFileSync(new URL('./clock.ts', import.meta.url), 'utf8');
    expect(source).not.toMatch(/^\s*import\s/m);
  });

  it('is exposed as the subpath @goal-tracker/db/clock', () => {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
    expect(pkg.exports['./clock']).toBeDefined();
  });
});
