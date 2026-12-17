import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  numeric,
  primaryKey,
  smallint,
  text,
  uniqueIndex,
  unique,
} from "drizzle-orm/pg-core";
import { timestamps } from "./columns";
import { users } from "./people";
import { pgTable } from "./table";

export const academicYears = pgTable(
  "academic_years",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    name: text().notNull().unique(),
    startsOn: date({ mode: "string" }).notNull(),
    endsOn: date({ mode: "string" }).notNull(),
  },
  (t) => [check("academic_years_dates", sql`${t.endsOn} >= ${t.startsOn}`)],
);

export const terms = pgTable(
  "terms",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    academicYearId: integer()
      .notNull()
      .references(() => academicYears.id),
    name: text().notNull(),
    startsOn: date({ mode: "string" }).notNull(),
    endsOn: date({ mode: "string" }).notNull(),
  },
  (t) => [
    unique().on(t.academicYearId, t.name),
    check("terms_dates", sql`${t.endsOn} >= ${t.startsOn}`),
  ],
);

export const subjects = pgTable("subjects", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: text().notNull().unique(),
  ...timestamps,
});

// School-set letter scale. rank 1 is the best letter. minPercent is the
// inclusive lower bound; the upper bound is the next better letter's bound.
export const gradeScale = pgTable(
  "grade_scale",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    letter: text().notNull().unique(),
    rank: smallint().notNull().unique(),
    minPercent: numeric({ precision: 5, scale: 2 }).notNull().unique(),
  },
  (t) => [
    check("grade_scale_rank", sql`${t.rank} >= 1`),
    check("grade_scale_percent", sql`${t.minPercent} between 0 and 100`),
  ],
);

// Single-row table of school-wide settings.
export const schoolSettings = pgTable(
  "school_settings",
  {
    id: integer().primaryKey().default(1),
    schoolName: text().notNull(),
    attendanceMinimumPercent: numeric({ precision: 5, scale: 2 })
      .notNull()
      .default("75"),
    // A new rating ranked worse than this letter triggers a draft.
    recommendationCutoffGradeId: integer()
      .notNull()
      .references(() => gradeScale.id),
    reviewOverdueDays: integer().notNull().default(7),
    // 0 = Sunday ... 6 = Saturday
    weeklyOffDays: smallint()
      .array()
      .notNull()
      .default(sql`ARRAY[6]::smallint[]`),
    // When true the SMS send path texts no real numbers.
    smsTestMode: boolean().notNull().default(true),
    ...timestamps,
  },
  (t) => [
    check("school_settings_singleton", sql`${t.id} = 1`),
    check(
      "school_settings_attendance_percent",
      sql`${t.attendanceMinimumPercent} between 0 and 100`,
    ),
    check("school_settings_overdue_days", sql`${t.reviewOverdueDays} >= 1`),
    check(
      "school_settings_weekly_off_days",
      sql`${t.weeklyOffDays} <@ ARRAY[0,1,2,3,4,5,6]::smallint[]`,
    ),
  ],
);

export const classes = pgTable(
  "classes",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    academicYearId: integer()
      .notNull()
      .references(() => academicYears.id),
    name: text().notNull(),
    ...timestamps,
  },
  (t) => [unique().on(t.academicYearId, t.name)],
);

export const classTeachers = pgTable(
  "class_teachers",
  {
    classId: integer()
      .notNull()
      .references(() => classes.id),
    teacherId: integer()
      .notNull()
      .references(() => users.id),
  },
  (t) => [primaryKey({ columns: [t.classId, t.teacherId] })],
);

export const enrollments = pgTable(
  "enrollments",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    studentId: integer()
      .notNull()
      .references(() => users.id),
    classId: integer()
      .notNull()
      .references(() => classes.id),
    enrolledOn: date({ mode: "string" }).notNull(),
    // Null while the student is still in the class.
    leftOn: date({ mode: "string" }),
    ...timestamps,
  },
  (t) => [
    check(
      "enrollments_dates",
      sql`${t.leftOn} is null or ${t.leftOn} >= ${t.enrolledOn}`,
    ),
    uniqueIndex("enrollments_one_active_per_student")
      .on(t.studentId)
      .where(sql`${t.leftOn} is null`),
    index("enrollments_class_idx").on(t.classId),
  ],
);

// One exam = one subject paper for one class in one term.
export const exams = pgTable(
  "exams",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    name: text().notNull(),
    classId: integer()
      .notNull()
      .references(() => classes.id),
    subjectId: integer()
      .notNull()
      .references(() => subjects.id),
    termId: integer()
      .notNull()
      .references(() => terms.id),
    fullMarks: numeric({ precision: 6, scale: 2 }).notNull(),
    heldOn: date({ mode: "string" }).notNull(),
    createdBy: integer()
      .notNull()
      .references(() => users.id),
    ...timestamps,
  },
  (t) => [
    unique().on(t.classId, t.subjectId, t.termId, t.name),
    check("exams_full_marks", sql`${t.fullMarks} > 0`),
  ],
);

export const marks = pgTable(
  "marks",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    examId: integer()
      .notNull()
      .references(() => exams.id),
    studentId: integer()
      .notNull()
      .references(() => users.id),
    marksObtained: numeric({ precision: 6, scale: 2 }).notNull(),
    // Letter at the time the marks were saved (see design notes).
    gradeId: integer()
      .notNull()
      .references(() => gradeScale.id),
    enteredBy: integer()
      .notNull()
      .references(() => users.id),
    ...timestamps,
  },
  (t) => [
    unique().on(t.examId, t.studentId),
    check("marks_non_negative", sql`${t.marksObtained} >= 0`),
    index("marks_student_idx").on(t.studentId),
  ],
);
