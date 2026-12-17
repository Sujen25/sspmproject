import { sql } from "drizzle-orm";
import {
  check,
  date,
  foreignKey,
  integer,
  primaryKey,
  timestamp,
  text,
} from "drizzle-orm/pg-core";
import { timestamps } from "./columns";
import { gradeScale } from "./academics";
import { users } from "./people";
import { pgTable } from "./table";

export const competitions = pgTable(
  "competitions",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    name: text().notNull(),
    startsOn: date({ mode: "string" }).notNull(),
    endsOn: date({ mode: "string" }).notNull(),
    ...timestamps,
  },
  (t) => [check("competitions_dates", sql`${t.endsOn} >= ${t.startsOn}`)],
);

export const competitionJudges = pgTable(
  "competition_judges",
  {
    competitionId: integer()
      .notNull()
      .references(() => competitions.id),
    judgeId: integer()
      .notNull()
      .references(() => users.id),
  },
  (t) => [primaryKey({ columns: [t.competitionId, t.judgeId] })],
);

// The primary key gives each participant exactly one rating per competition.
// The composite foreign key lets only an assigned judge record that rating.
export const competitionParticipants = pgTable(
  "competition_participants",
  {
    competitionId: integer()
      .notNull()
      .references(() => competitions.id),
    studentId: integer()
      .notNull()
      .references(() => users.id),
    // Null until the judge rates; null means "not rated yet", not "low".
    gradeId: integer().references(() => gradeScale.id),
    ratedBy: integer(),
    ratedAt: timestamp({ withTimezone: true }),
  },
  (t) => [
    primaryKey({ columns: [t.competitionId, t.studentId] }),
    foreignKey({
      name: "competition_participants_rated_by_judge_fkey",
      columns: [t.competitionId, t.ratedBy],
      foreignColumns: [competitionJudges.competitionId, competitionJudges.judgeId],
    }),
    check(
      "competition_participants_rating_complete",
      sql`(${t.gradeId} is null) = (${t.ratedBy} is null) and (${t.gradeId} is null) = (${t.ratedAt} is null)`,
    ),
  ],
);
