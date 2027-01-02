/**
 * The wrong-password limit (QLT-13). Counted in memory in the single web instance, per
 * network address. Both functions take the moment as an argument.
 */
const WINDOW_MS = 15 * 60 * 1000;
const MAX_WRONG = 5;

interface Attempts {
  wrongAt: number[];
  blockedUntil: number;
}

const byAddress = new Map<string, Attempts>();

export type Check = { allowed: true } | { allowed: false; retryAfterSeconds: number };

export function check(address: string, now: Date): Check {
  const entry = byAddress.get(address);
  if (!entry || entry.blockedUntil <= now.getTime()) return { allowed: true };
  return { allowed: false, retryAfterSeconds: Math.ceil((entry.blockedUntil - now.getTime()) / 1000) };
}

export function recordFailure(address: string, now: Date): void {
  prune(now);
  const entry = byAddress.get(address) ?? { wrongAt: [], blockedUntil: 0 };
  entry.wrongAt = entry.wrongAt.filter((t) => t > now.getTime() - WINDOW_MS);
  entry.wrongAt.push(now.getTime());
  if (entry.wrongAt.length >= MAX_WRONG) {
    entry.blockedUntil = now.getTime() + WINDOW_MS;
    entry.wrongAt = [];
  }
  byAddress.set(address, entry);
}

/** A right password ends the run of wrong ones. */
export function clear(address: string): void {
  byAddress.delete(address);
}

export function resetAll(): void {
  byAddress.clear();
}

/** The visitor's address from the forwarded header. Confirmed against Railway (T097, see research.md). */
export function clientAddress(request: Request): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}

function prune(now: Date): void {
  for (const [address, entry] of byAddress) {
    const newest = entry.wrongAt.at(-1) ?? 0;
    if (entry.blockedUntil <= now.getTime() && newest <= now.getTime() - WINDOW_MS) {
      byAddress.delete(address);
    }
  }
}
