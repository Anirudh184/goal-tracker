/** The shape in "Goal format" (TEC-04). Rules that need more than one field are in parse.ts. */
import { z } from 'zod';

export const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

const requiredText = (max: number) => z.string().trim().min(1).max(max);
const optionalText = z.string().trim().max(300).default('');
export const dateSchema = z.iso.date();
export const weekdaysSchema = z.array(z.enum(WEEKDAYS)).min(1);

export const targetSchema = z.object({
  unit: requiredText(20),
  start: z.number(),
  goal: z.number(),
});

export const questionSchema = z.object({
  text: requiredText(200),
  good_answer: z.enum(['yes', 'no']).default('yes'),
  weekdays: weekdaysSchema.optional(),
  minimum: z.boolean().optional(),
});

export const actionSchema = z.object({
  text: requiredText(200),
  minutes: z.literal([10, 30, 60]),
});

export const goalSchema = z.object({
  version: z.literal(1),
  /** Present only in exported goals. Not used in release 1. */
  id: z.unknown().optional(),
  title: requiredText(80),
  why: optionalText,
  identity: optionalText,
  obstacle_plan: optionalText,
  start_date: dateSchema.optional(),
  end_date: dateSchema.optional(),
  active_days: weekdaysSchema
    .refine((days) => new Set(days).size === days.length, { params: { rule: 'repeatedDay' } })
    .meta({ uniqueItems: true })
    .default([...WEEKDAYS]),
  target: targetSchema.optional(),
  questions: z.array(questionSchema).min(1).max(7),
  actions: z.array(actionSchema).max(30).default([]),
});

/** Written to goal.schema.json for the Claude skill. */
export const goalJsonSchema = z.toJSONSchema(goalSchema, { io: 'input' });
