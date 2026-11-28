# Implementation Plan: KAHANNI Neon Postgres Backend & Digital Memory Book

- **Date:** 2026-11-28
- **Status:** Draft — Pending Assumption & Seam Confirmation
- **Target Neon Organization:** `TKMCE25` (`org-summer-thunder-85980077`)
- **Target Neon Project:** `KAHAANI` (`orange-rice-08929178`, PostgreSQL 18, `aws-us-east-1`)
- **Neon Branch Strategy:** Create `development` branch from `production` (`br-cool-moon-bb7i7noe`) for local dev, migrations, and integration tests; promote tested SQL migrations to `production` on release.

---

## 1. Domain Language & Settled Decisions

- **Batchmate:** A verified member of the 2025 B.Tech CSE batch (TKMCE) whose email is on the `batch_allowlist` (or redeemed an active invite code) and has a Better Auth account (`role = 'batchmate'`).
- **Steward (Admin):** A privileged Batchmate (`role = 'steward'`) with access to `/admin` moderation queues, allowlist/invite management, and award/timeline curation.
- **Moderation Status:** `pending | approved | rejected` — all community-submitted content defaults to `pending` and is hidden from public reads until a Steward marks it `approved`.
- **True Anonymity (Confessions):** Confessions require an authenticated Batchmate session to submit (preventing spam), but `confessions` rows **never store `user_id`**. Rate limiting uses a one-way HMAC-SHA256 hash (`rate_limit_hash`) derived from `user_id + UTC day + server secret`.
- **Time Capsule:** A letter written by a signed-in Batchmate with a `reveal_at` timestamp. Stored privately; public/batch reads filter `status = 'approved' AND reveal_at <= now()`.

---

## 2. Architecture & Data Model Backbone

### 2.1 Layer Stack

```
Next.js 15 App Router (RSC pages + loading.tsx + Client Forms)
        │
        ▼
Route Handlers (/api/auth/[...all], /api/uploads/blob) & Server Actions (lib/actions/*)
        │
        ▼
Domain Services (lib/services/*)  ←── Primary Test Seam
   ├── Auth & RBAC Guard (lib/auth/session.ts — React.cache deduplicated)
   ├── Moderation & Community Service
   ├── Directory, Albums & Journey Service
   └── Hall of Fame & Time Capsule Service
        │
        ▼
Data Layer (lib/db/index.ts — lazy getDb(), Drizzle ORM + @neondatabase/serverless)
        │
        ├── Neon Postgres 18 (KAHAANI: development / production branches)
        └── Vercel Blob (@vercel/blob — portraits, album photos, project thumbnails)
```

### 2.2 Drizzle Schema (`lib/db/schema/`)

Split cleanly by concern under `lib/db/schema/` and re-exported from `lib/db/schema/index.ts`:

1. **Auth & Access (`auth.ts`)**
   - Better Auth core tables: `user` (extended with `role: 'batchmate' | 'steward'`), `session`, `account`, `verification`.
   - `batch_allowlist`: `id`, `email` (unique, lowercased), `roll_number` (unique, nullable), `full_name`, `invite_code` (unique, nullable), `claimed_by_user_id` (FK → `user.id`, nullable), `created_at`.
2. **People & Profiles (`people.ts`)**
   - `student_profiles`: `id`, `user_id` (unique FK → `user.id`), `slug` (unique), `display_name`, `nickname`, `role_tagline`, `bio`, `avatar_url`, `accent_color` (`sage | clay | blue | rose`), `socials_json` (validated JSONB: github, linkedin, instagram), `consent_approved` (boolean, default `false`), `status` (`pending | approved | rejected`), `created_at`, `updated_at`.
