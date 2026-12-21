# Backend Instructions

## Technology

- Use Next.js as the backend for all server-side functionality, including data access, mutations, and API endpoints.
- Do not add a separate backend framework, standalone API server, or additional runtime for server-side logic.
- Follow the existing Next.js App Router and TypeScript conventions in this repository.
- Read the installed Next.js documentation in `node_modules/next/dist/docs/` before writing backend code, and follow its current APIs over remembered ones.

## Server Logic Placement

- Use Server Actions for application data mutations invoked from the UI.
- Use Route Handlers (`app/**/route.ts`) only for HTTP endpoints that must be called by external clients, webhooks, or non-React consumers.
- Use Server Components to read application data for rendering.
- Put database access in focused helpers in the repository-root `data/` directory. Server Actions, Route Handlers, and Server Components must call these helpers rather than querying the database directly.

## Validation and Security

- Validate every request body, search parameter, route parameter, and Server Action argument with a schema (Zod) before use. Treat all client-provided values as untrusted.
- Authenticate and authorize every mutation and resource access on the server, using Clerk as described in the authentication instructions. Do not rely on client-side checks or middleware alone.
- Return appropriate HTTP status codes from Route Handlers (for example `400` for invalid input, `401` for unauthenticated requests, `403` for unauthorized requests, and `404` for missing resources).
- Never expose secrets, credentials, environment variables, or unrestricted database records in responses.

## Data and Errors

- Keep database queries and schema access inside `data/` helpers. Do not execute raw SQL outside those helpers.
- Let validation, authorization, and database failures surface through the app's normal error handling. Do not silently swallow errors or return success-shaped fallback data.
- Keep responses limited to the data the caller needs.

## Implementation Requirements

- Use explicit parameter and return types for backend functions and helpers.
- Keep backend modules small and focused on one responsibility, and reuse existing helpers before adding new ones.
- Keep Node.js-only code out of Client Components. Mark server-only modules appropriately so they cannot be bundled into the browser.
