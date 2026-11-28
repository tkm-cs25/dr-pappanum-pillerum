# 0001 — Neon Serverless Postgres and Drizzle ORM

**Status:** Accepted

We store all application and authentication data in **Neon Serverless Postgres** accessed via **Drizzle ORM** (`drizzle-orm/neon-http` with `@neondatabase/serverless`), replacing the earlier Supabase plan still mentioned in `README.md`. A single lazy singleton `getDb()` (`lib/db/index.ts`) exposes a real Drizzle instance (no JS `Proxy`) so Better Auth's Drizzle adapter can introspect schema tables directly, while `drizzle-kit` manages SQL migrations in `drizzle/`.

**Considered Options:**
- **Supabase (Postgres + Auth + Storage + RLS)** — unified BaaS, but couples schema, auth, and storage to Supabase-specific RLS policies and service-role keys.
- **Neon Postgres + Drizzle ORM (chosen)** — SQL-first TypeScript schema (`lib/db/schema/*`), zero-config serverless HTTP driver, and clean separation from auth and blob storage.

**Consequences:**
- Business invariants live in Postgres constraints (`pgEnum`, composite unique indexes) and application services (`lib/services/*`) rather than database RLS policies.
- `neon-http` is stateless per query; multi-statement interactive transactions require switching to the WebSocket Pool driver if needed later.

**Reversal Condition:** If the app later needs real-time DB subscriptions or row-level multi-tenant isolation enforced inside Postgres, evaluate migrating to a pooled driver or Supabase.
