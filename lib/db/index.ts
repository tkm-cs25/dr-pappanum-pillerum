import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";
import { MissingDatabaseUrlError } from "./errors";

/**
 * CONTRACT (lib/db/index.ts):
 * - GUARANTEES: Lazily returns a singleton Drizzle HTTP client for Neon Postgres;
 *   never throws at module import time during `next build` when DATABASE_URL is absent.
 * - EXPECTS: `process.env.DATABASE_URL` is configured at runtime.
 * - FAILURE BEHAVIOR: Throws `MissingDatabaseUrlError` on first `getDb()` call if unset.
 * - DOES NOT: Wrap the client in a JS Proxy (preserves Better Auth adapter introspection).
 */
function createDb() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new MissingDatabaseUrlError();
  }
  const sql = neon(url);
  return drizzle(sql, { schema });
}

export type KahanniDb = ReturnType<typeof createDb>;

let _db: KahanniDb | null = null;

export function getDb(): KahanniDb {
  if (!_db) {
    _db = createDb();
  }
  return _db;
}

export function resetDbForTests(): void {
  _db = null;
}
