import { isGoodDay } from '@goal-tracker/core';
import type { DayScore } from '@goal-tracker/db';
import { smallStep, type Status } from './resultLine';

export interface DayView {
  score: { good: number; due: number };
  status: Status;
  previousStatus: Status;
  statusChanged: boolean;
  dayIsAnswered: boolean;
  nextStep: string | null;
}

export function dayView(day: DayScore): DayView {
  const notGood = day.dayIsAnswered && !isGoodDay(day.good, day.due);
  return {
    score: { good: day.good, due: day.due },
    status: day.status,
    previousStatus: day.previousStatus,
    statusChanged: day.status !== day.previousStatus,
    dayIsAnswered: day.dayIsAnswered,
    nextStep: notGood ? smallStep(day.minimumQuestion) : null,
  };
}
