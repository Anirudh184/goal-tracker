import { beforeEach, describe, expect, it } from 'vitest';
import { check, clear, clientAddress, recordFailure, resetAll } from './rateLimit';

const start = new Date('2026-12-18T17:30:00Z');
const after = (minutes: number) => new Date(start.getTime() + minutes * 60_000);
const fail = (address: string, times: number, at = start) => {
  for (let i = 0; i < times; i++) recordFailure(address, at);
};

beforeEach(() => resetAll());

describe('wrong-password limit (QLT-13)', () => {
  it('allows the fifth try and refuses the sixth for 15 minutes', () => {
    fail('1.1.1.1', 4);
    expect(check('1.1.1.1', start)).toEqual({ allowed: true });
    fail('1.1.1.1', 1);
    expect(check('1.1.1.1', start)).toEqual({ allowed: false, retryAfterSeconds: 900 });
    expect(check('1.1.1.1', after(14))).toEqual({ allowed: false, retryAfterSeconds: 60 });
    expect(check('1.1.1.1', after(16))).toEqual({ allowed: true });
  });

  it('starts a fresh count after the wait', () => {
    fail('1.1.1.1', 5);
    fail('1.1.1.1', 1, after(16));
    expect(check('1.1.1.1', after(16))).toEqual({ allowed: true });
  });

  it('counts only wrong passwords from the last 15 minutes', () => {
    fail('1.1.1.1', 4);
    fail('1.1.1.1', 1, after(16));
    expect(check('1.1.1.1', after(16))).toEqual({ allowed: true });
  });

  it('leaves other addresses alone', () => {
    fail('1.1.1.1', 5);
    expect(check('2.2.2.2', start)).toEqual({ allowed: true });
  });

  it('forgets the count after a right password, so five means five in a row', () => {
    fail('1.1.1.1', 4);
    clear('1.1.1.1');
    fail('1.1.1.1', 4);
    expect(check('1.1.1.1', start)).toEqual({ allowed: true });
  });

  it('takes the address from the first entry of the forwarded header', () => {
    const request = new Request('http://x', { headers: { 'x-forwarded-for': ' 9.9.9.9 , 10.0.0.1' } });
    expect(clientAddress(request)).toBe('9.9.9.9');
    expect(clientAddress(new Request('http://x'))).toBe('unknown');
  });
});
