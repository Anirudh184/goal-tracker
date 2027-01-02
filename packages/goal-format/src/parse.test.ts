import { describe, expect, it } from 'vitest';
import { parseGoal } from './parse.js';

const today = '2026-12-18';
const question = { text: 'Did you read?' };
const base = { version: 1, title: 'Read six books', questions: [question] };

const ok = (input: unknown) => {
  const result = parseGoal(input, { today });
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result;
};
const goal = (extra: object = {}) => ok({ ...base, ...extra }).goal;
const errors = (input: unknown) => {
  const result = parseGoal(input, { today });
  if (result.ok) throw new Error('expected errors');
  return result.errors;
};
const fields = (extra: object) => errors({ ...base, ...extra }).map((e) => e.field);
const long = (n: number) => 'x'.repeat(n);
const questions = (...items: object[]) => ({ questions: items });

describe('defaults (GOAL-05)', () => {
  it('fills in every field of a minimal goal', () => {
    expect(goal()).toEqual({
      title: 'Read six books',
      why: '',
      identity: '',
      obstaclePlan: '',
      startDate: '2026-12-18',
      endDate: '2027-03-18',
      activeDays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
      target: null,
      questions: [{ text: 'Did you read?', goodAnswer: 'yes', weekdays: null, isMinimum: true }],
      actions: [],
    });
  });

  it('defaults the end date from today for a start date in the past', () => {
    expect(goal({ start_date: '2026-09-01' }).endDate).toBe('2027-03-18');
  });

  it('defaults the end date from a future start date', () => {
    expect(goal({ start_date: '2027-01-31' }).endDate).toBe('2027-04-30');
  });

  it('keeps every given value, trimmed', () => {
    const full = goal({
      title: '  Read  ',
      why: ' because ',
      identity: ' a reader ',
      obstacle_plan: ' one page ',
      start_date: '2027-01-04',
      end_date: '2027-02-01',
      active_days: ['fri', 'mon', 'wed'],
      target: { unit: ' books ', start: 0, goal: 6 },
      questions: [
        { text: ' A? ', good_answer: 'no' },
        { text: 'B?', weekdays: ['wed', 'mon', 'wed'] },
      ],
      actions: [{ text: ' Read a page ', minutes: 10 }],
    });
    expect(full).toEqual({
      title: 'Read',
      why: 'because',
      identity: 'a reader',
      obstaclePlan: 'one page',
      startDate: '2027-01-04',
      endDate: '2027-02-01',
      activeDays: ['mon', 'wed', 'fri'],
      target: { unit: 'books', start: 0, goal: 6 },
      questions: [
        { text: 'A?', goodAnswer: 'no', weekdays: null, isMinimum: true },
        { text: 'B?', goodAnswer: 'yes', weekdays: ['mon', 'wed'], isMinimum: false },
      ],
      actions: [{ text: 'Read a page', minutes: 10 }],
    });
  });
});

describe('minimum question', () => {
  it('is the first question without weekdays', () => {
    const marked = goal(questions({ text: 'a', weekdays: ['mon'] }, { text: 'b' }, { text: 'c' }));
    expect(marked.questions.map((q) => q.isMinimum)).toEqual([false, true, false]);
  });

  it('is the one marked', () => {
    const marked = goal(questions({ text: 'a' }, { text: 'b', minimum: true }));
    expect(marked.questions.map((q) => q.isMinimum)).toEqual([false, true]);
  });

  it('allows one only, and not on a question with weekdays', () => {
    expect(fields(questions({ text: 'a', minimum: true }, { text: 'b', minimum: true }))).toEqual([
      'questions #2 › minimum',
    ]);
    expect(fields(questions({ text: 'a', minimum: true, weekdays: ['mon'] }, { text: 'b' }))).toEqual([
      'questions #1 › minimum',
    ]);
  });

  it('cannot exist when every question has weekdays', () => {
    expect(fields(questions({ text: 'a', weekdays: ['mon'] }))).toEqual(['questions']);
  });
});

