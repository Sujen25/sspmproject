import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  numeric,
  smallint,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";
import {
  smsApprovalStatus,
  smsBatchStatus,
  smsDeliveryResult,
  smsSendState,
} from "./enums";
import { createdAt, timestamps } from "./columns";
import { bsMonths } from "./calendar";
import { users } from "./people";
import { pgTable } from "./table";

// One batch per BS month, built in the first week of the following month.
export const smsBatches = pgTable(
  "sms_batches",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    bsYear: smallint().notNull(),
    bsMonth: smallint().notNull(),
    status: smsBatchStatus().notNull().default("open"),
    approvedBy: integer().references(() => users.id),
    approvedAt: timestamp({ withTimezone: true }),
    // Drives the daily reminder while the batch stays open.
    lastRemindedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    unique().on(t.bsYear, t.bsMonth),
    foreignKey({
      name: "sms_batches_bs_month_fkey",
      columns: [t.bsYear, t.bsMonth],
      foreignColumns: [bsMonths.bsYear, bsMonths.bsMonth],
    }),
    check(
      "sms_batches_approval_matches_status",
      sql`(${t.status} = 'approved') = (${t.approvedBy} is not null and ${t.approvedAt} is not null)`,
    ),
  ],
);

export const smsMessages = pgTable(
  "sms_messages",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    batchId: integer()
      .notNull()
      .references(() => smsBatches.id),
    studentId: integer()
      .notNull()
      .references(() => users.id),
    // Figures frozen when the batch was built, so the list stays explainable.
    percentage: numeric({ precision: 5, scale: 2 }).notNull(),
    daysPresent: smallint().notNull(),
    daysAbsent: smallint().notNull(),
    daysNotRecorded: smallint().notNull().default(0),
    // Set when the coordinator included the student despite unrecorded days.
    unrecordedOverriddenBy: integer().references(() => users.id),
    body: text().notNull(),
    approvalStatus: smsApprovalStatus().notNull().default("pending"),
    approvedBy: integer().references(() => users.id),
    approvedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    unique().on(t.batchId, t.studentId),
    // Printable ASCII only and one segment, so no Unicode surcharge.
    check(
      "sms_messages_body_single_segment",
      sql`char_length(${t.body}) between 1 and 160 and ${t.body} ~ '^[ -~]+$'`,
    ),
    check(
      "sms_messages_counts",
      sql`${t.daysPresent} >= 0 and ${t.daysAbsent} >= 0 and ${t.daysNotRecorded} >= 0 and ${t.percentage} between 0 and 100`,
    ),
    check(
      "sms_messages_approval_matches_status",
      sql`(${t.approvalStatus} = 'approved') = (${t.approvedBy} is not null and ${t.approvedAt} is not null)`,
    ),
  ],
);

// One row per message per phone number. The unique key plus send_state make
// retries idempotent: a row already marked sent is never sent again.
export const smsDeliveries = pgTable(
  "sms_deliveries",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    messageId: integer()
      .notNull()
      .references(() => smsMessages.id),
    // Number as it was when sent; guardian numbers can change later.
    phone: text().notNull(),
    sendState: smsSendState().notNull().default("pending"),
    isTest: boolean().notNull().default(true),
    providerMessageId: text(),
    sentAt: timestamp({ withTimezone: true }),
    deliveryResult: smsDeliveryResult().notNull().default("unknown"),
    resultAt: timestamp({ withTimezone: true }),
    failureReason: text(),
    ...createdAt,
  },
  (t) => [
    unique().on(t.messageId, t.phone),
    check(
      "sms_deliveries_sent_has_time",
      sql`(${t.sendState} = 'sent') = (${t.sentAt} is not null)`,
    ),
    check(
      "sms_deliveries_result_needs_sent",
      sql`${t.deliveryResult} = 'unknown' or ${t.sendState} = 'sent'`,
    ),
    index("sms_deliveries_state_idx").on(t.sendState),
  ],
);
