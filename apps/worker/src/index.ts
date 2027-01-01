// Always-on reminder service (TEC-05): one pass each minute, never two at once.
import { createDb } from '@goal-tracker/db';
import { sendPush } from '@goal-tracker/notifications';
import { log } from './logger.js';
import { runPass } from './pass.js';

const { DATABASE_URL, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT, APP_URL } = process.env;
if (!DATABASE_URL || !VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || !VAPID_SUBJECT || !APP_URL) {
  log({ event: 'error', errorCode: 'missing_config' });
  process.exit(1);
}

const { db, pool } = createDb(DATABASE_URL);
const vapid = { subject: VAPID_SUBJECT, publicKey: VAPID_PUBLIC_KEY, privateKey: VAPID_PRIVATE_KEY };
const deps = { db, appUrl: APP_URL, send: (s: Parameters<typeof sendPush>[0], p: Parameters<typeof sendPush>[1]) => sendPush(s, p, vapid) };

let running: Promise<void> | null = null;

function tick(): void {
  if (running) return; // the last pass is still going
  const started = Date.now();
  running = runPass(new Date(), deps)
    .then((sent) => log({ event: 'pass', durationMs: Date.now() - started, sent }))
    .catch(() => log({ event: 'error', errorCode: 'pass_failed' }))
    .finally(() => {
      running = null;
    });
}

const timer = setInterval(tick, 60_000);
tick();

process.on('SIGTERM', () => {
  clearInterval(timer);
  log({ event: 'stopping' });
  void (running ?? Promise.resolve()).then(() => pool.end()).then(() => process.exit(0));
});

log({ event: 'started' });
