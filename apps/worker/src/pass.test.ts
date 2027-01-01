import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Payload, PushResult, Subscription } from '@goal-tracker/notifications';
import { runPass, type PassDeps } from './pass.js';
import { createTempDb, type TempDb } from './testing/tempDb.js';

// Times are Asia/Kolkata; the evening time is 11 PM. 18 December 2026 is a Friday.
const ist = (date: string, time: string) => new Date(`${date}T${time}+05:30`);
const APP_URL = 'https://goals.example.com';

let temp: TempDb;
beforeAll(async () => {
  temp = await createTempDb();
});
afterAll(() => temp.drop());
beforeEach(async () => {
  await temp.pool.query(
    'TRUNCATE notifications, answers, check_ins, goal_days, actions, questions, goal_imports, goals, push_subscriptions CASCADE',
  );
});

async function seedGoal(): Promise<{ goalId: string; questionIds: string[] }> {
  const { rows: users } = await temp.pool.query('SELECT id FROM users');
  const { rows } = await temp.pool.query(
    `INSERT INTO goals (user_id, title, start_date, end_date, tracking_start, active_days, sort_order)
     VALUES ($1, 'Read six books', '2026-12-15', '2027-03-15', '2026-12-15',
             ARRAY['mon','tue','wed','thu','fri','sat','sun'], 1) RETURNING id`,
    [users[0].id],
  );
  const goalId = rows[0].id as string;
  const questionIds: string[] = [];
  for (const [i, text] of ['Did you read at least one page?', 'Did you read 20 pages?'].entries()) {
    const q = await temp.pool.query(
      `INSERT INTO questions (goal_id, text, is_minimum, position, active_from)
       VALUES ($1, $2, $3, $4, '2026-12-15') RETURNING id`,
      [goalId, text, i === 0, i + 1],
    );
    questionIds.push(q.rows[0].id as string);
  }
  return { goalId, questionIds };
}

async function answer(goalId: string, questionIds: string[], date: string) {
  const { rows } = await temp.pool.query(
    'INSERT INTO check_ins (goal_id, date) VALUES ($1, $2) RETURNING id',
    [goalId, date],
  );
  for (const id of questionIds) {
    await temp.pool.query('INSERT INTO answers (check_in_id, question_id, value) VALUES ($1, $2, true)', [
      rows[0].id,
      id,
    ]);
  }
}

async function addPhone(endpoint = 'https://push.example/phone-1') {
  const { rows } = await temp.pool.query('SELECT id FROM users');
  await temp.pool.query(
    `INSERT INTO push_subscriptions (user_id, endpoint, keys) VALUES ($1, $2, '{"p256dh":"p","auth":"a"}')`,
    [rows[0].id, endpoint],
  );
}

interface Sent {
  subscription: Subscription;
  payload: Payload;
}

/** A fake push service. `behave` decides each send; by default it succeeds. */
function fakeSender(behave: (call: number) => PushResult | Error = () => 'sent') {
  const sent: Sent[] = [];
  const snapshots: string[] = [];
  const deps: PassDeps = {
    db: temp.db,
    appUrl: APP_URL,
    send: async (subscription, payload) => {
      sent.push({ subscription, payload });
      // What was in the database when the message went out (NTF-02).
      const { rows } = await temp.pool.query(
        `SELECT outcome FROM goal_days WHERE date = '2026-12-17'`,
      );
      snapshots.push(rows[0]?.outcome ?? 'none');
      const result = behave(sent.length);
      if (result instanceof Error) throw result;
      return result;
    },
  };
  return { deps, sent, snapshots };
}

const notificationRows = async () =>
  (await temp.pool.query('SELECT date::text, result FROM notifications ORDER BY date')).rows as {
    date: string;
    result: string | null;
  }[];

