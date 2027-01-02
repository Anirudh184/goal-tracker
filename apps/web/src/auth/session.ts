/**
 * The signed sign-in cookie (QLT-02, QLT-12). It holds an expiry and a fingerprint of the
 * password hash, signed with SESSION_SECRET. These functions take the moment as an
 * argument and never read the clock.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';

export const SESSION_COOKIE = 'session';
export const SESSION_SECONDS = 90 * 24 * 60 * 60;

export const sessionCookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: 'lax',
  path: '/',
  maxAge: SESSION_SECONDS,
} as const;

function hmac(value: string): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error('SESSION_SECRET is not set');
  return createHmac('sha256', secret).update(value).digest('base64url');
}

function same(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/** A keyed hash of the stored password hash. It changes when the password changes. */
export function fingerprintOf(passwordHash: string): string {
  return hmac(`fingerprint:${passwordHash}`);
}

/** A cookie value valid for 90 days from `now`. Signing again on each use extends it. */
export function signSession(fingerprint: string, now: Date): string {
  const body = `v1.${now.getTime() + SESSION_SECONDS * 1000}.${fingerprint}`;
  return `${body}.${hmac(body)}`;
}

/**
 * Checks the signature and expiry only. The caller compares the fingerprint with the
 * current password hash.
 */
export function verifySession(
  cookie: string | undefined,
  now: Date,
): { fingerprint: string } | null {
  if (!cookie) return null;
  const [version, expires, fingerprint, signature, ...rest] = cookie.split('.');
  if (version !== 'v1' || !expires || !fingerprint || !signature || rest.length > 0) return null;
  if (!same(signature, hmac(`${version}.${expires}.${fingerprint}`))) return null;
  return now.getTime() < Number(expires) ? { fingerprint } : null;
}

/**
 * When a good cookie runs out, for the settings page (FR-012). Null for a cookie that is
 * missing, altered, malformed or already out of date. Only the expiry is returned.
 */
export function sessionExpiry(cookie: string | undefined, now: Date): Date | null {
  if (!verifySession(cookie, now)) return null;
  return new Date(Number(cookie?.split('.')[1]));
}
