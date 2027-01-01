import { eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { closeDueDays, rebuildGoal } from './closing.js';
import { checkIns, goalDays } from './schema.js';
import { answerDay, recordAnswer, seedGoal } from './testing/fixtures.js';
import { connectTestDb } from './testing/db.js';

const owner = { timeZone: 'Asia/Kolkata', eveningTime: '23:00' };
// An instant from a wall-clock time in Asia/Kolkata (UTC+5:30).
const at = (date: string, time: string): Date => new Date(`${date}T${time}:00+05:30`);

const t = connectTestDb();
afterAll(() => t.close());
beforeEach(() => t.reset());

async function rows(goalId: string) {
  return t.db.select().from(goalDays).where(eq(goalDays.goalId, goalId)).orderBy(goalDays.date);
}

describe('closing days (CHK-07, CHK-08, TEC-09)', () => {
  it('scores a day that closed partly answered with the rest counted as not good: 2 of 4', async () => {
    const { goalId, questionIds } = await seedGoal(t.db, { startDate: '2026-12-14' });
    await answerDay(t.db, goalId, questionIds, '2026-12-15', 2, 2);
    await closeDueDays(t.db, at('2026-12-16', '23:30'), owner);
    const row = (await rows(goalId)).find((r) => r.date === '2026-12-15');
    expect(row).toMatchObject({ outcome: 'scored', goodCount: 2, dueCount: 4 });
  });

  it('marks a day that closed with no answers as not answered', async () => {
    const { goalId } = await seedGoal(t.db, { startDate: '2026-12-14' });
    await closeDueDays(t.db, at('2026-12-15', '23:30'), owner);
    const row = (await rows(goalId)).find((r) => r.date === '2026-12-14');
    expect(row).toMatchObject({ outcome: 'not_answered', goodCount: null, dueCount: 4 });
  });

  it('leaves out only the first unanswered day in a row', async () => {
    const { goalId } = await seedGoal(t.db, { startDate: '2026-12-14' });
    await closeDueDays(t.db, at('2026-12-16', '23:30'), owner);
    const byDate = Object.fromEntries((await rows(goalId)).map((r) => [r.date, r.leftOut]));
    expect(byDate).toMatchObject({ '2026-12-14': true, '2026-12-15': false, '2026-12-16': false });
  });

  it('counts a "no" as good when the question defines no as the good answer', async () => {
    const { goalId, questionIds } = await seedGoal(t.db, {
      startDate: '2026-12-14',
      questions: [{ isMinimum: true }, { goodAnswer: 'no' }],
    });
    await recordAnswer(t.db, goalId, '2026-12-14', questionIds[0] as string, true);
    await recordAnswer(t.db, goalId, '2026-12-14', questionIds[1] as string, false);
    await closeDueDays(t.db, at('2026-12-15', '23:30'), owner);
    expect((await rows(goalId))[0]).toMatchObject({ outcome: 'scored', goodCount: 2, dueCount: 2 });
  });

  it('writes an open row for every open scheduled day, including today with no taps', async () => {
    const { goalId } = await seedGoal(t.db, { startDate: '2026-12-17' });
    await closeDueDays(t.db, at('2026-12-18', '15:00'), owner);
    const result = await rows(goalId);
    expect(result.map((r) => [r.date, r.outcome])).toEqual([
      ['2026-12-17', 'open'], // closes at 11 PM today
      ['2026-12-18', 'open'],
    ]);
  });

  it('has its rows for a goal that starts today', async () => {
    const { goalId } = await seedGoal(t.db, { startDate: '2026-12-18' });
    await rebuildGoal(t.db, goalId, at('2026-12-18', '09:00'), owner);
    expect((await rows(goalId)).map((r) => r.date)).toEqual(['2026-12-18']);
  });

  it('writes rows for scheduled weekdays only', async () => {
    // 2026-12-14 is a Monday. Active on Monday and Wednesday only.
    const { goalId } = await seedGoal(t.db, { startDate: '2026-12-14', activeDays: ['mon', 'wed'] });
    await closeDueDays(t.db, at('2026-12-20', '12:00'), owner);
    expect((await rows(goalId)).map((r) => r.date)).toEqual(['2026-12-14', '2026-12-16']);
  });

  it('writes no rows before the goal starts', async () => {
    const { goalId } = await seedGoal(t.db, { startDate: '2027-01-04' });
    await closeDueDays(t.db, at('2026-12-18', '12:00'), owner);
    expect(await rows(goalId)).toEqual([]);
  });

  it('sets closed_at on a check-in once its day has closed, and not before', async () => {
    const { goalId, questionIds } = await seedGoal(t.db, { startDate: '2026-12-14' });
    await answerDay(t.db, goalId, questionIds, '2026-12-15', 4);
    await answerDay(t.db, goalId, questionIds, '2026-12-16', 4);
    await closeDueDays(t.db, at('2026-12-16', '23:30'), owner);
    const all = await t.db.select().from(checkIns).where(eq(checkIns.goalId, goalId)).orderBy(checkIns.date);
    expect(all[0]?.closedAt?.toISOString()).toBe(at('2026-12-16', '23:00').toISOString()); // 15th closed at 11 PM on the 16th
    expect(all[1]?.closedAt).toBeNull(); // the 16th is still open
  });
});

describe('running twice and rebuilding (TEC-09, Constitution IV)', () => {
  async function seededHistory() {
    const { goalId, questionIds } = await seedGoal(t.db, { startDate: '2026-12-01' });
    await answerDay(t.db, goalId, questionIds, '2026-12-01', 4);
    await answerDay(t.db, goalId, questionIds, '2026-12-02', 3);
    await answerDay(t.db, goalId, questionIds, '2026-12-04', 1, 2);
    return { goalId, questionIds };
  }

  it('gives identical rows when run twice', async () => {
    const { goalId } = await seededHistory();
    const now = at('2026-12-18', '12:00');
    await closeDueDays(t.db, now, owner);
    const first = await rows(goalId);
    await closeDueDays(t.db, now, owner);
    expect(await rows(goalId)).toEqual(first);
  });

  it('gives identical rows after every goal_days row is deleted and rebuilt', async () => {
    const { goalId } = await seededHistory();
    const now = at('2026-12-18', '12:00');
    await closeDueDays(t.db, now, owner);
    const before = await rows(goalId);
    await t.db.delete(goalDays).where(eq(goalDays.goalId, goalId));
    await rebuildGoal(t.db, goalId, now, owner);
    expect(await rows(goalId)).toEqual(before);
  });

  it('recalculates from the changed date forward when an answer changes (STA-04)', async () => {
    const { goalId, questionIds } = await seededHistory();
    const now = at('2026-12-18', '12:00');
    await closeDueDays(t.db, now, owner);
    expect((await rows(goalId)).find((r) => r.date === '2026-12-02')).toMatchObject({ goodCount: 3 });
    await recordAnswer(t.db, goalId, '2026-12-02', questionIds[0] as string, false);
    await rebuildGoal(t.db, goalId, now, owner);
    expect((await rows(goalId)).find((r) => r.date === '2026-12-02')).toMatchObject({ goodCount: 2 });
  });
});

describe('status through the database matches the status function (STA-01)', () => {
  it('stays on track after one bad day', async () => {
    const { goalId, questionIds } = await seedGoal(t.db, { startDate: '2026-12-01' });
    for (let d = 1; d <= 5; d++) await answerDay(t.db, goalId, questionIds, `2026-12-0${d}`, 3);
    await answerDay(t.db, goalId, questionIds, '2026-12-06', 0);
    await closeDueDays(t.db, at('2026-12-08', '00:30'), owner);
    const result = (await rows(goalId)).filter((r) => r.date <= '2026-12-06');
    expect(result.map((r) => r.status)).toEqual(Array(6).fill('on_track'));
  });

  it('drops to slipping on the second and off track on the third bad day in a row', async () => {
    const { goalId, questionIds } = await seedGoal(t.db, { startDate: '2026-12-01' });
    for (let d = 1; d <= 5; d++) await answerDay(t.db, goalId, questionIds, `2026-12-0${d}`, 3);
    for (const d of ['06', '07', '08']) await answerDay(t.db, goalId, questionIds, `2026-12-${d}`, 0);
    await closeDueDays(t.db, at('2026-12-10', '00:30'), owner);
    const result = (await rows(goalId)).filter((r) => r.date >= '2026-12-06' && r.date <= '2026-12-08');
    expect(result.map((r) => r.status)).toEqual(['on_track', 'slipping', 'off_track']);
    expect(result.map((r) => r.daysInStatus)).toEqual([6, 1, 1]);
  });
});
