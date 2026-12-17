CREATE TYPE "attendance_status" AS ENUM('present', 'absent', 'not_recorded');--> statement-breakpoint
CREATE TYPE "recommendation_kind" AS ENUM('low_exam', 'low_extracurricular', 'never_participated');--> statement-breakpoint
CREATE TYPE "recommendation_status" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "resource_kind" AS ENUM('note', 'practice');--> statement-breakpoint
CREATE TYPE "sms_approval_status" AS ENUM('pending', 'approved', 'removed');--> statement-breakpoint
CREATE TYPE "sms_batch_status" AS ENUM('open', 'approved');--> statement-breakpoint
CREATE TYPE "sms_delivery_result" AS ENUM('unknown', 'delivered', 'undelivered');--> statement-breakpoint
CREATE TYPE "sms_send_state" AS ENUM('pending', 'sent', 'failed');--> statement-breakpoint
CREATE TYPE "user_role" AS ENUM('student', 'teacher', 'judge', 'coordinator');--> statement-breakpoint
CREATE TABLE "guardians" (
	"student_id" integer PRIMARY KEY,
	"name" text NOT NULL,
	"primary_phone" text NOT NULL,
	"secondary_phone" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "guardians_primary_phone_format" CHECK ("primary_phone" ~ '^[+]?[0-9]{7,15}$'),
	CONSTRAINT "guardians_secondary_phone_format" CHECK ("secondary_phone" is null or "secondary_phone" ~ '^[+]?[0-9]{7,15}$'),
	CONSTRAINT "guardians_phones_differ" CHECK ("secondary_phone" is null or "secondary_phone" <> "primary_phone")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "users_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"clerk_user_id" text UNIQUE,
	"full_name" text NOT NULL,
	"email" text UNIQUE,
	"role" "user_role" NOT NULL,
	"is_admin" boolean DEFAULT false NOT NULL,
	"student_code" text UNIQUE,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_student_code_students_only" CHECK ("student_code" is null or "role" = 'student')
);
--> statement-breakpoint
CREATE TABLE "bs_months" (
	"bs_year" smallint,
	"bs_month" smallint,
	"days_in_month" smallint NOT NULL,
	"starts_on" date NOT NULL UNIQUE,
	CONSTRAINT "bs_months_pkey" PRIMARY KEY("bs_year","bs_month"),
	CONSTRAINT "bs_months_month_range" CHECK ("bs_month" between 1 and 12),
	CONSTRAINT "bs_months_days_range" CHECK ("days_in_month" between 29 and 32)
);
--> statement-breakpoint
CREATE TABLE "school_holidays" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "school_holidays_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"date" date NOT NULL UNIQUE,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "academic_years" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "academic_years_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL UNIQUE,
	"starts_on" date NOT NULL,
	"ends_on" date NOT NULL,
	CONSTRAINT "academic_years_dates" CHECK ("ends_on" >= "starts_on")
);
--> statement-breakpoint
CREATE TABLE "class_teachers" (
	"class_id" integer,
	"teacher_id" integer,
	CONSTRAINT "class_teachers_pkey" PRIMARY KEY("class_id","teacher_id")
);
--> statement-breakpoint
CREATE TABLE "classes" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "classes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"academic_year_id" integer NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "classes_academic_year_id_name_unique" UNIQUE("academic_year_id","name")
);
--> statement-breakpoint
CREATE TABLE "enrollments" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "enrollments_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"student_id" integer NOT NULL,
	"class_id" integer NOT NULL,
	"enrolled_on" date NOT NULL,
	"left_on" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "enrollments_dates" CHECK ("left_on" is null or "left_on" >= "enrolled_on")
);
--> statement-breakpoint
CREATE TABLE "exams" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "exams_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"class_id" integer NOT NULL,
	"subject_id" integer NOT NULL,
	"term_id" integer NOT NULL,
	"full_marks" numeric(6,2) NOT NULL,
	"held_on" date NOT NULL,
	"created_by" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "exams_class_id_subject_id_term_id_name_unique" UNIQUE("class_id","subject_id","term_id","name"),
	CONSTRAINT "exams_full_marks" CHECK ("full_marks" > 0)
);
--> statement-breakpoint
CREATE TABLE "grade_scale" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "grade_scale_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"letter" text NOT NULL UNIQUE,
	"rank" smallint NOT NULL UNIQUE,
	"min_percent" numeric(5,2) NOT NULL UNIQUE,
	CONSTRAINT "grade_scale_rank" CHECK ("rank" >= 1),
	CONSTRAINT "grade_scale_percent" CHECK ("min_percent" between 0 and 100)
);
--> statement-breakpoint
CREATE TABLE "marks" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "marks_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"exam_id" integer NOT NULL,
	"student_id" integer NOT NULL,
	"marks_obtained" numeric(6,2) NOT NULL,
	"grade_id" integer NOT NULL,
	"entered_by" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "marks_exam_id_student_id_unique" UNIQUE("exam_id","student_id"),
	CONSTRAINT "marks_non_negative" CHECK ("marks_obtained" >= 0)
);
--> statement-breakpoint
CREATE TABLE "school_settings" (
	"id" integer PRIMARY KEY DEFAULT 1,
	"school_name" text NOT NULL,
	"attendance_minimum_percent" numeric(5,2) DEFAULT '75' NOT NULL,
	"recommendation_cutoff_grade_id" integer NOT NULL,
	"review_overdue_days" integer DEFAULT 7 NOT NULL,
	"weekly_off_days" smallint[] DEFAULT ARRAY[6]::smallint[] NOT NULL,
	"sms_test_mode" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "school_settings_singleton" CHECK ("id" = 1),
	CONSTRAINT "school_settings_attendance_percent" CHECK ("attendance_minimum_percent" between 0 and 100),
	CONSTRAINT "school_settings_overdue_days" CHECK ("review_overdue_days" >= 1),
	CONSTRAINT "school_settings_weekly_off_days" CHECK ("weekly_off_days" <@ ARRAY[0,1,2,3,4,5,6]::smallint[])
);
--> statement-breakpoint
CREATE TABLE "subjects" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "subjects_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL UNIQUE,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "terms" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "terms_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"academic_year_id" integer NOT NULL,
	"name" text NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date NOT NULL,
	CONSTRAINT "terms_academic_year_id_name_unique" UNIQUE("academic_year_id","name"),
	CONSTRAINT "terms_dates" CHECK ("ends_on" >= "starts_on")
);
--> statement-breakpoint
CREATE TABLE "attendance_records" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "attendance_records_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"student_id" integer NOT NULL,
	"date" date NOT NULL,
	"status" "attendance_status" DEFAULT 'not_recorded'::"attendance_status" NOT NULL,
	"recorded_by" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "competition_judges" (
	"competition_id" integer,
	"judge_id" integer,
	CONSTRAINT "competition_judges_pkey" PRIMARY KEY("competition_id","judge_id")
);
--> statement-breakpoint
CREATE TABLE "competition_participants" (
	"competition_id" integer,
	"student_id" integer,
	"grade_id" integer,
	"rated_by" integer,
	"rated_at" timestamp with time zone,
	CONSTRAINT "competition_participants_pkey" PRIMARY KEY("competition_id","student_id"),
	CONSTRAINT "competition_participants_rating_complete" CHECK (("grade_id" is null) = ("rated_by" is null) and ("grade_id" is null) = ("rated_at" is null))
);
--> statement-breakpoint
CREATE TABLE "competitions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "competitions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "competitions_dates" CHECK ("ends_on" >= "starts_on")
);
--> statement-breakpoint
CREATE TABLE "clubs" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "clubs_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL UNIQUE,
	"category" text NOT NULL,
	"description" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mentor_subjects" (
	"mentor_id" integer,
	"subject_id" integer,
	CONSTRAINT "mentor_subjects_pkey" PRIMARY KEY("mentor_id","subject_id")
);
--> statement-breakpoint
CREATE TABLE "mentors" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "mentors_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" integer NOT NULL UNIQUE,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "resources" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "resources_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"subject_id" integer NOT NULL,
	"kind" "resource_kind" NOT NULL,
	"title" text NOT NULL,
	"url" text,
	"description" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "draft_clubs" (
	"draft_id" integer,
	"club_id" integer,
	CONSTRAINT "draft_clubs_pkey" PRIMARY KEY("draft_id","club_id")
);
--> statement-breakpoint
CREATE TABLE "draft_notes" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "draft_notes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"draft_id" integer NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "draft_resources" (
	"draft_id" integer,
	"resource_id" integer,
	CONSTRAINT "draft_resources_pkey" PRIMARY KEY("draft_id","resource_id")
);
--> statement-breakpoint
CREATE TABLE "recommendation_drafts" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "recommendation_drafts_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"student_id" integer NOT NULL,
	"kind" "recommendation_kind" NOT NULL,
	"subject_id" integer,
	"term_id" integer,
	"reason" text NOT NULL,
	"status" "recommendation_status" DEFAULT 'pending'::"recommendation_status" NOT NULL,
	"mentor_id" integer,
	"mentor_confirmed_by" integer,
	"mentor_confirmed_at" timestamp with time zone,
	"locked_by" integer,
	"locked_at" timestamp with time zone,
	"reviewed_by" integer,
	"reviewed_at" timestamp with time zone,
	"rejection_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "drafts_reason_present" CHECK (char_length(btrim("reason")) > 0),
	CONSTRAINT "drafts_subject_matches_kind" CHECK (("kind" = 'low_exam') = ("subject_id" is not null)),
	CONSTRAINT "drafts_term_matches_kind" CHECK (("kind" = 'never_participated') = ("term_id" is not null)),
	CONSTRAINT "drafts_review_matches_status" CHECK (("status" = 'pending') = ("reviewed_by" is null and "reviewed_at" is null)),
	CONSTRAINT "drafts_rejection_reason" CHECK (("status" = 'rejected') = ("rejection_reason" is not null and char_length(btrim("rejection_reason")) > 0)),
	CONSTRAINT "drafts_mentor_only_for_exams" CHECK ("mentor_id" is null or "kind" = 'low_exam'),
	CONSTRAINT "drafts_mentor_confirmation" CHECK (("mentor_confirmed_by" is null) = ("mentor_confirmed_at" is null) and ("mentor_confirmed_by" is null or "mentor_id" is not null)),
	CONSTRAINT "drafts_lock_pair" CHECK (("locked_by" is null) = ("locked_at" is null) and ("locked_by" is null or "status" = 'pending'))
);
--> statement-breakpoint
CREATE TABLE "sms_batches" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "sms_batches_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"bs_year" smallint NOT NULL,
	"bs_month" smallint NOT NULL,
	"status" "sms_batch_status" DEFAULT 'open'::"sms_batch_status" NOT NULL,
	"approved_by" integer,
	"approved_at" timestamp with time zone,
	"last_reminded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sms_batches_bs_year_bs_month_unique" UNIQUE("bs_year","bs_month"),
	CONSTRAINT "sms_batches_approval_matches_status" CHECK (("status" = 'approved') = ("approved_by" is not null and "approved_at" is not null))
);
--> statement-breakpoint
CREATE TABLE "sms_deliveries" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "sms_deliveries_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"message_id" integer NOT NULL,
	"phone" text NOT NULL,
	"send_state" "sms_send_state" DEFAULT 'pending'::"sms_send_state" NOT NULL,
	"is_test" boolean DEFAULT true NOT NULL,
	"provider_message_id" text,
	"sent_at" timestamp with time zone,
	"delivery_result" "sms_delivery_result" DEFAULT 'unknown'::"sms_delivery_result" NOT NULL,
	"result_at" timestamp with time zone,
	"failure_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sms_deliveries_message_id_phone_unique" UNIQUE("message_id","phone"),
	CONSTRAINT "sms_deliveries_sent_has_time" CHECK (("send_state" = 'sent') = ("sent_at" is not null)),
	CONSTRAINT "sms_deliveries_result_needs_sent" CHECK ("delivery_result" = 'unknown' or "send_state" = 'sent')
);
--> statement-breakpoint
CREATE TABLE "sms_messages" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "sms_messages_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"batch_id" integer NOT NULL,
	"student_id" integer NOT NULL,
	"percentage" numeric(5,2) NOT NULL,
	"days_present" smallint NOT NULL,
	"days_absent" smallint NOT NULL,
	"days_not_recorded" smallint DEFAULT 0 NOT NULL,
	"unrecorded_overridden_by" integer,
	"body" text NOT NULL,
	"approval_status" "sms_approval_status" DEFAULT 'pending'::"sms_approval_status" NOT NULL,
	"approved_by" integer,
	"approved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sms_messages_batch_id_student_id_unique" UNIQUE("batch_id","student_id"),
	CONSTRAINT "sms_messages_body_single_segment" CHECK (char_length("body") between 1 and 160 and "body" ~ '^[ -~]+$'),
	CONSTRAINT "sms_messages_counts" CHECK ("days_present" >= 0 and "days_absent" >= 0 and "days_not_recorded" >= 0 and "percentage" between 0 and 100),
	CONSTRAINT "sms_messages_approval_matches_status" CHECK (("approval_status" = 'approved') = ("approved_by" is not null and "approved_at" is not null))
);
--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "audit_log_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"actor_id" integer,
	"action" text NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" text NOT NULL,
	"before" jsonb,
	"after" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "enrollments_one_active_per_student" ON "enrollments" ("student_id") WHERE "left_on" is null;--> statement-breakpoint
