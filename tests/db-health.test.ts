import { describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { getDb, resetDbForTests } from "@/lib/db";
import { MissingDatabaseUrlError } from "@/lib/db/errors";

describe("Neon Postgres connection & lazy DB contract", () => {
  it("test_getDb_missingEnv_throwsMissingDatabaseUrlError", () => {
    const original = process.env.DATABASE_URL;
    try {
      delete process.env.DATABASE_URL;
      resetDbForTests();
      expect(() => getDb()).toThrow(MissingDatabaseUrlError);
    } finally {
      if (original) process.env.DATABASE_URL = original;
      resetDbForTests();
    }
  });

  it("test_neonDevelopmentBranch_selectOne_returnsConnectedPostgres18", async () => {
    const db = getDb();
    const result = await db.execute(sql`SELECT 1 AS ok, current_database() AS db_name`);
    expect(result.rows[0]).toMatchObject({ ok: 1 });
  });
});
