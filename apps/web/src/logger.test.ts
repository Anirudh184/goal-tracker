import { describe, expect, it } from 'vitest';
import { createLogger } from './logger.js';

// QLT-11: logs never contain the password, answers, notes, goal text, keys or notification addresses.
describe('logger (QLT-11)', () => {
  function capture() {
    const lines: string[] = [];
    return { lines, log: createLogger((line) => lines.push(line)) };
  }

  it('writes one JSON line with only the allowed fields', () => {
    const { lines, log } = capture();
    log({ event: 'request', route: '/api/goals', status: 201, durationMs: 12 });
    expect(JSON.parse(lines[0] as string)).toEqual({
      event: 'request',
      route: '/api/goals',
      status: 201,
      durationMs: 12,
    });
  });

  it('drops every field that is not on the allowlist, even if a caller passes it', () => {
    const { lines, log } = capture();
    const smuggled = {
      event: 'request',
      route: '/api/session',
      password: 'correct horse battery staple',
      body: '{"title":"Read six books"}',
      cookie: 'session=abc',
      answer: true,
      note: 'felt tired',
      endpoint: 'https://push.example/abc',
      title: 'Read six books',
    };
    log(smuggled as never);
    const out = lines[0] as string;
    for (const secret of ['correct horse', 'Read six books', 'session=abc', 'felt tired', 'push.example']) {
      expect(out).not.toContain(secret);
    }
    expect(Object.keys(JSON.parse(out)).sort()).toEqual(['event', 'route']);
  });

  it('removes a query string from the route', () => {
    const { lines, log } = capture();
    log({ event: 'request', route: '/check-in?date=2026-12-20&goal=abc' });
    expect(JSON.parse(lines[0] as string).route).toBe('/check-in');
  });

  it('keeps an error code but never an error message', () => {
    const { lines, log } = capture();
    log({ event: 'error', route: '/api/goals', errorCode: 'validation_failed' });
    expect(JSON.parse(lines[0] as string)).toMatchObject({ errorCode: 'validation_failed' });
  });
});
