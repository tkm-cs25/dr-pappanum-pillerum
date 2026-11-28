import crypto from "crypto";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { batchAllowlist } from "@/lib/db/schema";
import { AllowlistDeniedError } from "@/lib/db/errors";

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function inviteCodesMatch(expected: string, provided: string): boolean {
  const expectedBuf = Buffer.from(expected, "utf8");
  const providedBuf = Buffer.from(provided, "utf8");
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

/**
 * CONTRACT (lib/auth/allowlist.ts):
 * - GUARANTEES: Checks `batch_allowlist` by normalized email and returns the allowlist row
 *   (including its assigned defaultRole). Rejects unlisted, already-claimed, or invalid-invite-code
 *   signups with AllowlistDeniedError.
 * - EXPECTS: Non-empty email string, plus inviteCode when the allowlist row requires one.
 * - FAILURE BEHAVIOR: Throws AllowlistDeniedError when email is not on the allowlist, already claimed,
 *   or missing a required invite code.
 * - DOES NOT: Create or mutate user rows directly.
 */
export async function verifyEmailOnAllowlist(email: string, providedInviteCode?: string) {
  const normalized = normalizeEmail(email);
  const db = getDb();
  const [entry] = await db
    .select()
    .from(batchAllowlist)
    .where(eq(batchAllowlist.email, normalized))
    .limit(1);

  if (!entry) {
    throw new AllowlistDeniedError();
  }

  if (entry.claimedByUserId) {
    throw new AllowlistDeniedError("This allowlist entry has already been claimed.");
  }

  if (entry.inviteCode) {
    const candidate = providedInviteCode?.trim() ?? "";
    if (!candidate || !inviteCodesMatch(entry.inviteCode, candidate)) {
      throw new AllowlistDeniedError("A valid batch invite code is required for this email.");
    }
  }

  return entry;
}

export async function claimAllowlistEntry(email: string, userId: string): Promise<void> {
  const normalized = normalizeEmail(email);
  const db = getDb();
  await db
    .update(batchAllowlist)
    .set({ claimedByUserId: userId })
    .where(eq(batchAllowlist.email, normalized));
}
