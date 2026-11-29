import crypto from "crypto";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { account, user } from "@/lib/db/schema";
import { getAuth } from "./index";
import { claimAllowlistEntry, normalizeEmail } from "./allowlist";

export interface ProvisionCredentialUserInput {
  name: string;
  email: string;
  password: string;
  role: "batchmate" | "steward";
}

/**
 * CONTRACT (lib/auth/provision.ts):
 * - GUARANTEES: Creates a Better Auth `user` and credential `account` with a properly hashed
 *   password and claims the corresponding `batch_allowlist` row WITHOUT issuing a session or
 *   writing `Set-Cookie` headers (safe to call from Steward Server Actions and seed scripts).
 * - EXPECTS: An existing, unclaimed `batch_allowlist` entry for `email` and a password >= 8 chars.
 * - DOES NOT: Overwrite the caller's active session cookie.
 */
export async function createCredentialUserWithoutSession(input: ProvisionCredentialUserInput) {
  const auth = getAuth();
  const ctx = await auth.$context;
  const email = normalizeEmail(input.email);
  const hashedPassword = await ctx.password.hash(input.password);

  const db = getDb();
  const userId = crypto.randomUUID();
  const accountId = crypto.randomUUID();

  const [createdUser] = await db
    .insert(user)
    .values({
      id: userId,
      name: input.name.trim(),
      email,
      emailVerified: false,
      role: input.role,
    })
    .returning();

  try {
    await db.insert(account).values({
      id: accountId,
      accountId: userId,
      providerId: "credential",
      userId,
      password: hashedPassword,
    });
    await claimAllowlistEntry(email, userId);
  } catch (err) {
    await db.delete(user).where(eq(user.id, userId)).catch(() => {});
    throw err;
  }

  return createdUser;
}
