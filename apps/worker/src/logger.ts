/**
 * A logger that can only write an allowlist of fields (QLT-11). Endpoints, keys, goal text and
 * answers can never reach a log, even if a caller passes them by mistake.
 */
export interface LogEvent {
  /** A short code such as `pass` or `error`. */
  event: string;
  durationMs?: number;
  /** How many messages went out in a pass. */
  sent?: number;
  /** A code such as `send_interrupted`, never an error message. */
  errorCode?: string;
}

const ALLOWED = ['event', 'durationMs', 'sent', 'errorCode'] as const;

export function createLogger(write: (line: string) => void): (event: LogEvent) => void {
  return (event) => {
    const clean: Record<string, unknown> = {};
    for (const key of ALLOWED) {
      const value = (event as unknown as Record<string, unknown>)[key];
      if (value !== undefined) clean[key] = value;
    }
    write(JSON.stringify(clean));
  };
}

export const log = createLogger((line) => console.log(line));
