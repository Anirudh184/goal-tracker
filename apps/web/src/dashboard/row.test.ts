import type { GoalWithDays } from '@goal-tracker/db';
import { describe, expect, it } from 'vitest';
import { buildRow } from './row';

const day = (date: string, extra: Partial<GoalWithDays['days'][number]> = {}) => ({
  goalId: 'g',
  date,
  outcome: 'scored' as const,
  goodCount: 4,
  dueCount: 4,
  leftOut: false,
  status: 'on_track' as const,
  daysInStatus: 1,
  ...extra,
});

const goal = (days: GoalWithDays['days'], extra: Partial<GoalWithDays['goal']> = {}): GoalWithDays => ({
  goal: {
    id: 'g',
    title: 'Read',
    startDate: '2026-12-01',
    endDate: '2027-03-18',
    trackingStart: '2026-12-01',
    activeDays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
    ...extra,
  } as GoalWithDays['goal'],
  days,
});

// DSH-02, DSH-04, DSH-06, DSH-08, STA-06
describe('buildRow', () => {
  it('uses the status and days in status of the latest day', () => {
    const row = buildRow(goal([day('2026-12-17', { daysInStatus: 3 }), day('2026-12-18', { status: 'slipping', daysInStatus: 1 })]), '2026-12-18');
    expect(row).toMatchObject({ status: 'slipping', daysInStatus: 1, wayBack: true });
  });

  it('is on track and New when no day has been scored or closed', () => {
    const row = buildRow(goal([day('2026-12-18', { outcome: 'open', goodCount: null, daysInStatus: null })]), '2026-12-18');
    expect(row).toMatchObject({ status: 'on_track', daysInStatus: null, wayBack: false });
    expect(buildRow(goal([]), '2026-12-18')).toMatchObject({ status: 'on_track', daysInStatus: null });
  });

  it('counts "Day 24 of 91" from the start date with both ends included', () => {
    const row = buildRow(goal([], { startDate: '2026-12-18', endDate: '2027-03-18' }), '2026-12-18');
    expect(row.timeText).toEqual({ kind: 'day', day: 1, of: 91 });
    expect(buildRow(goal([], { startDate: '2026-11-25', endDate: '2027-02-23' }), '2026-12-18').timeText).toEqual({
      kind: 'day',
      day: 24,
      of: 91,
    });
  });

  it('says "Starts on" before the start date and "Finished on" after the end date', () => {
    expect(buildRow(goal([], { startDate: '2027-01-04', trackingStart: '2027-01-04' }), '2026-12-18').timeText).toEqual({
      kind: 'starts',
      date: '2027-01-04',
    });
    expect(buildRow(goal([]), '2027-03-19').timeText).toEqual({ kind: 'finished', date: '2027-03-18' });
    expect(buildRow(goal([]), '2027-03-18').timeText.kind).toBe('day'); // the end date itself is still a day
  });

  it('leaves out the way back for a finished goal and for an on-track one', () => {
    const slipping = [day('2027-03-18', { status: 'slipping' })];
    expect(buildRow(goal(slipping), '2027-03-18').wayBack).toBe(true);
    expect(buildRow(goal(slipping), '2027-03-19').wayBack).toBe(false);
    expect(buildRow(goal([day('2026-12-18')]), '2026-12-18').wayBack).toBe(false);
  });

  it('builds 14 dots ending today from the goal days', () => {
    const row = buildRow(goal([day('2026-12-17', { goodCount: 1 }), day('2026-12-18', { outcome: 'open', goodCount: null })]), '2026-12-18');
    expect(row.dots).toHaveLength(14);
    expect(row.dots.at(-2)).toEqual({ date: '2026-12-17', kind: 'not_good' });
    expect(row.dots.at(-1)).toEqual({ date: '2026-12-18', kind: 'still_open' });
  });
});