3. **Memories & Albums (`memories.ts`)**
   - `albums`: `id`, `slug` (unique), `title`, `description`, `category`, `event_date`, `cover_photo_url`, `created_by` (FK → `user.id`), `created_at`.
   - `photos`: `id`, `album_id` (FK → `albums.id`, cascade), `uploaded_by` (FK → `user.id`), `blob_url`, `blob_pathname`, `caption`, `shape` (`tall | wide | square`), `taken_at`, `status` (`pending | approved | rejected`), `moderated_by` (FK → `user.id`, nullable), `created_at`.
4. **Journey Timeline (`journey.ts`)**
   - `milestones`: `id`, `title`, `summary`, `event_date`, `display_date_label`, `category`, `cover_url`, `created_by` (FK → `user.id`), `status` (`pending | approved | rejected`), `created_at`.
5. **Hall of Fame (`awards.ts`)**
   - `award_categories`: `id`, `slug` (unique), `title`, `subtitle`, `display_order`, `voting_open` (boolean, default `true`), `created_at`.
   - `award_nominations`: `id`, `category_id` (FK → `award_categories.id`, cascade), `nominee_profile_id` (FK → `student_profiles.id`, cascade), `reason`, `nominated_by` (FK → `user.id`), `status` (`pending | approved | rejected`), `created_at`. Unique constraint `(category_id, nominee_profile_id)`.
   - `award_votes`: `id`, `category_id` (FK → `award_categories.id`, cascade), `nomination_id` (FK → `award_nominations.id`, cascade), `voter_user_id` (FK → `user.id`), `created_at`. **Unique constraint `(category_id, voter_user_id)`** enforces 1 vote per batchmate per category at the database level.
6. **Community (`community.ts`)**
   - `confessions`: `id`, `body` (text, 10–1000 chars), `note_color` (`yellow | pink | green`), `rate_limit_hash` (text, indexed — **no `user_id` column**), `status` (`pending | approved | rejected`), `moderated_by` (FK → `user.id`, nullable), `created_at`.
   - `guestbook_entries`: `id`, `author_user_id` (FK → `user.id`), `author_display_name`, `message` (text, 5–800 chars), `status` (`pending | approved | rejected`), `moderated_by` (FK → `user.id`, nullable), `created_at`.
   - `time_capsule_letters`: `id`, `author_user_id` (FK → `user.id`), `recipient_label`, `title`, `body`, `reveal_at` (timestamptz), `is_public_on_reveal` (boolean, default `true`), `status` (`pending | approved | rejected`), `created_at`.
7. **Projects (`projects.ts`)**
   - `projects`: `id`, `slug` (unique), `title`, `tagline`, `description`, `category`, `repo_url`, `live_url`, `thumbnail_url`, `created_by` (FK → `user.id`), `status` (`pending | approved | rejected`), `created_at`.
   - `project_members`: `project_id` (FK → `projects.id`, cascade), `profile_id` (FK → `student_profiles.id`, cascade), primary key `(project_id, profile_id)`.

### 2.3 Component Contracts

#### `lib/db/index.ts` — Database Client
- **GUARANTEES:** Returns a singleton Drizzle HTTP client (`drizzle-orm/neon-http`) lazily initialized via `getDb()`. Never throws at module import time during `next build` when `DATABASE_URL` is absent.
- **EXPECTS:** `process.env.DATABASE_URL` is set at request/migration runtime.
- **FAILURE BEHAVIOR:** Throws `MissingDatabaseUrlError` on first `getDb()` call if `DATABASE_URL` is unset.
- **DOES NOT:** Wrap the DB instance in a JS `Proxy` (breaks Better Auth adapter introspection).

#### `lib/auth/session.ts` — Request-Deduplicated Auth & RBAC
- **GUARANTEES:** `getSession()` is wrapped in `React.cache()` so multiple RSCs/actions in one request perform at most one session lookup. `requireBatchmate()` and `requireSteward()` return typed session objects or throw `UnauthorizedError` / `ForbiddenError`.
- **EXPECTS:** Valid Better Auth cookies on incoming request headers.
- **FAILURE BEHAVIOR:** Unauthenticated → `UnauthorizedError`; wrong role → `ForbiddenError`; email not in `batch_allowlist` during signup hook → rejects signup with `AllowlistDeniedError`.
- **DOES NOT:** Expose `user` records or allowlist emails to unauthenticated callers.

