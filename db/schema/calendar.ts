import { sql } from "drizzle-orm";
import {
  check,
  date,
  integer,
  primaryKey,
  smallint,
  text,
} from "drizzle-orm/pg-core";
import { createdAt } from "./columns";
import { pgTable } from "./table";

// Published BS calendar. Month lengths come from data, not a formula.
// Dates are stored as Gregorian `date`; startsOn anchors each BS month.
export const bsMonths = pgTable(
  "bs_months",
  {
    bsYear: smallint().notNull(),
    // 1 = Baisakh ... 12 = Chaitra
    bsMonth: smallint().notNull(),
    daysInMonth: smallint().notNull(),
    startsOn: date({ mode: "string" }).notNull().unique(),
  },
  (t) => [
    primaryKey({ columns: [t.bsYear, t.bsMonth] }),
    check("bs_months_month_range", sql`${t.bsMonth} between 1 and 12`),
    check("bs_months_days_range", sql`${t.daysInMonth} between 29 and 32`),
  ],
);

// One row per closed date; the admin screen expands multi-day holidays.
export const schoolHolidays = pgTable("school_holidays", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  date: date({ mode: "string" }).notNull().unique(),
  name: text().notNull(),
  ...createdAt,
});
