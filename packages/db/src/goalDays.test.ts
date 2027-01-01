import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { closeDueDays } from './closing.js';
import { listActiveGoalsWithDays } from './goalDays.js';
import { archiveGoal } from './goals.js';
import { answerDay, seedGoal } from './testing/fixtures.js';
import { connectTestDb } from './testing/db.js';

const owner = { timeZone: 'Asia/Kolkata', eveningTime: '23:00' };
const at = (date: string, time: string): Date => new Date(`${date}T${time}:00+05:30`);

const t = connectTestDb();
afterAll(() => t.close());
beforeEach(() => t.reset());

// TEC-02, DSH-01, DSH-03: the dashboard reads active goals and their days through this package.
describe('listActiveGoalsWithDays', () => {
  it('returns active goals in the order added, each with its days oldest first', async () => {
    const a = await seedGoal(t.db, { title: 'First', startDate: '2026-12-15' });
    await closeDueDays(t.db, at('2026-12-17', '10:00'), owner);
    const list = await listActiveGoalsWithDays(t.db);
    expect(list.map((g) => g.goal.id)).toEqual([a.goalId]);
    expect(list[0]?.days.map((d) => d.date)).toEqual(['2026-12-15', '2026-12-16', '2026-12-17']);
  });

  it('leaves out archived goals', async () => {
    const a = await seedGoal(t.db, { startDate: '2026-12-15' });
    await archiveGoal(t.db, a.goalId);
    expect(await listActiveGoalsWithDays(t.db)).toEqual([]);
  });

  it('gives a goal with no days an empty list', async () => {
    await seedGoal(t.db, { startDate: '2026-12-15' });
    expect((await listActiveGoalsWithDays(t.db))[0]?.days).toEqual([]);
  });

  it('carries the stored score and status of each day', async () => {
    const a = await seedGoal(t.db, { startDate: '2026-12-15' });
    await answerDay(t.db, a.goalId, a.questionIds, '2026-12-15', 3);
    await closeDueDays(t.db, at('2026-12-16', '23:30'), owner);
    const first = (await listActiveGoalsWithDays(t.db))[0]?.days[0];
    expect(first).toMatchObject({ outcome: 'scored', goodCount: 3, dueCount: 4, status: 'on_track' });
  });
});
