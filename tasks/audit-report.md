# Onboarding Audit Report — `dr-pappanum-pillerum`

**Date:** 2026-11-28  
**Stack:** Next.js 15 (App Router), React 19, TypeScript 5.8, Tailwind CSS 4, Neon Postgres + Drizzle ORM, Better Auth, Vercel Blob

---

## 1. Missing Foundation Docs

- **Missing:** `GLOSSARY.md`, `docs/adr/`, `CODING_STANDARDS.md`, `AGENTS.md`, and `CLAUDE.md` are all absent (no `AGENTS.md` bloat yet—clean slate to keep it lean).
- **Existing docs:**
  - `README.md` (61 lines) — **stale**: still describes Stage 1–2 placeholder UI and planned Supabase (`SUPABASE_SERVICE_ROLE_KEY`), while the working tree has migrated to Neon + Drizzle + Better Auth + Vercel Blob.
  - `docs/BRAND_GUIDELINES.md` (133 lines) — current brand/UI spec.
  - `tasks/2026-11-28-neon-backend-and-memory-book.plan.md` (294 lines) — backend implementation plan.

---

## 2. Missing Deterministic Guardrails

- **Strict typing:** `tsconfig.json` enables `"strict": true` and has **0** `any` leaks, `@ts-ignore`, `@ts-expect-error`, or `eslint-disable` comments across all 80 code files. Missing stricter flags (`noUncheckedIndexedAccess`, `noImplicitReturns`, `noUnusedLocals`) and missing a `typecheck` (`tsc --noEmit`) script in `package.json`.
- **Linter / Formatter:** `eslint.config.mjs` is present (`next/core-web-vitals` + `next/typescript`), but there is **no formatter** (no Prettier, Biome, or `.editorconfig`) and no `format` / `format:check` scripts.
- **Test runner:** `vitest.config.ts` is configured with **7 Node integration tests** in `tests/` (running serially against Neon/Better Auth), but there are **no component/DOM tests** (jsdom / React Testing Library) and **no E2E tests** (Playwright).
- **Pre-commit hooks:** **Missing** (no Husky, `lint-staged`, `lefthook`, or `.pre-commit-config.yaml`).
- **CI workflows:** **Missing** (no `.github/workflows/*` and no `vercel.json`).

---

## 3. Real Bugs & Security Risks

1. **[High] Pre-registration account & `steward` takeover**  
   - `lib/auth/index.ts:21-24`, `lib/auth/index.ts:47-66`, `lib/auth/allowlist.ts:18-32`, `lib/db/seed.ts:36-39`  
   - Email/password signup does not require email verification and never validates `batch_allowlist.inviteCode`. Anyone knowing an unclaimed allowlisted email (including seeded `steward@tkmce.ac.in`) can register first and claim that role.

2. **[High] Stored XSS via `javascript:` URLs + blind moderation**  
   - `lib/services/people.ts:14-16`, `lib/services/awards-projects.ts:24-25`, `app/people/[slug]/page.tsx:48-68`, `app/projects/page.tsx:43-48`, `app/admin/page.tsx:36-93`  
   - Zod v4 `z.string().url()` accepts `javascript:` and `data:` URIs, which are rendered directly into `<a href>` while hidden from stewards in the moderation queue (`app/admin/page.tsx`).

3. **[High] `<Image>` runtime crash on Blob photos + unvalidated `blobUrl` injection**  
   - `next.config.ts:3`, `components/memory-gallery.tsx:33,66`, `lib/services/memories.ts:101-121`  
   - `next.config.ts` only permits `images.unsplash.com` (missing `*.public.blob.vercel-storage.com`), crashing `MemoryGallery` on approved uploads. `submitPhoto` also accepts arbitrary client-supplied `blobUrl`/`blobPathname` without verifying the Vercel Blob hostname or `ALLOWED_UPLOAD_PREFIXES`.

4. **[Medium] Weak/empty HMAC secret fallback for confessions**  
   - `lib/services/community.ts:28-32`, `lib/db/load-env.ts:14`  
   - Uses `??` (so empty `CONFESSION_HASH_SECRET=""` is kept) and falls back to `"kahanni-dev-secret"`, making daily `rateLimitHash` offline brute-forceable if exposed.

