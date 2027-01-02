import { parseGoal, type NormalisedGoal } from '@goal-tracker/goal-format';
import { eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import {
  archiveGoal,
  countActiveGoals,
  findDuplicateTitle,
  getGoal,
  listActiveGoals,
  listCurrentQuestions,
  saveGoal,
} from './goals.js';
import { actions, goalDays, goalImports, goals, questions } from './schema.js';
import { connectTestDb } from './testing/db.js';

const test = connectTestDb();
beforeEach(() => test.reset());
afterAll(() => test.close());

/** 18 December 2026, 3 PM in Asia/Kolkata. */
const afternoon = new Date('2026-12-18T09:30:00Z');
/** 18 December 2026, 11:30 PM in Asia/Kolkata. */
const night = new Date('2026-12-18T18:00:00Z');

function goal(extra: object = {}): NormalisedGoal {
  const result = parseGoal(
    {
      version: 1,
      title: 'Read six books',
      questions: [{ text: 'A?' }, { text: 'B?', good_answer: 'no', weekdays: ['mon'] }],
      actions: [{ text: 'One page', minutes: 10 }],
      ...extra,
    },
    { today: '2026-12-18' },
  );
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.goal;
}
const save = (extra: object = {}, now = afternoon) =>
  saveGoal(test.db, { goal: goal(extra), rawJson: '{"raw": "text"}', source: 'file', now });

describe('saveGoal (GOAL-01)', () => {
  it('stores the goal, its questions, actions, raw text and source', async () => {
    const id = await save({ target: { unit: 'books', start: 0, goal: 6 } });
    const [row] = await test.db.select().from(goals).where(eq(goals.id, id));
    expect(row).toMatchObject({
      title: 'Read six books',
      startDate: '2026-12-18',
      endDate: '2027-03-18',
      trackingStart: '2026-12-18',
      targetUnit: 'books',
      targetStart: '0',
      targetGoal: '6',
      state: 'active',
    });
    const asked = await test.db.select().from(questions).orderBy(questions.position);
    expect(asked.map((q) => [q.text, q.goodAnswer, q.isMinimum, q.weekdays, q.activeFrom])).toEqual([
      ['A?', 'yes', true, null, '2026-12-18'],
      ['B?', 'no', false, ['mon'], '2026-12-18'],
    ]);
    expect(await test.db.select().from(actions)).toMatchObject([{ text: 'One page', minutes: 10 }]);
    expect(await test.db.select().from(goalImports)).toMatchObject([
      { goalId: id, source: 'file', rawJson: '{"raw": "text"}' },
    ]);
  });

  it('starts tracking the next day when added after the evening time', async () => {
    const id = await save({}, night);
    expect((await getGoal(test.db, id))?.trackingStart).toBe('2026-12-19');
  });

  it('starts tracking on the day added for a goal that started earlier', async () => {
    const id = await save({ start_date: '2026-12-01' });
    expect((await getGoal(test.db, id))?.trackingStart).toBe('2026-12-18');
  });

  it('creates the goal_days row for today', async () => {
    await save();
    expect(await test.db.select().from(goalDays)).toMatchObject([
      { date: '2026-12-18', outcome: 'open' },
    ]);
  });

  it('keeps goals in the order they were added', async () => {
    await save({ title: 'First' });
    await save({ title: 'Second' });
    await save({ title: 'Third' });
    expect((await listActiveGoals(test.db)).map((g) => g.title)).toEqual(['First', 'Second', 'Third']);
  });
});

describe('duplicate titles and the active count (GOAL-06, GOAL-07)', () => {
  it('finds a title among active goals, ignoring case and outer spaces', async () => {
    const id = await save();
    expect(await findDuplicateTitle(test.db, ' read SIX books ')).toBe(id);
    expect(await findDuplicateTitle(test.db, 'Read seven books')).toBeNull();
    await archiveGoal(test.db, id);
    expect(await findDuplicateTitle(test.db, 'Read six books')).toBeNull();
  });

  it('counts active goals only', async () => {
    const id = await save({ title: 'a' });
    for (const title of ['b', 'c', 'd']) await save({ title });
    expect(await countActiveGoals(test.db)).toBe(4);
    await archiveGoal(test.db, id);
    expect(await countActiveGoals(test.db)).toBe(3);
  });
});

describe('archiveGoal (GOAL-08)', () => {
  it('archives once, keeps the history, and refuses a second time', async () => {
    const id = await save();
    expect(await archiveGoal(test.db, id)).toBe('archived');
    expect((await getGoal(test.db, id))?.state).toBe('archived');
    expect(await archiveGoal(test.db, id)).toBe('already_archived');
    expect((await getGoal(test.db, id))?.state).toBe('archived');
    expect((await test.db.select().from(questions)).length).toBe(2);
    expect((await test.db.select().from(goalDays)).length).toBe(1);
    expect(await listActiveGoals(test.db)).toEqual([]);
  });

  it('says when there is no such goal', async () => {
    const none = '00000000-0000-0000-0000-000000000000';
    expect(await archiveGoal(test.db, none)).toBe('not_found');
    expect(await getGoal(test.db, none)).toBeNull();
  });
});

// FR-013: the goal page lists the questions a goal asks now.
describe('listCurrentQuestions', () => {
  it('returns the questions in order with their good answer, minimum and weekdays', async () => {
    const id = await save();
    expect(await listCurrentQuestions(test.db, id)).toEqual([
      { text: 'A?', goodAnswer: 'yes', isMinimum: true, weekdays: null },
      { text: 'B?', goodAnswer: 'no', isMinimum: false, weekdays: ['mon'] },
    ]);
  });

  it('leaves out a question that has been closed', async () => {
    const id = await save();
    await test.db.update(questions).set({ activeTo: '2026-12-20' }).where(eq(questions.text, 'B?'));
    expect((await listCurrentQuestions(test.db, id)).map((q) => q.text)).toEqual(['A?']);
  });

  it('is empty for a goal that does not exist or an id that is not one', async () => {
    expect(await listCurrentQuestions(test.db, '00000000-0000-0000-0000-000000000000')).toEqual([]);
    expect(await listCurrentQuestions(test.db, 'nope')).toEqual([]);
  });
});
