import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { confessions, timeCapsuleLetters, user } from "@/lib/db/schema";
import {
  computeDailyConfessionHash,
  countSealedTimeCapsules,
  listApprovedConfessions,
  listUnlockedTimeCapsules,
  submitConfession,
  submitTimeCapsuleLetter,
} from "@/lib/services/community";
import { moderateEntity } from "@/lib/services/admin";
import { RateLimitError } from "@/lib/db/errors";

const stamp = Date.now();
const uid = `test-comm-${stamp}`;
const stewardId = `test-comm-steward-${stamp}`;
const fixedNow = new Date("2026-11-28T12:00:00Z");

describe("Community wall & Time Capsule vertical slice", () => {
  beforeAll(async () => {
    const db = getDb();
    await db.insert(user).values([
      {
        id: uid,
        name: "Community Tester",
        email: `${uid}@tkmce.ac.in`,
        role: "batchmate",
      },
      {
        id: stewardId,
        name: "Community Steward",
        email: `${stewardId}@tkmce.ac.in`,
        role: "steward",
      },
    ]);
  });

  afterAll(async () => {
    const db = getDb();
    const hash = computeDailyConfessionHash(uid, fixedNow);
    await db.delete(confessions).where(eq(confessions.rateLimitHash, hash));
    await db.delete(timeCapsuleLetters).where(eq(timeCapsuleLetters.authorUserId, uid));
    await db.delete(user).where(eq(user.id, uid));
    await db.delete(user).where(eq(user.id, stewardId));
  });

  it("test_confessions_trueAnonymityAndDailyRateLimit", async () => {
    let firstId = "";
    for (let i = 0; i < 5; i++) {
      const c = await submitConfession(
        uid,
        { body: `Kind confession number ${i + 1} for our CSE batch.`, noteColor: "yellow" },
        fixedNow
      );
      if (i === 0) firstId = c.id;
      expect("userId" in c).toBe(false);
    }

    await expect(
      submitConfession(
        uid,
        { body: "Sixth confession should hit the daily rate limit.", noteColor: "pink" },
        fixedNow
      )
    ).rejects.toThrow(RateLimitError);

    const db = getDb();
    await db.update(confessions).set({ status: "approved" }).where(eq(confessions.id, firstId));

    const approved = await listApprovedConfessions();
    const found = approved.find((c) => c.id === firstId);
    expect(found).toBeDefined();
    expect("rateLimitHash" in (found as Record<string, unknown>)).toBe(false);
  });

  it("test_timeCapsule_hidesFutureLettersAndRevealsPastLetters", async () => {
    const db = getDb();
    const pastCreationNow = new Date("2025-01-01T00:00:00Z");
    const futureLetter = await submitTimeCapsuleLetter(
      uid,
      {
        recipientLabel: "2029 Us",
        title: "Still sealed",
        body: "Do not open this until 2029 graduation reunion!",
        revealAt: new Date("2029-05-01T00:00:00Z"),
        isPublicOnReveal: true,
      },
      { now: pastCreationNow }
    );
    const unlockedLetter = await submitTimeCapsuleLetter(
      uid,
      {
        recipientLabel: "2026 Us",
        title: "Ready to open",
        body: "Happy first anniversary of joining TKMCE CSE!",
        revealAt: new Date("2026-01-01T00:00:00Z"),
        isPublicOnReveal: true,
      },
      { now: pastCreationNow }
    );

    await db
      .update(timeCapsuleLetters)
      .set({ status: "approved" })
      .where(eq(timeCapsuleLetters.authorUserId, uid));

    const visible = await listUnlockedTimeCapsules(fixedNow);
    expect(visible.some((l) => l.id === futureLetter.id)).toBe(false);
    expect(visible.some((l) => l.id === unlockedLetter.id)).toBe(true);
  });

  it("test_timeCapsule_privateApprovedLetterPastRevealDate_staysHiddenFromPublicList", async () => {
    const privateLetter = await submitTimeCapsuleLetter(
      uid,
      {
        recipientLabel: "Future Self",
        title: "Private Reflection",
        body: "A personal letter that should remain private even after its reveal date.",
        revealAt: new Date("2026-01-01T00:00:00Z"),
        isPublicOnReveal: false,
      },
      { now: new Date("2025-01-01T00:00:00Z") }
    );

    await moderateEntity("timeCapsule", privateLetter.id, stewardId, "approved");

    const visible = await listUnlockedTimeCapsules(fixedNow);
    expect(visible.some((l) => l.id === privateLetter.id)).toBe(false);
  });

  it("test_timeCapsule_approvedFutureLetter_incrementsSealedCount", async () => {
    const sealedBefore = await countSealedTimeCapsules(fixedNow);

    const sealedLetter = await submitTimeCapsuleLetter(uid, {
      recipientLabel: "2030 Reunion",
      title: "Five Years Later",
      body: "Sealed until our five-year reunion back at TKMCE Kollam.",
      revealAt: new Date("2030-06-01T00:00:00Z"),
      isPublicOnReveal: true,
    });

    // Pending letters must not increment the approved sealed count
    expect(await countSealedTimeCapsules(fixedNow)).toBe(sealedBefore);

    await moderateEntity("timeCapsule", sealedLetter.id, stewardId, "approved");

    expect(await countSealedTimeCapsules(fixedNow)).toBe(sealedBefore + 1);
  });
});