#### `lib/services/moderation.ts` — Moderation & Community
- **GUARANTEES:** Public read queries strictly filter `status = 'approved'` (and `reveal_at <= now()` for time capsules). `submitConfession()` strips `user_id` before insert and enforces daily rate limit via `rate_limit_hash` (`COUNT(*) < 5` per UTC day). `moderateItem()` updates status and records `moderated_by` atomically.
- **EXPECTS:** Validated Zod input; authenticated session for all writes; Steward role for `moderateItem()`.
- **FAILURE BEHAVIOR:** Rate limit exceeded → `RateLimitError`; invalid status transition → `ValidationError`.
- **DOES NOT:** Return `rate_limit_hash` or `pending`/`rejected` rows from any public query.

#### `app/api/uploads/blob/route.ts` — Vercel Blob Upload Token Endpoint
- **GUARANTEES:** Verifies `requireBatchmate()` before issuing a Vercel Blob client-upload token; enforces `image/jpeg`, `image/png`, `image/webp`, max 8 MB, and deterministic folder prefixes (`avatars/`, `memories/`, `projects/`).
- **EXPECTS:** Authenticated Batchmate request with upload purpose metadata.
- **FAILURE BEHAVIOR:** Rejects unauthenticated requests (`401`) or disallowed MIME/size (`400`).
- **DOES NOT:** Write DB rows directly (returns `blob.url` + `pathname` to the calling Server Action).

---

## 3. Orchestration Flows

### 3.1 Authenticated Signup (Allowlist-Gated)
`SignUpForm` → `Better Auth /api/auth/sign-up` → `databaseHooks.user.create.before` → query `batch_allowlist` by lowercased email (or invite code) → allow & mark `claimed_by_user_id` OR reject `403` → session cookie issued → redirect to `/people` (create/claim profile).

### 3.2 Photo Upload & Moderation
`MemoryUploadForm` → `upload()` (`@vercel/blob/client`) → `/api/uploads/blob` (verifies Batchmate + MIME/size) → Vercel Blob stores file → Server Action `submitPhotoAction()` validates with Zod & inserts `photos` row (`status = 'pending'`) → Steward opens `/admin` → `moderateItemAction('photo', id, 'approved')` → `revalidatePath('/memories')` & `revalidatePath('/')`.

### 3.3 Hall of Fame Voting (SQL-Side Aggregation)
`VoteButton` → `castVoteAction(categoryId, nominationId)` → `requireBatchmate()` → checks `award_categories.voting_open` → upserts/inserts into `award_votes` respecting unique `(category_id, voter_user_id)` → `/hall-of-fame` RSC queries tallies via SQL `COUNT(award_votes.id) GROUP BY nomination_id`.

---

## 4. Boundaries

### IN SCOPE
- Create `development` branch in Neon project `KAHAANI` (`orange-rice-08929178`) and configure pooled `DATABASE_URL` in `.env.local`.
- Remove `@supabase/ssr` and `@supabase/supabase-js`; install `@neondatabase/serverless`, `drizzle-orm`, `drizzle-kit`, `better-auth`, `@vercel/blob`, `zod`, `tsx`, `dotenv-cli`, and `vitest`.
- Full Drizzle schema + generated SQL migrations + idempotent seed script (allowlist seed, initial Steward, sample award categories).
- Better Auth setup (email/password + optional Google OAuth when env vars are set) with allowlist hook and `React.cache` session helper.
- Vercel Blob client-upload route and server validation.
- Live RSC + Server Action wiring for Homepage + all 9 sections (`/people`, `/people/[slug]`, `/memories`, `/journey`, `/hall-of-fame`, `/confessions`, `/guestbook`, `/projects`, `/time-capsule`, `/admin`), plus `loading.tsx` skeletons.
- Unit + Neon-dev integration tests for each vertical slice.

