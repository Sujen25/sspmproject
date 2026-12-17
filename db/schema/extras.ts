import {
  boolean,
  integer,
  primaryKey,
  text,
} from "drizzle-orm/pg-core";
import { resourceKind } from "./enums";
import { timestamps } from "./columns";
import { subjects } from "./academics";
import { users } from "./people";
import { pgTable } from "./table";

export const clubs = pgTable("clubs", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: text().notNull().unique(),
  // Free text such as sports, music, karate.
  category: text().notNull(),
  description: text(),
  active: boolean().notNull().default(true),
  ...timestamps,
});

// A mentor is a user (a teacher by default) on the school's mentor list.
export const mentors = pgTable("mentors", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  userId: integer()
    .notNull()
    .unique()
    .references(() => users.id),
  active: boolean().notNull().default(true),
  ...timestamps,
});

export const mentorSubjects = pgTable(
  "mentor_subjects",
  {
    mentorId: integer()
      .notNull()
      .references(() => mentors.id),
    subjectId: integer()
      .notNull()
      .references(() => subjects.id),
  },
  (t) => [primaryKey({ columns: [t.mentorId, t.subjectId] })],
);

export const resources = pgTable("resources", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  subjectId: integer()
    .notNull()
    .references(() => subjects.id),
  kind: resourceKind().notNull(),
  title: text().notNull(),
  url: text(),
  description: text(),
  active: boolean().notNull().default(true),
  ...timestamps,
});
