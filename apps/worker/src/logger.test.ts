import { describe, expect, it } from 'vitest';
import { createLogger } from './logger.js';

// QLT-11
describe('worker logger', () => {
  it('writes only allowed fields and never endpoints or goal text', () => {
    const lines: string[] = [];
    const log = createLogger((line) => lines.push(line));
    log({
      event: 'pass',
      durationMs: 12,
      sent: 1,
      endpoint: 'https://push.example/secret-endpoint',
      title: 'Read six books',
      keys: { auth: 'secret' },
    } as never);
    expect(lines).toHaveLength(1);
    expect(lines[0]).not.toContain('secret');
    expect(lines[0]).not.toContain('Read six books');
    expect(JSON.parse(lines[0] as string)).toEqual({ event: 'pass', durationMs: 12, sent: 1 });
  });
});