5. **[Medium] TOCTOU race in daily confession rate limit**  
   - `lib/services/community.ts:47-70`  
   - Separate `count()` and `insert()` without a transaction/lock lets concurrent requests bypass the 5-per-day cap.

6. **[Medium] Unvalidated Server Action inputs (`moderateEntity`, `castAwardVote`)**  
   - `lib/actions/admin.ts:8-15`, `lib/services/admin.ts:81-110`, `lib/actions/awards-projects.ts:23-32`, `lib/services/awards-projects.ts:99-141`  
   - Missing Zod/UUID/enum validation and missing `Object.hasOwn` check on `tableMap[entity]`, causing unhandled DB/runtime exceptions on malformed payloads.

7. **[Medium] Inflated album photo counts**  
   - `lib/services/memories.ts:83-99`  
   - `listAlbumsWithPhotoCounts` joins `photos` without filtering `status = "approved"`, counting pending and rejected photos as `approvedPhotoCount`.

8. **[Low] Profile edits silently wipe `avatarUrl`**  
   - `lib/actions/people.ts:16`, `lib/services/people.ts:93`, `components/profile-form.tsx`  
   - `ProfileForm` renders no `avatarUrl` field, so `upsertStudentProfile` overwrites existing avatars with `null` on every save.

9. **[Low] Blob upload route leaks raw error messages & blocks Vercel webhook callback**  
   - `app/api/uploads/blob/route.ts:13,38-41`  
   - Unconditional `requireBatchmate()` rejects Vercel Blob's unauthenticated `blob.upload-completed` callback with `401`, and non-`DomainError` catches return raw `err.message`.

---

## 4. Hotspot Summary

*(Note: `git log` has only **6 commits** total; a large full-stack backend/UI implementation currently sits uncommitted in the working tree.)*

Top 3 most-churned / monolithic code files (excluding binary assets in `public/`):

1. `components/tkm-scroll-entrance.tsx` — **5 commits**, **756 lines** (touched in 5 of 6 commits; mixes canvas frame scrubbing, Web Audio synthesis, autoplay gesture unlocking, and audio race-condition fixes; dirty in working tree).
2. `app/page.tsx` — **2 commits**, **272 lines** (landing page composition; dirty in working tree).
3. `app/globals.css` — **1 commit**, **2,055 lines** (monolithic global stylesheet; dirty in working tree).

---

## Recommended Order of Attack

1. **Fix the 3 High-severity bugs before committing/deploying the working tree:**
   - Enforce `inviteCode` validation or email verification on signup.
   - Restrict all user-submitted URLs to `http:`/`https:` and surface full content/links in `app/admin/page.tsx`.
   - Add `*.public.blob.vercel-storage.com` to `next.config.ts` and validate `blobUrl`/prefix in `submitPhoto`.
2. **Harden the Medium/Low data integrity issues:**
   - Fail fast on missing/empty `CONFESSION_HASH_SECRET`.
   - Add Zod validation + `Object.hasOwn` checks to `moderateEntity` and `castAwardVote`.
   - Filter `status = "approved"` in `listAlbumsWithPhotoCounts`.
   - Preserve existing `avatarUrl` on profile edits.
   - Fix `/api/uploads/blob` callback auth and sanitize unexpected errors.
3. **Add deterministic CI & local guardrails:**
   - Add `typecheck` script + `noUncheckedIndexedAccess`.
   - Configure Prettier + Husky/`lint-staged`.
   - Add a GitHub Actions workflow running `lint`, `typecheck`, `test`, and `build`.
4. **Add lean foundation docs & refactor hotspots:**
   - Update `README.md` to reflect Neon/Drizzle/Better Auth/Vercel Blob.
   - Create concise `AGENTS.md`, `CODING_STANDARDS.md`, `GLOSSARY.md`, and `docs/adr/` (starting with ADR-001 on the Neon/Better Auth/Vercel Blob stack).
   - Split `components/tkm-scroll-entrance.tsx` (audio engine vs. scroll canvas) before further feature churn.
