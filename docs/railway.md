# Railway settings (TEC-10, TEC-11, TEC-12)

There is one Railway environment. Set these in the dashboard, once. There are no per-service config files, because Railway has deprecated them. Requirement IDs refer to `docs/requirements.md`.

Never set `ALLOW_TEST_CLOCK` or `TEST_DATABASE_URL` on Railway. The first lets a request choose the time. The second is only for local tests.

## Services

All three live in one project: `web`, `worker` and a Postgres database. Both app services build from the repository root, so leave the root directory at the repository root.

### Setting the commands

A project token can read logs and set variables but cannot save service settings, so the build and start commands are given to the builder (Railpack) as variables instead: `RAILPACK_BUILD_CMD` and `RAILPACK_START_CMD`. They do the same job as the dashboard fields below. If you set the fields in the dashboard instead, remove the variables. Watch paths, the pre-deploy command and replicas are dashboard-only.

### web

| Setting | Value |
| --- | --- |
| Build command | `pnpm build && pnpm --filter @goal-tracker/web build` |
| Start command | `pnpm --filter @goal-tracker/web start` |
| Pre-deploy command | `pnpm db:migrate` (TEC-11) |
| Watch paths | `/apps/web/**` and `/packages/**` |
| Replicas | 1. The wrong-password counter is in memory (QLT-13) |
| Public domain | Generate one. It must be HTTPS for the phone (Web Push) |

`next start` reads `PORT` itself. If the domain does not reach the app, set the domain's target port to the port the app logs at start.

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Reference to the Postgres service's URL |
| `SESSION_SECRET` | A random value of at least 32 characters, made for this environment |
| `VAPID_PUBLIC_KEY` | The public key |
| `VAPID_PRIVATE_KEY` | The private key |
| `VAPID_SUBJECT` | A `mailto:` address the owner chooses |

### worker

| Setting | Value |
| --- | --- |
| Build command | `pnpm build` |
| Start command | `pnpm --filter @goal-tracker/worker start` |
| Watch paths | `/apps/worker/**` and `/packages/**` |
| Replicas | 1. It is always on, not a Railway cron (TEC-05) |
| Restart policy | Always |
| Public domain | None |

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Reference to the Postgres service's URL |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | The same three values as `web` |
| `APP_URL` | The web service's public address with `https://`, no trailing slash. It builds the links inside reminders |

## What is deployed now

- The web service is named `goal-tracker` (not `web`) and the worker is `worker`. Postgres is the `Postgres` service. The public address is https://goal-tracker-production-3abf7f42.up.railway.app.
- Migrations run at the start of the web service, because the pre-deploy command is a dashboard setting. `RAILPACK_START_CMD` on the web service is `pnpm --filter @goal-tracker/db db:migrate && pnpm --filter @goal-tracker/web start`. Migrations only add what is missing, so running them on every start is safe. Move this to a pre-deploy command in the dashboard if you prefer, and then drop the first half of the start command.
- The worker needs `VAPID_SUBJECT` before it can run. It exits with `missing_config` until then.

## Migrations

The pre-deploy command runs on `web` only, after its build and before it starts, and a failed migration stops that deploy so the running version stays up. The worker has no pre-deploy command, so on the very first deploy it may start before the tables exist. It logs `pass_failed` each minute until `web` has migrated, then recovers by itself.

Migrations only add tables and columns, and never drop or rename anything in the same release as the code that stops using it, so the version still running keeps working (TEC-11).

## After the first deploy

1. Set the password with the SQL in "Setting or changing the password" of `docs/requirements.md`.
2. Record the Postgres version and which entry of the forwarded address header holds the visitor's address (T097).
3. Confirm `ALLOW_TEST_CLOCK` is not set on either service.
