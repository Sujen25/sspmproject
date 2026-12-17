import { timestamp } from "drizzle-orm/pg-core";

export const createdAt = {
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
};

export const timestamps = {
  ...createdAt,
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};
