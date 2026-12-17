import {
  date,
  index,
  integer,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { attendanceStatus } from "./enums";
import { timestamps } from "./columns";
import { users } from "./people";
import { pgTable } from "./table";

// One row per student per day. A missing row also means "not recorded";
// the explicit state lets a teacher undo a mistaken entry without deleting.
export const attendanceRecords = pgTable(
  "attendance_records",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    studentId: integer()
      .notNull()
      .references(() => users.id),
    date: date({ mode: "string" }).notNull(),
    status: attendanceStatus().notNull().default("not_recorded"),
    recordedBy: integer()
      .notNull()
      .references(() => users.id),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("attendance_student_date_idx").on(t.studentId, t.date),
    index("attendance_date_idx").on(t.date),
  ],
);
