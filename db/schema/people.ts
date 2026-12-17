import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  integer,
  text,
} from "drizzle-orm/pg-core";
import { timestamps } from "./columns";
import { userRole } from "./enums";
import { pgTable } from "./table";

export const users = pgTable(
  "users",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    // Null until the admin-created account is linked to a Clerk user.
    clerkUserId: text().unique(),
    fullName: text().notNull(),
    email: text().unique(),
    role: userRole().notNull(),
    isAdmin: boolean().notNull().default(false),
    // School-issued student number; the natural key for CSV import.
    studentCode: text().unique(),
    // Users are deactivated, never deleted, so history keeps its author.
    active: boolean().notNull().default(true),
    ...timestamps,
  },
  (t) => [
    check(
      "users_student_code_students_only",
      sql`${t.studentCode} is null or ${t.role} = 'student'`,
    ),
  ],
);

// One row per student: a required phone and an optional second one.
export const guardians = pgTable(
  "guardians",
  {
    studentId: integer()
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text().notNull(),
    primaryPhone: text().notNull(),
    secondaryPhone: text(),
    ...timestamps,
  },
  (t) => [
    check(
      "guardians_primary_phone_format",
      sql`${t.primaryPhone} ~ '^[+]?[0-9]{7,15}$'`,
    ),
    check(
      "guardians_secondary_phone_format",
      sql`${t.secondaryPhone} is null or ${t.secondaryPhone} ~ '^[+]?[0-9]{7,15}$'`,
    ),
    check(
      "guardians_phones_differ",
      sql`${t.secondaryPhone} is null or ${t.secondaryPhone} <> ${t.primaryPhone}`,
    ),
  ],
);
