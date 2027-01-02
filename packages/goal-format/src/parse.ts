/**
 * Checks a goal and fills in its defaults (GOAL-03, GOAL-04, GOAL-05). Every error is
 * collected, so they can be shown together. `today` is the owner's calendar date.
 */
import { defaultEndDate } from '@goal-tracker/core';
import type { z } from 'zod';
import type { FormatError } from './extract.js';
import { messages } from './messages.js';
import {
  actionSchema,
  dateSchema,
  goalSchema,
  questionSchema,
  targetSchema,
  WEEKDAYS,
  weekdaysSchema,
} from './schema.js';

export type Weekday = (typeof WEEKDAYS)[number];

export interface NormalisedGoal {
  title: string;
  why: string;
  identity: string;
  obstaclePlan: string;
  startDate: string;
  endDate: string;
  activeDays: Weekday[];
  target: { unit: string; start: number; goal: number } | null;
  questions: {
    text: string;
    goodAnswer: 'yes' | 'no';
    weekdays: Weekday[] | null;
    isMinimum: boolean;
  }[];
  actions: { text: string; minutes: 10 | 30 | 60 }[];
}

/** A value the goal did not give, so the app filled it in (GOAL-05). */
export type DefaultedField =
  | 'start_date'
  | 'end_date'
  | 'active_days'
  | 'why'
  | 'identity'
  | 'obstacle_plan';

export type ParseResult =
  | { ok: true; goal: NormalisedGoal; warnings: string[]; defaulted: DefaultedField[] }
  | { ok: false; errors: FormatError[]; warnings: string[] };

type Path = readonly PropertyKey[];
type Raw = Record<string, unknown>;

const isObject = (value: unknown): value is Raw =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** `questions #2 › text`: list items are numbered from 1. */
function fieldName(path: Path): string {
  let name = '';
  for (const part of path) {
    if (typeof part === 'number') name += ` #${part + 1}`;
    else name += name ? ` › ${String(part)}` : String(part);
  }
  return name || 'goal';
}

const error = (path: Path, message: string): FormatError => ({ field: fieldName(path), message });

const TYPE_MESSAGES: Record<string, string> = {
  string: messages.notText,
  number: messages.notNumber,
  boolean: messages.notBoolean,
  array: messages.notList,
  object: messages.notGroup,
};

function shapeMessage(issue: z.core.$ZodIssue): string {
  if (issue.input === undefined) return messages.missing;
  switch (issue.code) {
    case 'invalid_type':
      return TYPE_MESSAGES[issue.expected] ?? messages.invalid;
    case 'too_small':
      return issue.origin === 'string' ? messages.empty : messages.tooFew(Number(issue.minimum));
    case 'too_big':
      return issue.origin === 'string'
        ? messages.tooLong(Number(issue.maximum))
        : messages.tooMany(Number(issue.maximum));
    case 'invalid_value':
      return messages.oneOf(issue.values.join(', '));
    case 'invalid_format':
      return issue.format === 'date' ? messages.notDate : messages.invalid;
    case 'custom':
      return issue.params?.rule === 'repeatedDay' ? messages.repeatedDay : messages.invalid;
    default:
      return messages.invalid;
  }
}