### OUT OF SCOPE
- Migrating any existing production data (the `KAHAANI` Neon DB is brand new).
- Push notifications, email digests, or scheduled cron emails for Time Capsule unlocks (Time Capsules unlock automatically via `reveal_at <= now()` query gating).
- Redesigning the visual design system, typography, or Framer Motion hero animations.
- Modifying Vercel production environment variables automatically until local + dev-branch verification passes.

### MUST NOT CHANGE
- Existing scrapbook design tokens (`#F6EEDC`, `#D9B98C`, `#A65E3F`, `#526B50`, `#34312D`) and CSS architecture in `app/globals.css`.
- Existing font setup and persistent shell in `app/layout.tsx`.
- Existing route URLs (`/`, `/people`, `/people/[slug]`, `/memories`, `/journey`, `/hall-of-fame`, `/confessions`, `/guestbook`, `/projects`, `/time-capsule`, `/admin`).

### MUST FOLLOW
- Lazy DB initialization (`getDb()`) — never top-level `neon(process.env.DATABASE_URL!)` and never a `Proxy` wrapper.
- Load initial page data in Server Components (no post-mount `useEffect` fetching for initial server-known data).
- Use SQL-side aggregation (`COUNT`, `GROUP BY`) for stats and Hall of Fame vote counts.
- Validate all inputs with Zod at Server Action / API boundaries; fail fast on invalid state.
- Never store `user_id` on `confessions` rows.
- Never commit `.env.local` or echo API keys/secrets in logs or repo files.

### Boundary Sanity Check
- **Root cause vs. symptom:** Replacing the dynamic catch-all `app/[section]/page.tsx` with dedicated route folders (`app/people/page.tsx`, `app/memories/page.tsx`, etc.) cuts *around* each domain concept instead of forcing 9 distinct interactive features through one generic `CollectionPage` switchboard.
- **Cleaner vs. messier:** Dedicated route folders + shared `ScrapbookPageShell` component + domain services in `lib/services/` is strictly cleaner and preserves every existing URL.

---

## 5. Pre-Decisions

1. **Decision:** Error handling in Server Actions & Services
   - **Options:** A) Silent fallback / return null, B) Typed domain errors caught at Server Action boundary and returned as `{ ok: false, error: string }`, C) Raw thrown exceptions
   - **Choice:** B
   - **Rationale:** Services fail fast with typed errors (`UnauthorizedError`, `ForbiddenError`, `ValidationError`, `RateLimitError`); Server Actions map them to clean UI feedback without leaking stack traces.

2. **Decision:** Replacing `app/[section]/page.tsx`
   - **Options:** A) Keep catch-all `[section]` with a giant switch, B) Replace with explicit route folders (`app/people/`, `app/memories/`, etc.) sharing a `ScrapbookShell` component
   - **Choice:** B
   - **Rationale:** Enables per-route `loading.tsx` skeletons, proper Next.js metadata, clean code splitting, and independent vertical slices without file conflicts.

3. **Decision:** Hall of Fame vote changes
   - **Options:** A) Vote once permanently (immutable), B) Allow changing vote while `voting_open = true` via `ON CONFLICT (category_id, voter_user_id) DO UPDATE`
   - **Choice:** B
   - **Rationale:** Prevents regret clicks while still strictly enforcing 1 vote per batchmate per category at the DB constraint level.

4. **Decision:** Confession rate-limit window
   - **Options:** A) No limit, B) 5 confessions per batchmate per UTC day via `HMAC-SHA256(secret, userId + ':' + YYYY-MM-DD)`
   - **Choice:** B
   - **Rationale:** Stops spam floods without storing `user_id` or enabling reverse lookup across days.