CREATE INDEX "enrollments_class_idx" ON "enrollments" ("class_id");--> statement-breakpoint
CREATE INDEX "marks_student_idx" ON "marks" ("student_id");--> statement-breakpoint
CREATE UNIQUE INDEX "attendance_student_date_idx" ON "attendance_records" ("student_id","date");--> statement-breakpoint
CREATE INDEX "attendance_date_idx" ON "attendance_records" ("date");--> statement-breakpoint
CREATE UNIQUE INDEX "drafts_one_open_per_subject" ON "recommendation_drafts" ("student_id","subject_id") WHERE "status" = 'pending' and "kind" = 'low_exam';--> statement-breakpoint
CREATE UNIQUE INDEX "drafts_one_open_extracurricular" ON "recommendation_drafts" ("student_id") WHERE "status" = 'pending' and "kind" in ('low_extracurricular', 'never_participated');--> statement-breakpoint
CREATE UNIQUE INDEX "drafts_one_never_participated_per_term" ON "recommendation_drafts" ("student_id","term_id") WHERE "kind" = 'never_participated';--> statement-breakpoint
CREATE INDEX "drafts_queue_idx" ON "recommendation_drafts" ("status","created_at");--> statement-breakpoint
CREATE INDEX "sms_deliveries_state_idx" ON "sms_deliveries" ("send_state");--> statement-breakpoint
CREATE INDEX "audit_log_entity_idx" ON "audit_log" ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "audit_log_actor_idx" ON "audit_log" ("actor_id","created_at");--> statement-breakpoint
ALTER TABLE "guardians" ADD CONSTRAINT "guardians_student_id_users_id_fkey" FOREIGN KEY ("student_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "class_teachers" ADD CONSTRAINT "class_teachers_class_id_classes_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id");--> statement-breakpoint
ALTER TABLE "class_teachers" ADD CONSTRAINT "class_teachers_teacher_id_users_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "classes" ADD CONSTRAINT "classes_academic_year_id_academic_years_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id");--> statement-breakpoint
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_student_id_users_id_fkey" FOREIGN KEY ("student_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_class_id_classes_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id");--> statement-breakpoint
ALTER TABLE "exams" ADD CONSTRAINT "exams_class_id_classes_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id");--> statement-breakpoint
ALTER TABLE "exams" ADD CONSTRAINT "exams_subject_id_subjects_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id");--> statement-breakpoint
ALTER TABLE "exams" ADD CONSTRAINT "exams_term_id_terms_id_fkey" FOREIGN KEY ("term_id") REFERENCES "terms"("id");--> statement-breakpoint
ALTER TABLE "exams" ADD CONSTRAINT "exams_created_by_users_id_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "marks" ADD CONSTRAINT "marks_exam_id_exams_id_fkey" FOREIGN KEY ("exam_id") REFERENCES "exams"("id");--> statement-breakpoint
ALTER TABLE "marks" ADD CONSTRAINT "marks_student_id_users_id_fkey" FOREIGN KEY ("student_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "marks" ADD CONSTRAINT "marks_grade_id_grade_scale_id_fkey" FOREIGN KEY ("grade_id") REFERENCES "grade_scale"("id");--> statement-breakpoint
ALTER TABLE "marks" ADD CONSTRAINT "marks_entered_by_users_id_fkey" FOREIGN KEY ("entered_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "school_settings" ADD CONSTRAINT "school_settings_jwKFTu3iOXgL_fkey" FOREIGN KEY ("recommendation_cutoff_grade_id") REFERENCES "grade_scale"("id");--> statement-breakpoint
ALTER TABLE "terms" ADD CONSTRAINT "terms_academic_year_id_academic_years_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id");--> statement-breakpoint
ALTER TABLE "attendance_records" ADD CONSTRAINT "attendance_records_student_id_users_id_fkey" FOREIGN KEY ("student_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "attendance_records" ADD CONSTRAINT "attendance_records_recorded_by_users_id_fkey" FOREIGN KEY ("recorded_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "competition_judges" ADD CONSTRAINT "competition_judges_competition_id_competitions_id_fkey" FOREIGN KEY ("competition_id") REFERENCES "competitions"("id");--> statement-breakpoint
ALTER TABLE "competition_judges" ADD CONSTRAINT "competition_judges_judge_id_users_id_fkey" FOREIGN KEY ("judge_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "competition_participants" ADD CONSTRAINT "competition_participants_competition_id_competitions_id_fkey" FOREIGN KEY ("competition_id") REFERENCES "competitions"("id");--> statement-breakpoint
ALTER TABLE "competition_participants" ADD CONSTRAINT "competition_participants_student_id_users_id_fkey" FOREIGN KEY ("student_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "competition_participants" ADD CONSTRAINT "competition_participants_grade_id_grade_scale_id_fkey" FOREIGN KEY ("grade_id") REFERENCES "grade_scale"("id");--> statement-breakpoint
ALTER TABLE "competition_participants" ADD CONSTRAINT "competition_participants_rated_by_judge_fkey" FOREIGN KEY ("competition_id","rated_by") REFERENCES "competition_judges"("competition_id","judge_id");--> statement-breakpoint
ALTER TABLE "mentor_subjects" ADD CONSTRAINT "mentor_subjects_mentor_id_mentors_id_fkey" FOREIGN KEY ("mentor_id") REFERENCES "mentors"("id");--> statement-breakpoint
ALTER TABLE "mentor_subjects" ADD CONSTRAINT "mentor_subjects_subject_id_subjects_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id");--> statement-breakpoint
ALTER TABLE "mentors" ADD CONSTRAINT "mentors_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "resources" ADD CONSTRAINT "resources_subject_id_subjects_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id");--> statement-breakpoint
ALTER TABLE "draft_clubs" ADD CONSTRAINT "draft_clubs_draft_id_recommendation_drafts_id_fkey" FOREIGN KEY ("draft_id") REFERENCES "recommendation_drafts"("id");--> statement-breakpoint
ALTER TABLE "draft_clubs" ADD CONSTRAINT "draft_clubs_club_id_clubs_id_fkey" FOREIGN KEY ("club_id") REFERENCES "clubs"("id");--> statement-breakpoint
ALTER TABLE "draft_notes" ADD CONSTRAINT "draft_notes_draft_id_recommendation_drafts_id_fkey" FOREIGN KEY ("draft_id") REFERENCES "recommendation_drafts"("id");--> statement-breakpoint
ALTER TABLE "draft_resources" ADD CONSTRAINT "draft_resources_draft_id_recommendation_drafts_id_fkey" FOREIGN KEY ("draft_id") REFERENCES "recommendation_drafts"("id");--> statement-breakpoint
ALTER TABLE "draft_resources" ADD CONSTRAINT "draft_resources_resource_id_resources_id_fkey" FOREIGN KEY ("resource_id") REFERENCES "resources"("id");--> statement-breakpoint
ALTER TABLE "recommendation_drafts" ADD CONSTRAINT "recommendation_drafts_student_id_users_id_fkey" FOREIGN KEY ("student_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "recommendation_drafts" ADD CONSTRAINT "recommendation_drafts_subject_id_subjects_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id");--> statement-breakpoint
ALTER TABLE "recommendation_drafts" ADD CONSTRAINT "recommendation_drafts_term_id_terms_id_fkey" FOREIGN KEY ("term_id") REFERENCES "terms"("id");--> statement-breakpoint
ALTER TABLE "recommendation_drafts" ADD CONSTRAINT "recommendation_drafts_mentor_id_mentors_id_fkey" FOREIGN KEY ("mentor_id") REFERENCES "mentors"("id");--> statement-breakpoint
ALTER TABLE "recommendation_drafts" ADD CONSTRAINT "recommendation_drafts_mentor_confirmed_by_users_id_fkey" FOREIGN KEY ("mentor_confirmed_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "recommendation_drafts" ADD CONSTRAINT "recommendation_drafts_locked_by_users_id_fkey" FOREIGN KEY ("locked_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "recommendation_drafts" ADD CONSTRAINT "recommendation_drafts_reviewed_by_users_id_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "sms_batches" ADD CONSTRAINT "sms_batches_approved_by_users_id_fkey" FOREIGN KEY ("approved_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "sms_batches" ADD CONSTRAINT "sms_batches_bs_month_fkey" FOREIGN KEY ("bs_year","bs_month") REFERENCES "bs_months"("bs_year","bs_month");--> statement-breakpoint
ALTER TABLE "sms_deliveries" ADD CONSTRAINT "sms_deliveries_message_id_sms_messages_id_fkey" FOREIGN KEY ("message_id") REFERENCES "sms_messages"("id");--> statement-breakpoint
ALTER TABLE "sms_messages" ADD CONSTRAINT "sms_messages_batch_id_sms_batches_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "sms_batches"("id");--> statement-breakpoint
ALTER TABLE "sms_messages" ADD CONSTRAINT "sms_messages_student_id_users_id_fkey" FOREIGN KEY ("student_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "sms_messages" ADD CONSTRAINT "sms_messages_unrecorded_overridden_by_users_id_fkey" FOREIGN KEY ("unrecorded_overridden_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "sms_messages" ADD CONSTRAINT "sms_messages_approved_by_users_id_fkey" FOREIGN KEY ("approved_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_actor_id_users_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id");