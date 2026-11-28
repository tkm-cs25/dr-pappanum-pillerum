import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  awardCategories,
  awardNominations,
  batchAllowlist,
  confessions,
  guestbookEntries,
  studentProfiles,
  user,
} from "@/lib/db/schema";
import {
  addAllowlistEntry,
  listPendingModerationItems,
  moderateEntity,
} from "@/lib/services/admin";
import { submitNomination } from "@/lib/services/awards-projects";
import {
  listApprovedGuestbookEntries,
  submitConfession,
  submitGuestbookEntry,
} from "@/lib/services/community";
import { getProfileByUserId, upsertStudentProfile } from "@/lib/services/people";

const stamp = Date.now();
const authorId = `adm-author-${stamp}`;
const stewardId = `adm-steward-${stamp}`;
const allowEmail = `new-student-${stamp}@tkmce.ac.in`;
const categorySlug = `adm-cat-${stamp}`;
let createdCategoryId: string | null = null;
let createdConfessionId: string | null = null;

describe("Admin moderation & allowlist vertical slice", () => {
  beforeAll(async () => {
    const db = getDb();
    await db.insert(user).values([
      { id: authorId, name: "Batch Author", email: `${authorId}@tkmce.ac.in`, role: "batchmate" },
      { id: stewardId, name: "Batch Steward", email: `${stewardId}@tkmce.ac.in`, role: "steward" },
    ]);
    const [cat] = await db
      .insert(awardCategories)
      .values({
        slug: categorySlug,
        title: `Best Debugger ${stamp}`,
        subtitle: "Finds race conditions before sunrise",
        displayOrder: 99,
      })
      .returning();
    createdCategoryId = cat.id;
  });

  afterAll(async () => {
    const db = getDb();
    await db.delete(awardNominations).where(eq(awardNominations.nominatedBy, authorId));
    if (createdCategoryId) {
      await db.delete(awardCategories).where(eq(awardCategories.id, createdCategoryId));
    }
    if (createdConfessionId) {
      await db.delete(confessions).where(eq(confessions.id, createdConfessionId));
    }
    await db.delete(studentProfiles).where(eq(studentProfiles.userId, authorId));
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
    expect(queueBefore.queue.some((item) => item.entity === "guestbook" && item.id === pending.id)).toBe(true);

    const moderated = await moderateEntity("guestbook", pending.id, stewardId, "approved");
    expect(moderated.revalidatePaths).toEqual(["/admin", "/guestbook"]);

    const approvedList = await listApprovedGuestbookEntries();
    expect(approvedList.some((g) => g.id === pending.id)).toBe(true);

    const added = await addAllowlistEntry({
      email: allowEmail,
      fullName: "New Student",
      defaultRole: "batchmate",
    });
    expect(added.email).toBe(allowEmail);
  });

  it("test_moderationRegistry_profileModeration_updatesTimestampAndReturnsTargetedPaths", async () => {
    const created = await upsertStudentProfile(authorId, {
      displayName: `Neha Registry ${stamp}`,
      roleTagline: "Moderation registry verifier",
      accentColor: "sage",
      consentApproved: true,
    });

    const initialUpdatedAt = created.updatedAt.getTime();
    await new Promise((resolve) => setTimeout(resolve, 25));

    const result = await moderateEntity("profile", created.id, stewardId, "approved");
    expect(result.status).toBe("approved");
    expect(result.revalidatePaths).toEqual(["/admin", "/", "/people"]);

    const reloaded = await getProfileByUserId(authorId);
    expect(reloaded).not.toBeNull();
    expect(reloaded!.updatedAt.getTime()).toBeGreaterThan(initialUpdatedAt);
  });

  it("test_moderationRegistry_pendingNominationAndConfession_includesContextAndOmitsRateLimitHash", async () => {
    const profile = await getProfileByUserId(authorId);
    expect(profile).not.toBeNull();
    expect(createdCategoryId).not.toBeNull();

    const nomination = await submitNomination(authorId, {
      categoryId: createdCategoryId!,
      nomineeProfileId: profile!.id,
      reason: "Debugged the entire lab submission ten minutes before deadline!",
    });

    const confession = await submitConfession(authorId, {
      body: "I still miss the evening tea outside the CSE block.",
      noteColor: "yellow",
    });
    createdConfessionId = confession.id;

    const { queue } = await listPendingModerationItems();

    const nominationItem = queue.find((item) => item.entity === "nomination" && item.id === nomination.id);
    expect(nominationItem).toBeDefined();
    expect(nominationItem?.title).toBe(`Neha Registry ${stamp} — Best Debugger ${stamp}`);
    expect(nominationItem?.detail).toContain("ten minutes before deadline");

    const confessionItem = queue.find((item) => item.entity === "confession" && item.id === confession.id);
    expect(confessionItem).toBeDefined();
    expect("rateLimitHash" in (confessionItem as unknown as Record<string, unknown>)).toBe(false);
  });
});
