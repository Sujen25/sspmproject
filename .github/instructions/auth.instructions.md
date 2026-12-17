---
applyTo: "**/*.{ts,tsx,js,jsx}"
---

# Authentication

- Clerk is the only authentication and identity provider for this app. Use the existing `@clerk/nextjs` integration; do not add another auth provider, implement custom authentication/session handling, or use database-backed auth such as Neon Auth.
- Before generating or changing any Clerk-related code, consult and follow `.agents/skills/clerk-nextjs-patterns/SKILL.md`. Read the relevant reference files it identifies for the task, especially for route protection, Server Actions, API handlers, caching, and server/client auth.
- Keep Clerk's `clerkMiddleware()` bare in the Next.js 16 `proxy.ts`. Enforce access in each protected page, Route Handler, and Server Function with the current Clerk patterns; do not rely on middleware alone to authorize resources.
- Use Clerk's server APIs in Server Components and server code, and its client hooks/components in Client Components. Follow the skill's async API and Cache Components guidance.
- Protect every mutation and resource access on the server. Return the appropriate unauthenticated or unauthorized response for API requests; never treat client-side visibility checks as authorization.
- Do not introduce parallel identity sources. Use Clerk user and organization identifiers when associating app data with an authenticated user or organization.
