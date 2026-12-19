CREATE EXTENSION IF NOT EXISTS pgcrypto;
--> statement-breakpoint
CREATE TYPE "public"."day_outcome" AS ENUM('open', 'scored', 'not_answered');--> statement-breakpoint
CREATE TYPE "public"."goal_state" AS ENUM('active', 'completed', 'archived');--> statement-breakpoint
CREATE TYPE "public"."good_answer" AS ENUM('yes', 'no');--> statement-breakpoint
CREATE TYPE "public"."import_source" AS ENUM('paste', 'file', 'claude');--> statement-breakpoint
CREATE TYPE "public"."notification_kind" AS ENUM('evening');--> statement-breakpoint
CREATE TYPE "public"."notification_result" AS ENUM('sent', 'expired', 'no_phone', 'error');--> statement-breakpoint
CREATE TYPE "public"."status" AS ENUM('on_track', 'slipping', 'off_track');--> statement-breakpoint
CREATE TABLE "actions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"goal_id" uuid NOT NULL,
	"text" text NOT NULL,
	"minutes" smallint NOT NULL,
	"position" integer NOT NULL,
	"last_offered_on" date,
	"removed_at" timestamp with time zone,
	CONSTRAINT "actions_minutes_allowed" CHECK ("actions"."minutes" in (10, 30, 60))
);
--> statement-breakpoint
CREATE TABLE "answers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"check_in_id" uuid NOT NULL,
	"question_id" uuid NOT NULL,
	"value" boolean NOT NULL,
	"tapped_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "answers_check_in_question_unique" UNIQUE("check_in_id","question_id")
);
--> statement-breakpoint
CREATE TABLE "check_ins" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"goal_id" uuid NOT NULL,
	"date" date NOT NULL,
	"is_comeback" boolean DEFAULT false NOT NULL,
	"note" text,
	"opened_at" timestamp with time zone,
	"answered_at" timestamp with time zone,
	"closed_at" timestamp with time zone,
	CONSTRAINT "check_ins_goal_date_unique" UNIQUE("goal_id","date")
);
--> statement-breakpoint
CREATE TABLE "goal_days" (
	"goal_id" uuid NOT NULL,
	"date" date NOT NULL,
	"outcome" "day_outcome" NOT NULL,
	"good_count" smallint,
	"due_count" smallint NOT NULL,
	"left_out" boolean DEFAULT false NOT NULL,
	"status" "status" NOT NULL,
	"days_in_status" integer,
	CONSTRAINT "goal_days_goal_id_date_pk" PRIMARY KEY("goal_id","date")
);
--> statement-breakpoint
CREATE TABLE "goal_imports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"goal_id" uuid NOT NULL,
	"source" "import_source" NOT NULL,
	"raw_json" text NOT NULL,
	"imported_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "goals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"why" text DEFAULT '' NOT NULL,
	"identity" text DEFAULT '' NOT NULL,
	"obstacle_plan" text DEFAULT '' NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"tracking_start" date NOT NULL,
	"active_days" text[] NOT NULL,
	"target_unit" text,
	"target_start" numeric,
	"target_goal" numeric,
	"state" "goal_state" DEFAULT 'active' NOT NULL,
	"sort_order" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "goals_target_all_or_none" CHECK (("goals"."target_unit" is null and "goals"."target_start" is null and "goals"."target_goal" is null)
        or ("goals"."target_unit" is not null and "goals"."target_start" is not null and "goals"."target_goal" is not null))
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"goal_id" uuid,
	"kind" "notification_kind" NOT NULL,
	"date" date NOT NULL,
	"due_at" timestamp with time zone NOT NULL,
	"claimed_at" timestamp with time zone,
	"sent_at" timestamp with time zone,
	"wording" text DEFAULT '' NOT NULL,
	"result" "notification_result",
	CONSTRAINT "notifications_user_goal_kind_date_unique" UNIQUE NULLS NOT DISTINCT("user_id","goal_id","kind","date")
);
--> statement-breakpoint
CREATE TABLE "push_subscriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"endpoint" text NOT NULL,
	"keys" jsonb NOT NULL,
	"last_success_at" timestamp with time zone,
	"last_failure_at" timestamp with time zone,
	CONSTRAINT "push_subscriptions_endpoint_unique" UNIQUE("endpoint")
);
--> statement-breakpoint
CREATE TABLE "questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"goal_id" uuid NOT NULL,
	"text" text NOT NULL,
	"good_answer" "good_answer" DEFAULT 'yes' NOT NULL,
	"is_minimum" boolean DEFAULT false NOT NULL,
	"weekdays" text[],
	"position" integer NOT NULL,
	"active_from" date NOT NULL,
	"active_to" date
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"password_hash" text DEFAULT '' NOT NULL,
	"time_zone" text DEFAULT 'Asia/Kolkata' NOT NULL,
	"morning_time" time DEFAULT '07:00' NOT NULL,
	"evening_time" time DEFAULT '23:00' NOT NULL,
	"hide_titles" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "actions" ADD CONSTRAINT "actions_goal_id_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "answers" ADD CONSTRAINT "answers_check_in_id_check_ins_id_fk" FOREIGN KEY ("check_in_id") REFERENCES "public"."check_ins"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "answers" ADD CONSTRAINT "answers_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "check_ins" ADD CONSTRAINT "check_ins_goal_id_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goal_days" ADD CONSTRAINT "goal_days_goal_id_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goal_imports" ADD CONSTRAINT "goal_imports_goal_id_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goals" ADD CONSTRAINT "goals_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_goal_id_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "push_subscriptions" ADD CONSTRAINT "push_subscriptions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_goal_id_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "goals_user_state_idx" ON "goals" USING btree ("user_id","state");--> statement-breakpoint
CREATE INDEX "questions_goal_idx" ON "questions" USING btree ("goal_id");
--> statement-breakpoint
-- The one owner row. password_hash stays empty until it is set in the database (QLT-14).
INSERT INTO "users" ("password_hash", "time_zone") VALUES ('', 'Asia/Kolkata');
