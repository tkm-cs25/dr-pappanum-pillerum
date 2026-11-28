# 0002 — Better Auth with Database-Hook Batch Allowlist

**Status:** Accepted

Authentication and authorization use **Better Auth** (`lib/auth/index.ts`, mounted at `app/api/auth/[...all]/route.ts`) backed by our Neon Postgres tables via `drizzleAdapter`, supporting email/password and optional Google OAuth. Every new account is hard-gated inside `databaseHooks.user.create.before` against `batch_allowlist`, which rejects unlisted emails and assigns `user.role` (`batchmate` | `steward`, `input: false`) directly from the allowlist entry.

**Considered Options:**
- **Hosted Auth (Clerk / Supabase Auth)** — faster prebuilt UI, but introduces external user stores, webhook sync for roles/allowlists, and vendor lock-in.
- **Better Auth + Postgres Allowlist Hook (chosen)** — user/session tables live alongside domain tables in Neon, enabling synchronous allowlist enforcement and zero per-MAU fees.

**Consequences:**
- Auth tables use `text` primary keys (Better Auth convention) while domain tables use `uuid` primary keys; foreign keys to `user.id` must remain `text`.
- Access control is enforced in server-side guards (`getSession`, `requireBatchmate`, `requireSteward` in `lib/auth/session.ts`) rather than Postgres RLS.

**Reversal Condition:** If self-managing password resets, OAuth providers, or session security becomes a maintenance burden, migrate to a managed auth provider.