/** The rules across fields. Each is checked only when the values it needs are themselves valid. */
function ruleErrors(raw: Raw, today: string): FormatError[] {
  const errors: FormatError[] = [];
  const asDate = (value: unknown) => dateSchema.safeParse(value).data;

  const start = raw.start_date === undefined ? today : asDate(raw.start_date);
  const end = asDate(raw.end_date);
  if (end && end < today) errors.push(error(['end_date'], messages.endBeforeToday));
  else if (end && start && end <= start) errors.push(error(['end_date'], messages.endNotAfterStart));

  const target = targetSchema.safeParse(raw.target).data;
  if (target && target.start === target.goal) {
    errors.push(error(['target', 'goal'], messages.sameTarget));
  }

  const activeDays: readonly string[] | undefined =
    raw.active_days === undefined ? WEEKDAYS : weekdaysSchema.safeParse(raw.active_days).data;
  const list = Array.isArray(raw.questions) ? raw.questions : [];
  let marked = 0;
  list.forEach((item: unknown, i) => {
    if (!isObject(item)) return;
    const weekdays = weekdaysSchema.safeParse(item.weekdays).data;
    const outside = activeDays && weekdays?.filter((day) => !activeDays.includes(day));
    if (outside?.length) {
      errors.push(error(['questions', i, 'weekdays'], messages.dayNotActive(outside.join(', '))));
    }
    if (item.minimum !== true) return;
    marked += 1;
    if (marked > 1) errors.push(error(['questions', i, 'minimum'], messages.twoMinimums));
    else if (item.weekdays !== undefined) {
      errors.push(error(['questions', i, 'minimum'], messages.minimumWithWeekdays));
    }
  });
  if (list.length > 0 && list.every((q) => isObject(q) && q.weekdays !== undefined)) {
    errors.push(error(['questions'], messages.noMinimumPossible));
  }
  return errors;
}

function unknownFields(raw: Raw): string[] {
  const found: string[] = [];
  const check = (value: unknown, shape: object, path: Path) => {
    if (!isObject(value)) return;
    for (const key of Object.keys(value)) {
      if (!Object.hasOwn(shape, key)) found.push(messages.unknownField(fieldName([...path, key])));
    }
  };
  check(raw, goalSchema.shape, []);
  check(raw.target, targetSchema.shape, ['target']);
  for (const [list, shape] of [
    ['questions', questionSchema.shape],
    ['actions', actionSchema.shape],
  ] as const) {
    const items = raw[list];
    if (Array.isArray(items)) items.forEach((item, i) => check(item, shape, [list, i]));
  }
  return found;
}

const inWeekOrder = (days: readonly Weekday[]) => WEEKDAYS.filter((day) => days.includes(day));

export function parseGoal(json: unknown, ctx: { today: string }): ParseResult {
  if (!isObject(json)) {
    return { ok: false, errors: [error([], messages.notAnObject)], warnings: [] };
  }
  const warnings = unknownFields(json);
  const shape = goalSchema.safeParse(json, { reportInput: true });
  const errors = [
    ...(shape.error?.issues.map((issue) => error(issue.path, shapeMessage(issue))) ?? []),
    ...ruleErrors(json, ctx.today),
  ];
  if (errors.length > 0 || !shape.success) return { ok: false, errors, warnings };

  const data = shape.data;
  const startDate = data.start_date ?? ctx.today;
  const marked = data.questions.findIndex((q) => q.minimum === true);
  const minimum = marked === -1 ? data.questions.findIndex((q) => !q.weekdays) : marked;
  return {
    ok: true,
    warnings,
    defaulted: defaultedFields(json),
    goal: {
      title: data.title,
      why: data.why,
      identity: data.identity,
      obstaclePlan: data.obstacle_plan,
      startDate,
      endDate: data.end_date ?? defaultEndDate(startDate, ctx.today),
      activeDays: inWeekOrder(data.active_days),
      target: data.target ?? null,
      questions: data.questions.map((q, i) => ({
        text: q.text,
        goodAnswer: q.good_answer,
        weekdays: q.weekdays ? inWeekOrder(q.weekdays) : null,
        isMinimum: i === minimum,
      })),
      actions: data.actions,
    },
  };
}

/** Which of the defaultable fields the goal left out. Text that is only spaces counts as left out. */
function defaultedFields(json: Raw): DefaultedField[] {
  const given = (field: string) => json[field] !== undefined;
  const text = (field: string) => typeof json[field] === 'string' && json[field].trim() !== '';
  const checks: [DefaultedField, boolean][] = [
    ['start_date', given('start_date')],
    ['end_date', given('end_date')],
    ['active_days', given('active_days')],
    ['why', text('why')],
    ['identity', text('identity')],
    ['obstacle_plan', text('obstacle_plan')],
  ];
  return checks.filter(([, present]) => !present).map(([field]) => field);
}
