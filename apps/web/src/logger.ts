/**
 * A logger that can only write an allowlist of fields (QLT-11). Passwords, answers,
 * notes, goal text, keys, cookies and notification addresses can never reach a log,
 * even if a caller passes them by mistake.
 */
export interface LogEvent {
  /** A short code such as `request` or `error`. */
  event: string;
  /** The path only. Any query string is removed. */
  route?: string;
  status?: number;
  durationMs?: number;
  /** A code such as `validation_failed`, never an error message. */
  errorCode?: string;
}

const ALLOWED = ['event', 'route', 'status', 'durationMs', 'errorCode'] as const;

export function createLogger(write: (line: string) => void): (event: LogEvent) => void {
  return (event) => {
    const clean: Record<string, unknown> = {};
    for (const key of ALLOWED) {
      const value = (event as unknown as Record<string, unknown>)[key];
      if (value === undefined) continue;
      clean[key] = key === 'route' && typeof value === 'string' ? value.split('?')[0] : value;
    }
    write(JSON.stringify(clean));
  };
}

export const log = createLogger((line) => console.log(line));
