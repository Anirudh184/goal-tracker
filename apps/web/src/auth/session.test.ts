import { beforeEach, describe, expect, it } from 'vitest';
import { fingerprintOf, sessionExpiry, signSession, verifySession } from './session';

const DAY = 24 * 60 * 60 * 1000;
const start = new Date('2026-12-18T17:30:00Z');
const later = (days: number) => new Date(start.getTime() + days * DAY);

beforeEach(() => {
  process.env.SESSION_SECRET = 'unit-test-secret-unit-test-secret';
});

describe('session cookie (QLT-02, QLT-12)', () => {
  it('is accepted 89 days after last use and refused 91 days after', () => {
    const cookie = signSession(fingerprintOf('hash-a'), start);
    expect(verifySession(cookie, later(89))).toEqual({ fingerprint: fingerprintOf('hash-a') });
    expect(verifySession(cookie, later(91))).toBeNull();
  });

  it('lasts 90 days from the latest use once re-issued', () => {
    const first = signSession(fingerprintOf('hash-a'), start);
    const session = verifySession(first, later(89));
    const reissued = signSession(session!.fingerprint, later(89));
    expect(verifySession(reissued, later(89 + 89))).not.toBeNull();
    expect(verifySession(reissued, later(89 + 91))).toBeNull();
  });

  it('has a fingerprint that stops matching when the stored hash changes', () => {
    const session = verifySession(signSession(fingerprintOf('hash-a'), start), start);
    expect(session!.fingerprint).toBe(fingerprintOf('hash-a'));
    expect(session!.fingerprint).not.toBe(fingerprintOf('hash-b'));
    expect(session!.fingerprint).not.toContain('hash-a');
  });

  it('rejects a tampered cookie', () => {
    const cookie = signSession(fingerprintOf('hash-a'), start);
    const [version, expires, fingerprint, signature] = cookie.split('.');
    const longer = [version, Number(expires) + DAY, fingerprint, signature].join('.');
    const otherPrint = [version, expires, fingerprintOf('hash-b'), signature].join('.');
    for (const bad of [longer, otherPrint, `${cookie}x`, cookie.slice(0, -1), '', 'a.b.c.d']) {
      expect(verifySession(bad, start)).toBeNull();
    }
    expect(verifySession(undefined, start)).toBeNull();
  });

  it('rejects a cookie signed with another secret', () => {
    const cookie = signSession(fingerprintOf('hash-a'), start);
    process.env.SESSION_SECRET = 'another-secret-another-secret-12';
    expect(verifySession(cookie, start)).toBeNull();
  });

  it('refuses to sign or verify without a secret', () => {
    delete process.env.SESSION_SECRET;
    expect(() => signSession('x', start)).toThrow(/SESSION_SECRET/);
    expect(() => verifySession('v1.1.x.y', start)).toThrow(/SESSION_SECRET/);
  });
});

describe('sessionExpiry (FR-012)', () => {
  it('returns the moment a good cookie runs out, 90 days after it was issued', () => {
    const cookie = signSession(fingerprintOf('hash-a'), start);
    expect(sessionExpiry(cookie, start)).toEqual(later(90));
    expect(sessionExpiry(cookie, later(30))).toEqual(later(90));
  });

  it('returns null for an expired, altered, empty or malformed cookie', () => {
    const cookie = signSession(fingerprintOf('hash-a'), start);
    expect(sessionExpiry(cookie, later(91))).toBeNull();
    expect(sessionExpiry(cookie.slice(0, -2) + 'xx', start)).toBeNull();
    const [version, , fingerprint, signature] = cookie.split('.');
    expect(sessionExpiry([version, String(later(900).getTime()), fingerprint, signature].join('.'), start)).toBeNull();
    expect(sessionExpiry(undefined, start)).toBeNull();
    expect(sessionExpiry('not a cookie', start)).toBeNull();
  });
});
