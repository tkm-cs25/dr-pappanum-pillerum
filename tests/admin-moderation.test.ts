import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { batchAllowlist, guestbookEntries, user } from "@/lib/db/schema";
import {
  addAllowlistEntry,
  listPendingModerationItems,
  moderateEntity,
} from "@/lib/services/admin";
import { listApprovedGuestbookEntries, submitGuestbookEntry } from "@/lib/services/community";

const stamp = Date.now();
const authorId = `adm-author-${stamp}`;
const stewardId = `adm-steward-${stamp}`;
const allowEmail = `new-student-${stamp}@tkmce.ac.in`;

describe("Admin moderation & allowlist vertical slice", () => {
  beforeAll(async () => {
    const db = getDb();
    await db.insert(user).values([
      { id: authorId, name: "Batch Author", email: `${authorId}@tkmce.ac.in`, role: "batchmate" },
      { id: stewardId, name: "Batch Steward", email: `${stewardId}@tkmce.ac.in`, role: "steward" },
    ]);
  });

  afterAll(async () => {
    const db = getDb();
    await db.delete(guestbookEntries).where(eq(guestbookEntries.authorUserId, authorId));
    await db.delete(batchAllowlist).where(eq(batchAllowlist.email, allowEmail));
    await db.delete(user).where(eq(user.id, authorId));
    await db.delete(user).where(eq(user.id, stewardId));
  });

  it("test_adminModeration_approvesPendingItemAndAddsAllowlistEntry", async () => {
    const pending = await submitGuestbookEntry(authorId, {
      authorDisplayName: "Batch Author",
      message: "Unforgettable late-night hackathon memories in TKMCE!",
    });

    const queueBefore = await listPendingModerationItems();
    expect(queueBefore.pendingGuestbook.some((g) => g.id === pending.id)).toBe(true);

    await moderateEntity("guestbook", pending.id, stewardId, "approved");

    const approvedList = await listApprovedGuestbookEntries();
    expect(approvedList.some((g) => g.id === pending.id)).toBe(true);

    const added = await addAllowlistEntry({
      email: allowEmail,
      fullName: "New Student",
      defaultRole: "batchmate",
    });
    expect(added.email).toBe(allowEmail);
  });
});
