---
applyTo: "{app,components,data}/**/*.{ts,tsx}"
---

# Data mutations

- Perform all application data mutations through Server Actions. Do not mutate application data directly from Client Components, Server Components, or Route Handlers.
- Call Server Actions from Client Components. Keep each action's arguments explicitly and strictly typed; do not use `FormData` as an action argument type.
- Validate every value received by a Server Action with a Zod schema before using it. Treat client-provided values as untrusted, even when TypeScript types are present.
- Keep Server Actions focused on validation, authorization, and orchestration. They must call a helper in the repository-root `data/` directory to perform database work.
- Put Drizzle ORM queries in focused helpers in `data/`. Helpers must wrap Drizzle queries and return the data needed by the action; reuse or extend an existing helper before adding a duplicate query.
- Server Actions must not import or interact with Drizzle directly and must not execute raw SQL. Keep database access and query construction inside `data/` helpers.
- Enforce authentication and authorization on the server for every mutation. Do not rely on client-side checks to authorize an action.
- Let validation, authorization, and database failures surface through the app's normal error handling. Do not silently swallow errors or return success-shaped fallback data.
