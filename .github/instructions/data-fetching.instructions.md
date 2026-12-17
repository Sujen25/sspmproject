---
applyTo: "{app,components,data}/**/*.{ts,tsx}"
---

# Data fetching

- Fetch application data only in React Server Components. Do not fetch data in Client Components, effects, client-side hooks, browser code, Route Handlers, or Server Actions. Keep components as Server Components unless client-side interactivity requires a narrow `"use client"` boundary.
- Put database query helpers in the repository-root `data/` directory. A Server Component must call the appropriate helper and use its returned data; do not put database access in the component.
- Keep Drizzle ORM and raw SQL out of Server Components. Import the database client and schema only from helper modules in `data/`; those helpers should encapsulate Drizzle queries and return the data needed by their callers.
- Keep helpers focused on application data needs, give them descriptive names, and use explicit parameter and return types. Reuse or extend an existing helper before adding a duplicate query.
- Pass only the data required for rendering across component boundaries. Do not expose secrets, credentials, or unrestricted database records to Client Components.
- Let query failures surface through the app's normal error handling. Do not silently swallow database errors or substitute success-shaped fallback data.
