import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { recommendationKind, recommendationStatus } from "./enums";
import { createdAt, timestamps } from "./columns";
import { subjects, terms } from "./academics";
import { clubs, mentors, resources } from "./extras";
import { users } from "./people";
import { pgTable } from "./table";

export const recommendationDrafts = pgTable(
  "recommendation_drafts",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    studentId: integer()
      .notNull()
      .references(() => users.id),
    kind: recommendationKind().notNull(),
    // Set only for low_exam drafts.
    subjectId: integer().references(() => subjects.id),
    // Set only for never_participated drafts (the term-start suggestion).
    termId: integer().references(() => terms.id),
    // Plain-language reason shown to every reviewer; never empty.
    reason: text().notNull(),
    status: recommendationStatus().notNull().default("pending"),
    // Suggested mentor; needs a coordinator's confirmation before the student sees it.
    mentorId: integer().references(() => mentors.id),
    mentorConfirmedBy: integer().references(() => users.id),
    mentorConfirmedAt: timestamp({ withTimezone: true }),
    // Edit lock: while set, automatic updates add a note instead.
    lockedBy: integer().references(() => users.id),
    lockedAt: timestamp({ withTimezone: true }),
    reviewedBy: integer().references(() => users.id),
    reviewedAt: timestamp({ withTimezone: true }),
    rejectionReason: text(),
    ...timestamps,
  },
  (t) => [
    check("drafts_reason_present", sql`char_length(btrim(${t.reason})) > 0`),
    check(
      "drafts_subject_matches_kind",
      sql`(${t.kind} = 'low_exam') = (${t.subjectId} is not null)`,
    ),
    check(
      "drafts_term_matches_kind",
      sql`(${t.kind} = 'never_participated') = (${t.termId} is not null)`,
    ),
    check(
      "drafts_review_matches_status",
      sql`(${t.status} = 'pending') = (${t.reviewedBy} is null and ${t.reviewedAt} is null)`,
    ),
    check(
      "drafts_rejection_reason",
      sql`(${t.status} = 'rejected') = (${t.rejectionReason} is not null and char_length(btrim(${t.rejectionReason})) > 0)`,
    ),
    check(
      "drafts_mentor_only_for_exams",
      sql`${t.mentorId} is null or ${t.kind} = 'low_exam'`,
    ),
    check(
      "drafts_mentor_confirmation",
      sql`(${t.mentorConfirmedBy} is null) = (${t.mentorConfirmedAt} is null) and (${t.mentorConfirmedBy} is null or ${t.mentorId} is not null)`,
    ),
    check(
      "drafts_lock_pair",
      sql`(${t.lockedBy} is null) = (${t.lockedAt} is null) and (${t.lockedBy} is null or ${t.status} = 'pending')`,
    ),
    // At most one open draft per student and subject / extracurricular area.
    uniqueIndex("drafts_one_open_per_subject")
      .on(t.studentId, t.subjectId)
      .where(sql`${t.status} = 'pending' and ${t.kind} = 'low_exam'`),
    uniqueIndex("drafts_one_open_extracurricular")
      .on(t.studentId)
      .where(
        sql`${t.status} = 'pending' and ${t.kind} in ('low_extracurricular', 'never_participated')`,
      ),
    // One term-start club suggestion per student per term, whatever its outcome.
    uniqueIndex("drafts_one_never_participated_per_term")
      .on(t.studentId, t.termId)
      .where(sql`${t.kind} = 'never_participated'`),
    index("drafts_queue_idx").on(t.status, t.createdAt),
  ],
);

export const draftResources = pgTable(
  "draft_resources",
  {
    draftId: integer()
      .notNull()
      .references(() => recommendationDrafts.id),
    resourceId: integer()
      .notNull()
      .references(() => resources.id),
  },
  (t) => [primaryKey({ columns: [t.draftId, t.resourceId] })],
);

export const draftClubs = pgTable(
  "draft_clubs",
  {
    draftId: integer()
      .notNull()
      .references(() => recommendationDrafts.id),
    clubId: integer()
      .notNull()
      .references(() => clubs.id),
  },
  (t) => [primaryKey({ columns: [t.draftId, t.clubId] })],
);

// Added when a new low result arrives while the draft is locked for editing.
export const draftNotes = pgTable("draft_notes", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  draftId: integer()
    .notNull()
    .references(() => recommendationDrafts.id),
  body: text().notNull(),
  ...createdAt,
});