5. **Decision:** Empty-state fallback on Homepage before real data exists
   - **Options:** A) Hardcode demo cards forever, B) Query approved Neon rows; show a clean "Be the first to add..." scrapbook empty state when 0 approved rows exist
   - **Choice:** B
   - **Rationale:** Avoids fabricating fake students/content while keeping the scrapbook warm and inviting on day one.

---

## 6. Testing Strategy & Seams

- **Test runner:** `vitest` (fast TypeScript native tests via `npm test`).
- **Primary Test Seam (Highest, Fewest Seams):** Domain service functions in `lib/services/*` running against the real Neon `development` branch (or transactional rollback helper), with **only external boundaries mocked** (Vercel Blob upload token generation, OAuth provider callbacks, and `next/cache` `revalidatePath`).
  - *Catches:* Real PostgreSQL 18 constraints (unique votes, FK cascades, allowlist uniqueness), Drizzle query bugs, moderation filtering, confession anonymity, and Time Capsule `reveal_at` gating.
  - *Misses:* Browser CSS layout / Framer Motion visual polish (verified separately via `npm run build` and dev server smoke check).
- **Mandatory Feature Verification Test:** Every vertical slice includes at least one new test that exercises the new code path and fails if the implementation is removed.

---

## 7. Verification Checkpoints

| After Slice | Verify By | Fail Action |
|-------------|-----------|-------------|
| Task 1 (Neon dev branch + Drizzle + Prefactor) | `drizzle-kit push` succeeds on `development` branch; `npm test` DB healthcheck passes; `npm run build` succeeds without `DATABASE_URL` | Fix lazy DB init or connection string before proceeding |
| Task 2 (Better Auth + Allowlist) | Integration test proves allowlisted email signs up, non-allowlisted email is rejected (`403`), and `requireSteward` blocks normal batchmates | Fix auth hook / RBAC before building any write flows |
| Task 3 (People & Profiles) | Integration test proves profile creation → pending (hidden publicly) → Steward approval → visible at `/people/[slug]` | Fix moderation query filter before cloning pattern |
| Task 4 (Community: Confessions, Guestbook, Time Capsule) | Integration test proves confession row has no `user_id`, rate limit triggers on 6th post, and future Time Capsule is hidden until `reveal_at <= now()` | Fix privacy/gating logic immediately |
| Task 5 (Memories + Vercel Blob & Journey) | Route test proves unauthenticated upload is `401` and bad MIME is `400`; DB test proves album + approved photo flow | Fix upload guard before shipping |
| Task 6 (Hall of Fame & Projects) | Integration test proves duplicate vote in same category updates cleanly (never creates 2 votes) and SQL tally matches exact count | Fix unique constraint / SQL `GROUP BY` |
| Task 7 (Admin Control Room + Homepage Live Data) | Full `npm test`, `npm run lint`, and `npm run build` pass with zero errors | Root-cause before promoting migrations to `production` |

---

## 8. Migration & Rollback Notes

