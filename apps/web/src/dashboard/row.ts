import {
  dayNumber,
  dotWindow,
  type Dot,
  type DayResult,
  type Status,
  type Weekday,
} from '@goal-tracker/core';
import type { GoalWithDays } from '@goal-tracker/db';

export type TimeText =
  | { kind: 'day'; day: number; of: number }
  | { kind: 'starts'; date: string }
  | { kind: 'finished'; date: string };

export interface DashboardRow {
  id: string;
  title: string;
  status: Status;
  /** Null shows "New" (STA-06). */
  daysInStatus: number | null;
  timeText: TimeText;
  dots: Dot[];
  /** Slipping or off track, and still running (DSH-06). */
  wayBack: boolean;
}

/** Builds one dashboard row from a goal's stored days (DSH-02, DSH-03, DSH-04, DSH-06, DSH-08). */
export function buildRow({ goal, days }: GoalWithDays, today: string): DashboardRow {
  const results: DayResult[] = days.map((d) => ({
    date: d.date,
    outcome: d.outcome,
    good: d.goodCount,
    due: d.dueCount,
    leftOut: d.leftOut,
    status: d.status,
    daysInStatus: d.daysInStatus,
  }));
  const latest = results.filter((r) => r.date <= today).at(-1);
  const status = latest?.status ?? 'on_track';

  const timeText: TimeText =
    goal.startDate > today
      ? { kind: 'starts', date: goal.startDate }
      : goal.endDate < today
        ? { kind: 'finished', date: goal.endDate }
        : { kind: 'day', ...dayNumber(goal.startDate, goal.endDate, today) };

  return {
    id: goal.id,
    title: goal.title,
    status,
    daysInStatus: latest?.daysInStatus ?? null,
    timeText,
    dots: dotWindow(
      today,
      { trackingStart: goal.trackingStart, endDate: goal.endDate, activeDays: goal.activeDays as Weekday[] },
      results,
    ),
    wayBack: status !== 'on_track' && timeText.kind !== 'finished',
  };
}
