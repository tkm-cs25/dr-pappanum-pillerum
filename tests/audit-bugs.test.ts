import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import nextConfig from "@/next.config";
import { getDb } from "@/lib/db";
import {
  albums,
  batchAllowlist,
  confessions,
  photos,
  projects,
  studentProfiles,
  user,
} from "@/lib/db/schema";
import { getAuth } from "@/lib/auth";
import { DomainError, ValidationError } from "@/lib/db/errors";
import { upsertStudentProfile } from "@/lib/services/people";
import { castAwardVote, submitProject } from "@/lib/services/awards-projects";
import { createAlbum, listAlbumsWithPhotoCounts, submitPhoto } from "@/lib/services/memories";
import { computeDailyConfessionHash, submitConfession } from "@/lib/services/community";
import { moderateEntity } from "@/lib/services/admin";

const stamp = Date.now();
const uid = `audit-user-${stamp}`;
const stewardId = `audit-steward-${stamp}`;
const inviteEmail = `audit-invite-${stamp}@tkmce.ac.in`;
const raceNow = new Date("2026-11-29T12:00:00Z");

describe("Audit report bug reproductions (Phase 0 red-capable suite)", () => {
  beforeAll(async () => {
    const db = getDb();
    await db.insert(user).values([
      { id: uid, name: "Audit User", email: `${uid}@tkmce.ac.in`, role: "batchmate" },
      { id: stewardId, name: "Audit Steward", email: `${stewardId}@tkmce.ac.in`, role: "steward" },
    ]);
  });

  afterAll(async () => {
    const db = getDb();
    const raceHash = computeDailyConfessionHash(uid, raceNow);
    await db.delete(confessions).where(eq(confessions.rateLimitHash, raceHash));
    await db.delete(photos).where(eq(photos.uploadedBy, uid));
    await db.delete(albums).where(eq(albums.createdBy, uid));
    await db.delete(projects).where(eq(projects.createdBy, uid));
    await db.delete(studentProfiles).where(eq(studentProfiles.userId, uid));
    await db.delete(user).where(eq(user.email, inviteEmail));
    await db.delete(batchAllowlist).where(eq(batchAllowlist.email, inviteEmail));
    await db.delete(user).where(eq(user.id, uid));
    await db.delete(user).where(eq(user.id, stewardId));
  });

  // Bug #1 [High]: Pre-registration steward takeover without matching inviteCode
  it("test_bug1_signUpWithInviteProtectedAllowlist_missingOrWrongInviteCode_isRejected", async () => {
    const db = getDb();
    await db.insert(batchAllowlist).values({
      email: inviteEmail,
      fullName: "Protected Steward",
      inviteCode: `SECRET-${stamp}`,
      defaultRole: "steward",
    });

    const auth = getAuth();
    await expect(
      auth.api.signUpEmail({
        body: {
          name: "Attacker",
          email: inviteEmail,
          password: "Password123!",
        },
      })
    ).rejects.toThrow(/invite code/i);

    const valid = await auth.api.signUpEmail({
      body: {
        name: "Protected Steward",
        email: inviteEmail,
        password: "Password123!",
      },
      headers: new Headers({ "x-invite-code": `SECRET-${stamp}` }),
    });
    expect(valid.user.email).toBe(inviteEmail);
  });

  // Bug #2 [High]: Stored XSS via javascript: URLs in Profile & Project schemas
  it("test_bug2_userSubmittedUrls_javascriptScheme_rejectedWithValidationError", async () => {
    await expect(
      upsertStudentProfile(uid, {
        displayName: "XSS Tester",
        roleTagline: "Testing URL schemes",
        accentColor: "sage",
        github: "javascript:alert(1)",
        consentApproved: true,
      })
    ).rejects.toThrow(ValidationError);

    await expect(
      submitProject(uid, {
        title: "XSS Project",
        tagline: "Testing project URL schemes",
        description: "Should reject javascript: URLs in repoUrl and liveUrl.",
        category: "Web app",
        liveUrl: "javascript:alert(1)",
      })
    ).rejects.toThrow(ValidationError);
  });

  // Bug #3 [High]: next.config.ts missing Vercel Blob remotePattern + unvalidated blobUrl/pathname
  it("test_bug3_blobPhotos_nextConfigAllowsVercelBlobAndSubmitPhotoRejectsUntrustedUrl", async () => {
    const patterns = nextConfig.images?.remotePatterns ?? [];
    expect(
      patterns.some((p) => p.hostname === "*.public.blob.vercel-storage.com" && p.protocol === "https")
    ).toBe(true);

    const album = await createAlbum(uid, {
      title: `Blob Validation Album ${stamp}`,
      category: "Campus",
      eventDate: "NOV 2026",
    });

    await expect(
      submitPhoto(uid, {
        albumId: album.id,
        blobUrl: "https://evil.example/tracker.png",
        blobPathname: "memories/tracker.png",
        caption: "Untrusted host",
        shape: "square",
      })
    ).rejects.toThrow(ValidationError);

    await expect(
      submitPhoto(uid, {
        albumId: album.id,
        blobUrl: "https://example.public.blob.vercel-storage.com/secrets/leaked.jpg",
        blobPathname: "secrets/leaked.jpg",
        caption: "Disallowed upload prefix",
        shape: "square",
      })
    ).rejects.toThrow(ValidationError);
  });

  // Bug #4 [Medium]: Empty/missing CONFESSION_HASH_SECRET silently falls back to weak secret
  it("test_bug4_confessionHash_missingOrEmptySecrets_throwsDomainError", () => {
    const origConf = process.env.CONFESSION_HASH_SECRET;
    const origAuth = process.env.BETTER_AUTH_SECRET;
    try {
      process.env.CONFESSION_HASH_SECRET = "";
      delete process.env.BETTER_AUTH_SECRET;
      expect(() => computeDailyConfessionHash(uid, raceNow)).toThrow(DomainError);
    } finally {
      if (origConf !== undefined) process.env.CONFESSION_HASH_SECRET = origConf;
      else delete process.env.CONFESSION_HASH_SECRET;
      if (origAuth !== undefined) process.env.BETTER_AUTH_SECRET = origAuth;
      else delete process.env.BETTER_AUTH_SECRET;
    }
  });

  // Bug #5 [Medium]: TOCTOU race in daily confession rate limit
  it("test_bug5_confessionRateLimit_concurrentBurst_enforcesMaxFivePerDay", async () => {
    const results = await Promise.allSettled(
      Array.from({ length: 8 }, (_, i) =>
        submitConfession(
          uid,
          { body: `Concurrent burst confession #${i + 1} for TKMCE 2025.`, noteColor: "yellow" },
          raceNow
        )
      )
    );

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    expect(fulfilled.length).toBeLessThanOrEqual(5);
  });

  // Bug #6 [Medium]: Unvalidated Server Action inputs (moderateEntity, castAwardVote)
  it("test_bug6_moderateEntityAndCastVote_malformedInputs_throwValidationError", async () => {
    await expect(
      moderateEntity("constructor" as never, "not-a-uuid", stewardId, "approved")
    ).rejects.toThrow(ValidationError);

    await expect(
      moderateEntity("guestbook", "not-a-uuid", stewardId, "approved")
    ).rejects.toThrow(ValidationError);

    await expect(
      castAwardVote(uid, { categoryId: "not-a-uuid", nominationId: "not-a-uuid" })
    ).rejects.toThrow(ValidationError);
  });

  // Bug #7 [Medium]: Inflated album photo counts include pending and rejected photos
  it("test_bug7_albumPhotoCount_excludesPendingAndRejectedPhotos", async () => {
    const album = await createAlbum(uid, {
      title: `Count Accuracy Album ${stamp}`,
      category: "Trips",
      eventDate: "OCT 2026",
    });

    const approved = await submitPhoto(uid, {
      albumId: album.id,
      blobUrl: "https://example.public.blob.vercel-storage.com/memories/approved.jpg",
      blobPathname: "memories/approved.jpg",
      caption: "Approved trip photo",
      shape: "wide",
    });
    await submitPhoto(uid, {
      albumId: album.id,
      blobUrl: "https://example.public.blob.vercel-storage.com/memories/pending.jpg",
      blobPathname: "memories/pending.jpg",
      caption: "Still pending photo",
      shape: "square",
    });
    const rejected = await submitPhoto(uid, {
      albumId: album.id,
      blobUrl: "https://example.public.blob.vercel-storage.com/memories/rejected.jpg",
      blobPathname: "memories/rejected.jpg",
      caption: "Rejected blurry photo",
      shape: "square",
    });

    await moderateEntity("photo", approved.id, stewardId, "approved");
    await moderateEntity("photo", rejected.id, stewardId, "rejected");

    const listed = await listAlbumsWithPhotoCounts();
    const found = listed.find((a) => a.id === album.id);
    expect(Number(found?.approvedPhotoCount)).toBe(1);
  });

  // Bug #8 [Low]: Profile edits silently wipe avatarUrl when field is omitted
  it("test_bug8_profileEdit_omittedAvatarUrl_preservesExistingAvatar", async () => {
    const avatar = "https://example.public.blob.vercel-storage.com/avatars/audit-me.jpg";
    const created = await upsertStudentProfile(uid, {
      displayName: "Avatar Owner",
      roleTagline: "Initial tagline",
      avatarUrl: avatar,
      accentColor: "sage",
      consentApproved: true,
    });
    expect(created.avatarUrl).toBe(avatar);

    const edited = await upsertStudentProfile(uid, {
      displayName: "Avatar Owner Edited",
      roleTagline: "Updated tagline",
      accentColor: "blue",
      consentApproved: true,
    });
    expect(edited.avatarUrl).toBe(avatar);
  });
});