// NTF-01 to NTF-04, TEC-05, TEC-07, TEC-09
describe('runPass', () => {
  it('closes the previous day and updates scores before any message is sent (NTF-02)', async () => {
    await seedGoal();
    await addPhone();
    const { deps, sent, snapshots } = fakeSender();
    await runPass(ist('2026-12-18', '23:00:10'), deps);
    expect(sent).toHaveLength(1);
    // 17 December closed at 11 PM on the 18th and was scored as not answered before the send.
    expect(snapshots[0]).toBe('not_answered');
  });

  it('sends nothing before the evening time', async () => {
    await seedGoal();
    await addPhone();
    const { deps, sent } = fakeSender();
    await runPass(ist('2026-12-18', '22:59:00'), deps);
    expect(sent).toHaveLength(0);
    expect(await notificationRows()).toEqual([]);
  });

  it('sends one combined reminder with the count, a fixed tag and a link for that date (NTF-01, NTF-04)', async () => {
    await seedGoal();
    await addPhone();
    const { deps, sent } = fakeSender();
    await runPass(ist('2026-12-18', '23:00:00'), deps); // a pass at the due time sends in that same pass
    expect(sent).toHaveLength(1);
    expect(sent[0]?.payload).toMatchObject({
      title: 'One goal to answer.',
      body: 'It takes about a minute.',
      url: `${APP_URL}/check-in?date=2026-12-18`,
    });
    expect(sent[0]?.payload.tag).toBe('evening-2026-12-18');
    expect(await notificationRows()).toEqual([{ date: '2026-12-18', result: 'sent' }]);
  });

  it('sends no reminder when every goal is answered by 9 PM (NTF-01)', async () => {
    const { goalId, questionIds } = await seedGoal();
    await addPhone();
    await answer(goalId, questionIds, '2026-12-18');
    const { deps, sent } = fakeSender();
    await runPass(ist('2026-12-18', '23:00:10'), deps);
    expect(sent).toHaveLength(0);
    expect(await notificationRows()).toEqual([]);
  });

  it('sends exactly one reminder when the sender restarts at 11 PM (TEC-07)', async () => {
    await seedGoal();
    await addPhone();
    const { deps, sent } = fakeSender();
    await runPass(ist('2026-12-18', '23:00:10'), deps);
    await runPass(ist('2026-12-18', '23:00:40'), deps); // a new process, same database
    await Promise.all([runPass(ist('2026-12-18', '23:01:10'), deps), runPass(ist('2026-12-18', '23:01:10'), deps)]);
    expect(sent).toHaveLength(1);
  });

  it('retries an interrupted send after two minutes with the same tag, so it replaces (NTF-04)', async () => {
    await seedGoal();
    await addPhone();
    const { deps, sent } = fakeSender((call) => (call === 1 ? new Error('process stopped') : 'sent'));
    await runPass(ist('2026-12-18', '23:00:10'), deps); // the send is interrupted; the claim stays
    await runPass(ist('2026-12-18', '23:01:10'), deps); // the claim is still fresh
    expect(sent).toHaveLength(1);
    await runPass(ist('2026-12-18', '23:03:00'), deps);
    expect(sent).toHaveLength(2);
    expect(sent[1]?.payload.tag).toBe(sent[0]?.payload.tag);
    expect(await notificationRows()).toEqual([{ date: '2026-12-18', result: 'sent' }]);
  });

  it('still sends after 30 minutes down, and drops the message after 90 (NTF-03)', async () => {
    await seedGoal();
    await addPhone();
    const late = fakeSender();
    await runPass(ist('2026-12-18', '23:30:00'), late.deps);
    expect(late.sent).toHaveLength(1);

    await temp.pool.query('TRUNCATE notifications');
    const dropped = fakeSender();
    await runPass(ist('2026-12-19', '00:30:00'), dropped.deps); // 90 minutes after 11 PM
    expect(dropped.sent).toHaveLength(0);
    expect(await notificationRows()).toEqual([]);
  });

  it('marks a waiting message more than 60 minutes late as expired and does not send it (NTF-03)', async () => {
    await seedGoal();
    await addPhone();
    const { rows } = await temp.pool.query('SELECT id FROM users');
    await temp.pool.query(
      `INSERT INTO notifications (user_id, kind, date, due_at) VALUES ($1, 'evening', '2026-12-18', $2)`,
      [rows[0].id, ist('2026-12-18', '23:00:00')],
    );
    const { deps, sent } = fakeSender();
    await runPass(ist('2026-12-19', '00:30:00'), deps);
    expect(sent).toHaveLength(0);
    expect(await notificationRows()).toEqual([{ date: '2026-12-18', result: 'expired' }]);
  });

  it('records no_phone when nothing is connected, and deletes a subscription the push service reports gone', async () => {
    await seedGoal();
    const none = fakeSender();
    await runPass(ist('2026-12-18', '23:00:10'), none.deps);
    expect(await notificationRows()).toEqual([{ date: '2026-12-18', result: 'no_phone' }]);

    await temp.pool.query('TRUNCATE notifications');
    await addPhone();
    const gone = fakeSender(() => 'expired');
    await runPass(ist('2026-12-18', '23:00:10'), gone.deps);
    expect((await temp.pool.query('SELECT 1 FROM push_subscriptions')).rowCount).toBe(0);
  });

  it('records a failure on the phone when the push service refuses (NTF-06)', async () => {
    await seedGoal();
    await addPhone();
    const { deps } = fakeSender(() => 'error');
    await runPass(ist('2026-12-18', '23:00:10'), deps);
    const { rows } = await temp.pool.query('SELECT last_failure_at FROM push_subscriptions');
    expect(rows[0].last_failure_at).not.toBeNull();
    expect(await notificationRows()).toEqual([{ date: '2026-12-18', result: 'error' }]);
  });
});
