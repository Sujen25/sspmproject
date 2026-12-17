import { snakeCase } from "drizzle-orm/pg-core";

// Maps camelCase TypeScript keys to snake_case SQL column names.
export const pgTable = snakeCase.table;
