// Recreates the page-spec database, migrates it and starts the app on port 3100.
import { spawn } from 'node:child_process';
import { createWriteStream, mkdirSync } from 'node:fs';
import { createDb } from '@goal-tracker/db';
import { runMigrations } from '@goal-tracker/db/migrate';

const { DATABASE_URL, ADMIN_DATABASE_URL } = process.env;
const name = new URL(DATABASE_URL).pathname.slice(1);
// Only ever drop a database made for tests.
if (!/^goaltracker_test_[a-z0-9_]+$/.test(name)) throw new Error(`refusing to recreate ${name}`);

const admin = createDb(ADMIN_DATABASE_URL);
await admin.pool.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
await admin.pool.query(`CREATE DATABASE ${name}`);
await admin.pool.end();
await runMigrations(DATABASE_URL);

// Everything the app prints is also written to a file, so a spec can check that logs hold no secrets (QLT-11).
mkdirSync('.test-logs', { recursive: true });
const logFile = createWriteStream('.test-logs/web.log');
const next = spawn('pnpm', ['exec', 'next', 'dev', '--port', '3100'], { stdio: ['inherit', 'pipe', 'pipe'] });
for (const [stream, out] of [[next.stdout, process.stdout], [next.stderr, process.stderr]]) {
  stream.on('data', (chunk) => {
    out.write(chunk);
    logFile.write(chunk);
  });
}
next.on('exit', (code) => process.exit(code ?? 1));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => next.kill(signal));
