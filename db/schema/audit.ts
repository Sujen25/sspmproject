import {
  bigint,
  index,
  integer,
  jsonb,
  text,
} from "drizzle-orm/pg-core";
import { createdAt } from "./columns";
import { users } from "./people";
import { pgTable } from "./table";

// Append-only by convention: the app only ever inserts here.
export const auditLog = pgTable(
  "audit_log",
  {
    id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    // Null for system actions such as the monthly cron job.
    actorId: integer().references(() => users.id),
    // Dotted verb, for example "mark.update" or "draft.reject".
    action: text().notNull(),
    entityType: text().notNull(),
    entityId: text().notNull(),
    before: jsonb(),
    after: jsonb(),
    ...createdAt,
  },
  (t) => [
    index("audit_log_entity_idx").on(t.entityType, t.entityId),
    index("audit_log_actor_idx").on(t.actorId, t.createdAt),
  ],
);
