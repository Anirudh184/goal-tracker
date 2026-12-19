/**
 * Release 1 tables, as in specs/001-release-1-launch/data-model.md (TEC-02).
 *
 * Answers are the source of truth. `goal_days` is derived and can be deleted
 * and rebuilt at any time (Constitution IV). Tables for releases 2 to 5 are
 * not created here.
 */
import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  time,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';

export const goalState = pgEnum('goal_state', ['active', 'completed', 'archived']);
export const goodAnswer = pgEnum('good_answer', ['yes', 'no']);
export const importSource = pgEnum('import_source', ['paste', 'file', 'claude']);
export const dayOutcome = pgEnum('day_outcome', ['open', 'scored', 'not_answered']);
export const statusEnum = pgEnum('status', ['on_track', 'slipping', 'off_track']);
export const notificationKind = pgEnum('notification_kind', ['evening']);
export const notificationResult = pgEnum('notification_result', [
  'sent',
  'expired',
  'no_phone',
  'error',
]);

const timestamptz = (name: string) => timestamp(name, { withTimezone: true });

/** One row, created by the first migration. password_hash is empty until it is set (QLT-14). */
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  passwordHash: text('password_hash').notNull().default(''),
  timeZone: text('time_zone').notNull().default('Asia/Kolkata'),
  morningTime: time('morning_time').notNull().default('07:00'),
  eveningTime: time('evening_time').notNull().default('23:00'),
  hideTitles: boolean('hide_titles').notNull().default(false),
});

export const pushSubscriptions = pgTable('push_subscriptions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id),
  endpoint: text('endpoint').notNull().unique(),
  keys: jsonb('keys').notNull(),
  lastSuccessAt: timestamptz('last_success_at'),
  lastFailureAt: timestamptz('last_failure_at'),
});

export const goals = pgTable(
  'goals',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    title: text('title').notNull(),
    why: text('why').notNull().default(''),
    identity: text('identity').notNull().default(''),
    obstaclePlan: text('obstacle_plan').notNull().default(''),
    startDate: date('start_date', { mode: 'string' }).notNull(),
    endDate: date('end_date', { mode: 'string' }).notNull(),
    trackingStart: date('tracking_start', { mode: 'string' }).notNull(),
    activeDays: text('active_days').array().notNull(),
    // Stored from release 1, used from release 4.
    targetUnit: text('target_unit'),
    targetStart: numeric('target_start'),
    targetGoal: numeric('target_goal'),
    state: goalState('state').notNull().default('active'),
    sortOrder: integer('sort_order').notNull(),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (t) => [
    check(
      'goals_target_all_or_none',
      sql`(${t.targetUnit} is null and ${t.targetStart} is null and ${t.targetGoal} is null)
        or (${t.targetUnit} is not null and ${t.targetStart} is not null and ${t.targetGoal} is not null)`,
    ),
    index('goals_user_state_idx').on(t.userId, t.state),
  ],
);

export const goalImports = pgTable('goal_imports', {
  id: uuid('id').primaryKey().defaultRandom(),
  goalId: uuid('goal_id')
    .notNull()
    .references(() => goals.id, { onDelete: 'cascade' }),
  source: importSource('source').notNull(),
  rawJson: text('raw_json').notNull(),
  importedAt: timestamptz('imported_at').notNull().defaultNow(),
});

export const questions = pgTable(
  'questions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    goalId: uuid('goal_id')
      .notNull()
      .references(() => goals.id, { onDelete: 'cascade' }),
    text: text('text').notNull(),
    goodAnswer: goodAnswer('good_answer').notNull().default('yes'),
    isMinimum: boolean('is_minimum').notNull().default(false),
    weekdays: text('weekdays').array(),
    position: integer('position').notNull(),
    activeFrom: date('active_from', { mode: 'string' }).notNull(),
    activeTo: date('active_to', { mode: 'string' }),
  },
  (t) => [index('questions_goal_idx').on(t.goalId)],
);

/** Stored from release 1, used from release 2. */
export const actions = pgTable(
  'actions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    goalId: uuid('goal_id')
      .notNull()
      .references(() => goals.id, { onDelete: 'cascade' }),
    text: text('text').notNull(),
    minutes: smallint('minutes').notNull(),
    position: integer('position').notNull(),
    lastOfferedOn: date('last_offered_on', { mode: 'string' }),
    removedAt: timestamptz('removed_at'),
  },
  (t) => [check('actions_minutes_allowed', sql`${t.minutes} in (10, 30, 60)`)],
);

export const checkIns = pgTable(
  'check_ins',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    goalId: uuid('goal_id')
      .notNull()
      .references(() => goals.id, { onDelete: 'cascade' }),
    date: date('date', { mode: 'string' }).notNull(),
    isComeback: boolean('is_comeback').notNull().default(false),
    note: text('note'),
    openedAt: timestamptz('opened_at'),
    answeredAt: timestamptz('answered_at'),
    closedAt: timestamptz('closed_at'),
  },
  (t) => [unique('check_ins_goal_date_unique').on(t.goalId, t.date)],
);

export const answers = pgTable(
  'answers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    checkInId: uuid('check_in_id')
      .notNull()
      .references(() => checkIns.id, { onDelete: 'cascade' }),
    questionId: uuid('question_id')
      .notNull()
      .references(() => questions.id),
    /** True for yes, false for no. No skip and no partial (CHK-02). */
    value: boolean('value').notNull(),
    tappedAt: timestamptz('tapped_at').notNull().defaultNow(),
  },
  (t) => [unique('answers_check_in_question_unique').on(t.checkInId, t.questionId)],
);

/** Derived from answers. Delete every row and rebuild gives the same rows. */
export const goalDays = pgTable(
  'goal_days',
  {
    goalId: uuid('goal_id')
      .notNull()
      .references(() => goals.id, { onDelete: 'cascade' }),
    date: date('date', { mode: 'string' }).notNull(),
    outcome: dayOutcome('outcome').notNull(),
    goodCount: smallint('good_count'),
    dueCount: smallint('due_count').notNull(),
    leftOut: boolean('left_out').notNull().default(false),
    status: statusEnum('status').notNull(),
    daysInStatus: integer('days_in_status'),
  },
  (t) => [primaryKey({ columns: [t.goalId, t.date] })],
);

export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    /** Empty for the combined evening reminder. */
    goalId: uuid('goal_id').references(() => goals.id, { onDelete: 'cascade' }),
    kind: notificationKind('kind').notNull(),
    date: date('date', { mode: 'string' }).notNull(),
    dueAt: timestamptz('due_at').notNull(),
    claimedAt: timestamptz('claimed_at'),
    sentAt: timestamptz('sent_at'),
    wording: text('wording').notNull().default(''),
    result: notificationResult('result'),
  },
  (t) => [
    // Two rows with no goal on the same date collide (combined reminder).
    unique('notifications_user_goal_kind_date_unique')
      .on(t.userId, t.goalId, t.kind, t.date)
      .nullsNotDistinct(),
  ],
);
