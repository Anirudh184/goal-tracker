import { describe, expect, it } from 'vitest';
import { computeStatus } from './status.js';
import { closedDays } from './testing/days.js';
import { dotWindow, dueQuestions, scheduledDays, weekdayOf, type QuestionRow } from './days.js';

const question = (over: Partial<QuestionRow> = {}): QuestionRow => ({
  id: 'q1',
  position: 1,
  isMinimum: true,
  weekdays: null,
  activeFrom: '2026-12-01',
  activeTo: null,
  ...over,
});

describe('weekdayOf', () => {
  it('names the weekday of a calendar date', () => {
    expect(weekdayOf('2026-12-18')).toBe('fri');
    expect(weekdayOf('2026-12-20')).toBe('sun');
  });
});

describe('dueQuestions', () => {
  it('has a question with no weekdays due every day it is active', () => {
    expect(dueQuestions([question()], '2026-12-18')).toHaveLength(1);
  });

  it('has a weekday question due only on its weekdays', () => {
    const q = question({ id: 'q2', isMinimum: false, weekdays: ['mon', 'wed', 'fri'] });
    expect(dueQuestions([q], '2026-12-18')).toHaveLength(1); // Friday
    expect(dueQuestions([q], '2026-12-19')).toHaveLength(0); // Saturday
  });

  it('respects when a question applied from and to', () => {
    const q = question({ activeFrom: '2026-12-10', activeTo: '2026-12-15' });
    expect(dueQuestions([q], '2026-12-09')).toHaveLength(0);
    expect(dueQuestions([q], '2026-12-10')).toHaveLength(1);
    expect(dueQuestions([q], '2026-12-15')).toHaveLength(1);
    expect(dueQuestions([q], '2026-12-16')).toHaveLength(0);
  });

  it('keeps questions in order of position', () => {
    const a = question({ id: 'a', position: 2 });
    const b = question({ id: 'b', position: 1, isMinimum: false });
    expect(dueQuestions([a, b], '2026-12-18').map((x) => x.id)).toEqual(['b', 'a']);
  });
});

describe('scheduledDays (Terms: scheduled day)', () => {
  it('includes both ends and only the active weekdays', () => {
    // 2026-12-14 is a Monday.
    expect(scheduledDays('2026-12-14', '2026-12-20', ['mon', 'wed', 'fri'])).toEqual([
      '2026-12-14',
      '2026-12-16',
      '2026-12-18',
    ]);
  });

  it('is empty when the end is before the start', () => {
    expect(scheduledDays('2026-12-20', '2026-12-14', ['mon'])).toEqual([]);
  });

  it('includes a single-day range on an active weekday', () => {
    expect(scheduledDays('2026-12-18', '2026-12-18', ['fri'])).toEqual(['2026-12-18']);
  });
});

describe('days that are not scheduled (STA-05)', () => {
  it('neither help nor interrupt a run: only scheduled days reach the status function', () => {
    const days = scheduledDays('2026-12-14', '2026-12-20', ['mon', 'wed', 'fri']);
    expect(days).toHaveLength(3);
    // Three scheduled days, three scores: the gaps between them do not appear in the input at all.
    const result = computeStatus(closedDays([[0, 4], [0, 4], [0, 4]]));
    expect(result).toHaveLength(days.length);
  });
});

describe('dotWindow (DSH-03)', () => {
  const schedule = { trackingStart: '2026-12-10', endDate: '2027-03-10', activeDays: ['mon', 'tue', 'wed', 'thu', 'fri'] as const };

  it('covers the last 14 calendar days ending today, oldest first', () => {
    const dots = dotWindow('2026-12-18', { ...schedule, activeDays: [...schedule.activeDays] }, []);
    expect(dots).toHaveLength(14);
    expect(dots[0]?.date).toBe('2026-12-05');
    expect(dots[13]?.date).toBe('2026-12-18');
  });

  it('shows days before tracking start and on inactive weekdays as not scheduled', () => {
    const dots = dotWindow('2026-12-18', { ...schedule, activeDays: [...schedule.activeDays] }, []);
    expect(dots.find((d) => d.date === '2026-12-09')?.kind).toBe('not_scheduled'); // before tracking start
    expect(dots.find((d) => d.date === '2026-12-12')?.kind).toBe('not_scheduled'); // Saturday
  });

  it('shows all five kinds', () => {
    const results = [
      { date: '2026-12-10', outcome: 'scored', good: 3, due: 4, leftOut: false, status: 'on_track', daysInStatus: 1 },
      { date: '2026-12-11', outcome: 'scored', good: 1, due: 4, leftOut: false, status: 'on_track', daysInStatus: 2 },
      { date: '2026-12-14', outcome: 'not_answered', good: null, due: 4, leftOut: true, status: 'on_track', daysInStatus: 3 },
      { date: '2026-12-17', outcome: 'scored', good: 4, due: 4, leftOut: false, status: 'on_track', daysInStatus: 4 },
      { date: '2026-12-18', outcome: 'open', good: null, due: 4, leftOut: false, status: 'on_track', daysInStatus: 4 },
    ] as const;
    const dots = dotWindow('2026-12-18', { ...schedule, activeDays: [...schedule.activeDays] }, [...results]);
    const kind = (date: string) => dots.find((d) => d.date === date)?.kind;
    expect(kind('2026-12-10')).toBe('good');
    expect(kind('2026-12-11')).toBe('not_good');
    expect(kind('2026-12-14')).toBe('not_answered');
    expect(kind('2026-12-18')).toBe('still_open');
    expect(kind('2026-12-12')).toBe('not_scheduled');
  });

  it('shows an open day that is already an answered day as good or not good', () => {
    const results = [
      { date: '2026-12-18', outcome: 'scored', good: 4, due: 4, leftOut: false, status: 'on_track', daysInStatus: 1 },
    ] as const;
    const dots = dotWindow('2026-12-18', { ...schedule, activeDays: [...schedule.activeDays] }, [...results]);
    expect(dots[13]?.kind).toBe('good');
  });
});
