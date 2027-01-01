import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { asc, eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { getCheckInState, saveAnswer } from './answers.js';
import { closeDueDays } from './closing.js';
import { answers, checkIns, goalDays, goals } from './schema.js';
import { connectTestDb } from './testing/db.js';
import { seedGoal } from './testing/fixtures.js';

const test = connectTestDb();
beforeEach(() => test.reset());
afterAll(() => test.close());

const owner = { timeZone: 'Asia/Kolkata', eveningTime: '23:00' };
/** 9 PM in Asia/Kolkata on a December date. */
const evening = (day: number) => new Date(Date.UTC(2026, 11, day, 15, 30));
const date = (day: number) => `2026-12-${day}`;

async function setup() {
  return seedGoal(test.db, { startDate: date(14) });
}

/** Answers all four questions; `good` of them well. */
async function answerAll(goalId: string, ids: string[], day: number, good: number, now = evening(day)) {
  let last;
  for (const [i, id] of ids.entries()) last = await saveAnswer(test.db, goalId, date(day), id, i < good, now);
  return last;
}

const days = () => test.db.select().from(goalDays).orderBy(asc(goalDays.date));

describe('saveAnswer', () => {
  it('keeps one answer per question, and the latest tap wins (CHK-03)', async () => {
    const { goalId, questionIds } = await setup();
    const id = questionIds[0] as string;
    await saveAnswer(test.db, goalId, date(14), id, true, evening(14));
    await saveAnswer(test.db, goalId, date(14), id, false, evening(14));
    expect(await test.db.select().from(answers)).toMatchObject([{ value: false }]);
    expect(await test.db.select().from(checkIns)).toMatchObject([
      { openedAt: evening(14), answeredAt: null },
    ]);
  });

  it('keeps every answer when left halfway, and the day is not yet answered (CHK-03)', async () => {
    const { goalId, questionIds } = await setup();
    await saveAnswer(test.db, goalId, date(14), questionIds[0] as string, true, evening(14));
    const first = await saveAnswer(test.db, goalId, date(14), questionIds[0] as string, true, evening(14));
    expect(first).toMatchObject({ day: { good: 1, due: 4 } });
    const second = await saveAnswer(test.db, goalId, date(14), questionIds[1] as string, false, evening(14));
    expect(second).toMatchObject({ kind: 'saved', day: { good: 1, due: 4, dayIsAnswered: false } });
    const state = await getCheckInState(test.db, date(14), evening(14));
    expect(state.goals[0]?.answers).toEqual({ [questionIds[0]!]: true, [questionIds[1]!]: false });
    expect(state.goals[0]?.result).toBeNull();
  });

  it('scores the day as soon as every due question has an answer (CHK-07)', async () => {
    const { goalId, questionIds } = await setup();
    const result = await answerAll(goalId, questionIds, 14, 3);
    expect(result).toEqual({
      kind: 'saved',
      day: {
        good: 3,
        due: 4,
        status: 'on_track',
        previousStatus: 'on_track',
        dayIsAnswered: true,
        minimumQuestion: 'Question 1',
      },
    });
    expect((await test.db.select().from(checkIns))[0]?.answeredAt).toEqual(evening(14));
    expect(await days()).toMatchObject([{ date: date(14), outcome: 'scored', goodCount: 3 }]);
  });

  it('recalculates scores and status from a changed date forward (STA-04)', async () => {
    const { goalId, questionIds } = await setup();
    for (const day of [14, 15, 16]) await answerAll(goalId, questionIds, day, 4);
    // Yesterday can still be changed until the evening time today.
    const changed = await saveAnswer(test.db, goalId, date(15), questionIds[0] as string, false, evening(16));
    expect(changed).toMatchObject({ kind: 'saved', day: { good: 3, due: 4 } });
    expect((await days()).map((d) => d.goodCount)).toEqual([4, 3, 4]);

    for (const id of questionIds) await saveAnswer(test.db, goalId, date(15), id, false, evening(16));
    for (const id of questionIds) await saveAnswer(test.db, goalId, date(16), id, false, evening(16));
    expect((await days()).map((d) => d.status)).toEqual(['on_track', 'on_track', 'slipping']);
    const state = await getCheckInState(test.db, date(16), evening(16));
    expect(state.goals[0]?.result).toMatchObject({ status: 'slipping', previousStatus: 'on_track' });
  });

  it('refuses a new or changed answer once the day has closed (CHK-04)', async () => {
    const { goalId, questionIds } = await setup();
    await saveAnswer(test.db, goalId, date(14), questionIds[0] as string, true, evening(14));
    const closed = new Date('2026-12-15T17:30:00Z'); // 11 PM on the 15th
    for (const [id, value] of [[questionIds[0], false], [questionIds[1], true]] as const) {
      expect(await saveAnswer(test.db, goalId, date(14), id as string, value, closed)).toEqual({
        kind: 'closed',
      });
    }
    expect(await test.db.select().from(answers)).toMatchObject([{ value: true }]);
    await closeDueDays(test.db, closed, owner);
    expect((await days())[0]).toMatchObject({ outcome: 'scored', goodCount: 1, dueCount: 4 });
  });

  it('refuses a future date, and a goal or question not due that day', async () => {
    const { goalId, questionIds } = await setup();
    const id = questionIds[0] as string;
    const none = '00000000-0000-0000-0000-000000000000';
    expect((await saveAnswer(test.db, goalId, date(15), id, true, evening(14))).kind).toBe('closed');
    expect((await saveAnswer(test.db, goalId, date(13), id, true, evening(13))).kind).toBe('not_found');
    expect((await saveAnswer(test.db, none, date(14), id, true, evening(14))).kind).toBe('not_found');
    expect((await saveAnswer(test.db, goalId, date(14), none, true, evening(14))).kind).toBe('not_found');
    await test.db.update(goals).set({ state: 'archived' }).where(eq(goals.id, goalId));
    expect((await saveAnswer(test.db, goalId, date(14), id, true, evening(14))).kind).toBe('not_found');
    expect(await test.db.select().from(answers)).toEqual([]);
  });
});

describe('getCheckInState', () => {
  it('lists the goals due that day, with only their due questions (CHK-01, CHK-11)', async () => {
    await seedGoal(test.db, {
      startDate: date(14),
      // 18 December 2026 is a Friday.
      questions: [{ isMinimum: true }, { weekdays: ['mon'] }],
    });
    await seedGoal(test.db, { title: 'Weekends', startDate: date(14), activeDays: ['sat', 'sun'] });
    const friday = await getCheckInState(test.db, date(18), evening(18));
    expect(friday.open).toBe(true);
    expect(friday.goals.map((g) => [g.title, g.questions.length])).toEqual([['Read six books', 1]]);
    expect((await getCheckInState(test.db, date(13), evening(14))).goals).toEqual([]);
  });
});

describe('only the answer write creates answers (Constitution II)', () => {
  it('has no other insert into answers in the source', () => {
    const root = fileURLToPath(new URL('../../..', import.meta.url));
    const found = ['apps', 'packages'].flatMap((top) =>
      readdirSync(join(root, top), { recursive: true, encoding: 'utf8' })
        .filter((f) => /\.(ts|tsx|mjs)$/.test(f))
        .filter((f) => !/node_modules|dist|\.next|testing|tests|\.test\.|\.spec\./.test(f))
        .filter((f) => /insert\(answers\)|INSERT INTO answers/i.test(readFileSync(join(root, top, f), 'utf8')))
        .map((f) => `${top}/${f}`),
    );
    expect(found).toEqual(['packages/db/src/answers.ts']);
  });
});