- **Removing Supabase:** Uninstall `@supabase/ssr` and `@supabase/supabase-js`, replace `.env.example` and `.env.local` keys with `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `CONFESSION_HASH_SECRET`, `BLOB_READ_WRITE_TOKEN` (and optional `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`).
- **Branch Promotion:** All schema changes are generated as versioned SQL files in `drizzle/` via `drizzle-kit generate`. Tested on Neon `development` branch first; promoted to `production` via `drizzle-kit migrate` only after all tests pass.
- **Rollback:** Neon supports instant point-in-time branch restore / reset on `production` if a migration ever needs reverting.
- **Security:** Rotate the Neon API key shared during setup in Neon Console after provisioning the `development` branch and pulling `DATABASE_URL`.

---

## 9. Acceptance Criteria

- [ ] `@supabase/*` packages and env placeholders are completely removed.
- [ ] Neon `KAHAANI` project has a `development` branch synced with all Drizzle tables; `production` remains untouched until explicitly promoted.
- [ ] `npm run build` succeeds even when `DATABASE_URL` is not set (lazy `getDb()`).
- [ ] Non-allowlisted emails cannot sign up; allowlisted batchmates can sign in; only Stewards can access `/admin` mutations.
- [ ] Confessions table contains zero user-identifying columns and enforces daily rate limits.
- [ ] Time Capsule letters with `reveal_at > now()` are never returned by public queries.
- [ ] Hall of Fame enforces 1 vote per batchmate per category at the DB constraint level and aggregates tallies in SQL.
- [ ] All 9 routes + `/people/[slug]` render live Neon data via RSCs with `loading.tsx` skeletons and zero post-mount `useEffect` initial fetches.
- [ ] Every vertical slice has a passing feature verification test (`npm test`), plus `npm run lint` and `npm run build` pass cleanly.

---

## 10. Task Breakdown (Vertical Smart-Zone Slices)

### Dependency Graph

```
Task 1 (Neon dev branch + Drizzle + Prefactor shell)
   │
   ▼
Task 2 (Better Auth + Allowlist + Steward RBAC + Login UI)
   │
   ├──────────────────┬──────────────────┬──────────────────┐
   ▼                  ▼                  ▼                  ▼
Task 3             Task 4             Task 5             Task 6
(People &          (Confessions,      (Memories +        (Hall of Fame
 Profiles +         Guestbook &        Vercel Blob +      & Projects +
 Avatar Upload)     Time Capsule)      Journey)           SQL Tallies)
   │                  │                  │                  │
   └──────────────────┴──────────────────┴──────────────────┘
                      │
                      ▼
Task 7 (Admin Moderation Control Room + Live Homepage + Final Verification)
```

### Task 1: Provision Neon `development` branch, Drizzle setup & prefactor page shell
- **Delivers:** Creates `development` branch in Neon `KAHAANI`, swaps Supabase deps for Neon + Drizzle + Vitest, creates build-safe `getDb()` + full Drizzle schema (`lib/db/schema/*`) + initial migration pushed to `development`, and extracts reusable `ScrapbookShell` component so subsequent vertical slices can replace `[section]` cleanly.
- **Files:** `package.json`, `.env.example`, `drizzle.config.ts`, `vitest.config.ts`, `lib/db/index.ts`, `lib/db/schema/*.ts`, `lib/db/seed.ts`, `components/scrapbook-shell.tsx`, `tests/db-health.test.ts`
- **Blocked by:** none
- **Agent:** builder
- **Verify:** `npx dotenv -e .env.local -- npx drizzle-kit push` succeeds, `npm test tests/db-health.test.ts` passes, `npm run build` passes.

### Task 2: Better Auth with Allowlist Gate, Steward RBAC & Auth UI
- **Delivers:** Batchmates on `batch_allowlist` can sign up and sign in via `/login` (email/password + Google OAuth ready); non-allowlisted emails are rejected; `getSession()` is `React.cache`-deduplicated; `SiteHeader` reflects signed-in state.
- **Files:** `lib/auth/index.ts`, `lib/auth/session.ts`, `lib/auth/client.ts`, `app/api/auth/[...all]/route.ts`, `app/login/page.tsx`, `components/site-header.tsx`, `tests/auth-allowlist.test.ts`
- **Blocked by:** Task 1
- **Agent:** builder
- **Verify:** `npm test tests/auth-allowlist.test.ts` proves allowlisted signup passes, non-allowlisted fails, and Steward guard blocks non-stewards.

### Task 3: People Directory & Student Profiles (Vertical Slice)
- **Delivers:** Batchmates can create/edit their own profile (with consent flag + avatar upload); approved profiles render live on `/people` and `/people/[slug]` with `loading.tsx` skeleton.
- **Files:** `lib/services/people.ts`, `lib/actions/people.ts`, `app/people/page.tsx`, `app/people/loading.tsx`, `app/people/[slug]/page.tsx`, `components/profile-form.tsx`, `tests/people.test.ts`
- **Blocked by:** Task 2
- **Agent:** builder
- **Verify:** `npm test tests/people.test.ts` proves pending profile is hidden publicly and visible after approval.

### Task 4: Community Wall — Confessions, Guestbook & Time Capsule (Vertical Slice)
- **Delivers:** Signed-in batchmates can submit truly anonymous confessions (rate-limited via HMAC hash, no `user_id`), guestbook notes, and future-dated Time Capsule letters; public pages render only approved (and unlocked) entries.
- **Files:** `lib/services/community.ts`, `lib/actions/community.ts`, `app/confessions/page.tsx`, `app/confessions/loading.tsx`, `app/guestbook/page.tsx`, `app/guestbook/loading.tsx`, `app/time-capsule/page.tsx`, `app/time-capsule/loading.tsx`, `components/community-forms.tsx`, `tests/community.test.ts`
- **Blocked by:** Task 2
- **Agent:** builder
- **Verify:** `npm test tests/community.test.ts` proves confession anonymity, rate-limit enforcement, and Time Capsule `reveal_at` gating.

### Task 5: Memories (Vercel Blob Uploads) & Journey Timeline (Vertical Slice)
- **Delivers:** Authenticated Vercel Blob upload route (`/api/uploads/blob`) with MIME/size guards, album + photo submission on `/memories`, and milestone submission/display on `/journey`.
- **Files:** `app/api/uploads/blob/route.ts`, `lib/services/memories.ts`, `lib/actions/memories.ts`, `app/memories/page.tsx`, `app/memories/loading.tsx`, `app/journey/page.tsx`, `app/journey/loading.tsx`, `components/memory-upload-form.tsx`, `tests/memories.test.ts`
- **Blocked by:** Task 2
- **Agent:** builder
- **Verify:** `npm test tests/memories.test.ts` proves upload auth/MIME validation and approved photo/milestone queries.

### Task 6: Hall of Fame (Nominations & Voting) & Projects Showcase (Vertical Slice)
- **Delivers:** Batchmates can nominate peers and cast/update 1 vote per award category (enforced by DB unique constraint + SQL `COUNT`/`GROUP BY` tallies), and submit/browse batch projects with team member links on `/projects`.
- **Files:** `lib/services/awards-projects.ts`, `lib/actions/awards-projects.ts`, `app/hall-of-fame/page.tsx`, `app/hall-of-fame/loading.tsx`, `app/projects/page.tsx`, `app/projects/loading.tsx`, `components/award-vote-card.tsx`, `tests/awards-projects.test.ts`
- **Blocked by:** Task 2, Task 3
- **Agent:** builder
- **Verify:** `npm test tests/awards-projects.test.ts` proves 1-vote-per-category constraint, vote switching, and accurate SQL tallies.

### Task 7: Admin Moderation Control Room, Live Homepage & Catch-All Cleanup
- **Delivers:** Steward-only `/admin` dashboard to approve/reject pending profiles, photos, milestones, confessions, guestbook notes, nominations, projects, and manage `batch_allowlist`; removes legacy `app/[section]/page.tsx`; wires `app/page.tsx` homepage previews to live approved Neon counts/records.
- **Files:** `lib/services/admin.ts`, `lib/actions/admin.ts`, `app/admin/page.tsx`, `app/admin/loading.tsx`, `components/admin-moderation-tabs.tsx`, `app/page.tsx`, delete `app/[section]/page.tsx`, `tests/admin-moderation.test.ts`
- **Blocked by:** Task 3, Task 4, Task 5, Task 6
- **Agent:** builder
- **Verify:** `npm test` (all slices green), `npm run lint`, and `npm run build` pass with zero errors.
