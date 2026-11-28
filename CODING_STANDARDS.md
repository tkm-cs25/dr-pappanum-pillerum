# Coding Standards

Judgment rules for **Kahanni** (`dr-pappanum-pillerum`) that deterministic tools (`typecheck`, `lint`, `test`) cannot enforce on their own.

## 1. Domain Language

- Use canonical terms from [GLOSSARY.md](GLOSSARY.md) in new code, UI copy, tests, and PR descriptions (`Batchmate`, `Steward`, `Allowlist`, `Profile`, `Tagline`, `Album`, `Photo`, `Milestone`, `Award Category`, `Nomination`, `Vote`, `Confession`, `Guestbook Note`, `Time Capsule Letter`, `Project`, `Moderation`).
- Never use section names (`People`, `Memory Lane`, `Our Journey`, `Hall of Fame`, `Steward Desk`) to name individual domain items, and avoid banned synonyms (`admin`, `moderator`, `student_profile`, `whitelist`, `memory` for a photo).

## 2. Layer Boundaries

- **Pages (`app/**/page.tsx`)** are async Server Components that read directly from `lib/services/*` and pass plain serializable data to Client Components (`components/*`).
- **Mutations (`lib/actions/*`)** are thin `"use server"` wrappers:
  1. Enforce auth first (`requireBatchmate()` or `requireSteward()` from `lib/auth/session.ts`).
  2. Delegate validation and persistence to `lib/services/*`.
  3. Call `revalidatePath(...)` for affected routes.
  4. Catch errors with `toActionError(err)` and return `ActionResult<T>` — never throw raw errors across the Server Action boundary.
- **Services (`lib/services/*`)** own all Zod validation, business invariants, and Drizzle queries. Keep them decoupled from Next.js request/cache APIs (`headers`, `revalidatePath`) so they remain directly testable.

## 3. Auth, Allowlist, and Moderation Invariants

- Every new account must pass the Better Auth `batch_allowlist` hook (ADR 0002); never bypass it or accept client-supplied roles.
- Every Batchmate-submitted entity (`Profile`, `Photo`, `Milestone`, `Confession`, `Guestbook Note`, `Time Capsule Letter`, `Nomination`, `Project`) defaults to `status = "pending"` and must be excluded from public reads until a Steward approves it (ADR 0003).
- **Confession anonymity is strict:** never store `user_id` on `confessions`, and never return `rateLimitHash` in any public or Steward query.
- **Time Capsule sealing:** public queries must only return letters that are `approved`, `isPublicOnReveal = true`, and `revealAt <= now`.

## 4. Input Validation, Security, and Errors

- Validate all untrusted inputs with Zod inside `lib/services/*` (including IDs and enum discriminators passed to Server Actions).
- Restrict user-supplied URLs (`avatarUrl`, socials, `repoUrl`, `liveUrl`, `blobUrl`) to `http:` / `https:` schemes; validate Vercel Blob URLs against the expected host and `ALLOWED_UPLOAD_PREFIXES`.
- Throw typed `DomainError` subclasses (`lib/db/errors.ts`) for expected failures (`ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `RateLimitError`). Never leak raw database or runtime error messages to clients.

## 5. Database and Schema Conventions

- Access Neon Postgres exclusively through the lazy `getDb()` singleton (`lib/db/index.ts`, ADR 0001). Never instantiate a second Drizzle client or import `db` eagerly at module load.
- Auth tables use `text` primary keys (Better Auth convention); domain tables use `uuid` primary keys. Foreign keys referencing `user.id` must be `text`.
- Enforce uniqueness and tallies in Postgres (`uniqueIndex`, `count()`, `onConflictDoUpdate`) rather than read-modify-write loops in JS.

## 6. Testing Discipline

- Write behavioral tests at **public seams** (`lib/services/*`, `lib/auth/*`, route handlers) rather than private helpers.
- Prefer real Neon/Drizzle integration over mocks; never mock internal modules or pure functions.
- Every test must be able to fail if the feature is deleted, assert observable behavior (not implementation details), and clean up all inserted rows in `afterAll`.
- Name tests `test_<behavior>_<condition>_<expected>` using domain terminology from `GLOSSARY.md`.