describe('every field rule (GOAL-03)', () => {
  it.each([
    ['version is missing', { version: undefined }, 'version'],
    ['version is not 1', { version: 2 }, 'version'],
    ['title is missing', { title: undefined }, 'title'],
    ['title is only spaces', { title: '   ' }, 'title'],
    ['title is too long', { title: long(81) }, 'title'],
    ['why is too long', { why: long(301) }, 'why'],
    ['identity is too long', { identity: long(301) }, 'identity'],
    ['obstacle_plan is too long', { obstacle_plan: long(301) }, 'obstacle_plan'],
    ['why is not text', { why: 3 }, 'why'],
    ['start_date is not a date', { start_date: '18/12/2026' }, 'start_date'],
    ['start_date is not a real day', { start_date: '2027-02-29' }, 'start_date'],
    ['end_date is not a date', { end_date: 'soon' }, 'end_date'],
    ['end_date equals the start date', { start_date: '2027-01-01', end_date: '2027-01-01' }, 'end_date'],
    ['end_date is before today', { start_date: '2026-09-01', end_date: '2026-12-17' }, 'end_date'],
    ['active_days is empty', { active_days: [] }, 'active_days'],
    ['active_days repeats', { active_days: ['mon', 'mon'] }, 'active_days'],
    ['active_days has another word', { active_days: ['monday'] }, 'active_days #1'],
    ['target unit is empty', { target: { unit: ' ', start: 0, goal: 1 } }, 'target › unit'],
    ['target unit is too long', { target: { unit: long(21), start: 0, goal: 1 } }, 'target › unit'],
    ['target start is missing', { target: { unit: 'a', goal: 1 } }, 'target › start'],
    ['target goal is not a number', { target: { unit: 'a', start: 0, goal: '1' } }, 'target › goal'],
    ['target does not change', { target: { unit: 'a', start: 2, goal: 2 } }, 'target › goal'],
    ['questions is missing', { questions: undefined }, 'questions'],
    ['questions is empty', { questions: [] }, 'questions'],
    ['questions has eight', { questions: Array(8).fill(question) }, 'questions'],
    ['question text is spaces', questions({ text: '   ' }), 'questions #1 › text'],
    ['question text is too long', questions({ text: long(201) }), 'questions #1 › text'],
    ['good_answer is another word', questions({ text: 'a', good_answer: 'maybe' }), 'questions #1 › good_answer'],
    ['weekdays is empty', questions({ text: 'a' }, { text: 'b', weekdays: [] }), 'questions #2 › weekdays'],
    ['minimum is not true or false', questions({ text: 'a', minimum: 'yes' }), 'questions #1 › minimum'],
    ['actions has 31', { actions: Array(31).fill({ text: 'a', minutes: 10 }) }, 'actions'],
    ['action text is empty', { actions: [{ text: '', minutes: 10 }] }, 'actions #1 › text'],
    ['action minutes is 15', { actions: [{ text: 'a', minutes: 15 }] }, 'actions #1 › minutes'],
    ['action minutes is missing', { actions: [{ text: 'a' }] }, 'actions #1 › minutes'],
  ])('refuses when %s', (_name, extra, field) => {
    expect(fields(extra)).toEqual([field]);
  });

  it('accepts values at their limits', () => {
    goal({
      title: long(80),
      why: long(300),
      identity: long(300),
      obstacle_plan: long(300),
      target: { unit: long(20), start: 5, goal: -1 },
      questions: Array(7).fill({ text: long(200) }),
      actions: Array(30).fill({ text: long(200), minutes: 60 }),
      end_date: '2026-12-19',
    });
  });

  it('keeps weekdays within active_days', () => {
    expect(
      errors({ ...base, active_days: ['mon'], questions: [question, { text: 'b', weekdays: ['tue'] }] }),
    ).toEqual([
      { field: 'questions #2 › weekdays', message: "includes tue, which is not one of the goal's active days." },
    ]);
  });

  it('shows every error together, naming each field', () => {
    expect(errors({ version: 1, start_date: 'yesterday', questions: [question] })).toEqual([
      { field: 'title', message: 'is missing.' },
      { field: 'start_date', message: 'must be a real date written as YYYY-MM-DD.' },
    ]);
  });

  it('shows rule errors together with shape errors', () => {
    expect(
      errors({ version: 1, end_date: '2020-01-01', questions: [{ text: 'a', weekdays: ['mon'] }] }).map(
        (e) => e.field,
      ),
    ).toEqual(['title', 'end_date', 'questions']);
  });

  it('refuses something that is not an object', () => {
    expect(errors([base])).toEqual([{ field: 'goal', message: 'must be a JSON object.' }]);
    expect(errors(null).length).toBe(1);
  });
});

describe('unknown fields (GOAL-04)', () => {
  it('are ignored and listed as warnings, at any depth', () => {
    const result = ok({
      ...base,
      colour: 'red',
      target: { unit: 'a', start: 0, goal: 1, by: 'me' },
      questions: [{ text: 'a', hint: 'x' }],
      actions: [{ text: 'b', minutes: 10, when: 'now' }],
    });
    expect(result.warnings).toEqual([
      'colour is not a field, so it is ignored.',
      'target › by is not a field, so it is ignored.',
      'questions #1 › hint is not a field, so it is ignored.',
      'actions #1 › when is not a field, so it is ignored.',
    ]);
    expect(result.goal).not.toHaveProperty('colour');
  });

  it('does not warn about id, which exported goals carry', () => {
    expect(ok({ ...base, id: 'abc' }).warnings).toEqual([]);
  });

  it('are listed alongside errors', () => {
    const result = parseGoal({ ...base, title: '', colour: 'red' }, { today });
    expect(result.warnings).toEqual(['colour is not a field, so it is ignored.']);
  });
});

// FR-011: the preview marks every value that was filled in (GOAL-05).
describe('defaulted', () => {
  it('is empty when every defaultable field is given', () => {
    const result = ok({
      ...base,
      why: 'a',
      identity: 'b',
      obstacle_plan: 'c',
      start_date: '2026-12-20',
      end_date: '2027-03-01',
      active_days: ['mon'],
    });
    expect(result.defaulted).toEqual([]);
  });

  it('lists every filled-in field of a minimal goal, in a fixed order', () => {
    expect(ok(base).defaulted).toEqual([
      'start_date',
      'end_date',
      'active_days',
      'why',
      'identity',
      'obstacle_plan',
    ]);
  });

  it('lists only the fields that were left out', () => {
    expect(ok({ ...base, why: 'a', end_date: '2027-03-01' }).defaulted).toEqual([
      'start_date',
      'active_days',
      'identity',
      'obstacle_plan',
    ]);
  });

  it('counts a text that is only spaces as left out', () => {
    expect(ok({ ...base, why: '   ', identity: 'b', obstacle_plan: 'c', start_date: '2026-12-20', end_date: '2027-03-01', active_days: ['mon'] }).defaulted).toEqual(['why']);
  });
});
