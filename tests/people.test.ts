import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { studentProfiles, user } from "@/lib/db/schema";
import {
  getApprovedProfileBySlug,
  getProfileByUserId,
  listApprovedProfiles,
  moderateProfile,
  upsertStudentProfile,
} from "@/lib/services/people";
import { moderateEntity } from "@/lib/services/admin";

const stamp = Date.now();
const uid = `test-people-${stamp}`;
const rejectedUid = `test-people-rej-${stamp}`;
const stewardId = `test-steward-${stamp}`;

describe("People profiles vertical slice", () => {
  beforeAll(async () => {
    const db = getDb();
    await db.insert(user).values([
      { id: uid, name: "Aarav Test", email: `${uid}@tkmce.ac.in`, role: "batchmate" },
      { id: rejectedUid, name: "Meera Test", email: `${rejectedUid}@tkmce.ac.in`, role: "batchmate" },
      { id: stewardId, name: "Steward Test", email: `${stewardId}@tkmce.ac.in`, role: "steward" },
    ]);
  });

  afterAll(async () => {
    const db = getDb();
    await db.delete(studentProfiles).where(eq(studentProfiles.userId, uid));
    await db.delete(studentProfiles).where(eq(studentProfiles.userId, rejectedUid));
    await db.delete(user).where(eq(user.id, uid));
    await db.delete(user).where(eq(user.id, rejectedUid));
    await db.delete(user).where(eq(user.id, stewardId));
  });

  it("test_profileLifecycle_pendingHiddenThenApprovedVisible", async () => {
    const created = await upsertStudentProfile(uid, {
      displayName: "Aarav Test",
      roleTagline: "Late-night compiler whisperer",
      accentColor: "sage",
      consentApproved: true,
    });

    expect(created.status).toBe("pending");
    expect(await getApprovedProfileBySlug(created.slug)).toBeNull();

    await moderateProfile(created.id, stewardId, "approved");

    const publicProfile = await getApprovedProfileBySlug(created.slug);
    expect(publicProfile?.displayName).toBe("Aarav Test");

    const directory = await listApprovedProfiles();
    expect(directory.some((p) => p.id === created.id)).toBe(true);
  });

  it("test_profileUpdate_editingApprovedProfile_preservesSlugAndResetsToPending", async () => {
    const before = await getProfileByUserId(uid);
    expect(before).not.toBeNull();

    const updated = await upsertStudentProfile(uid, {
      displayName: "Aarav Updated",
      roleTagline: "Distributed systems enthusiast",
      accentColor: "clay",
      consentApproved: true,
    });

    expect(updated.slug).toBe(before?.slug);
    expect(updated.status).toBe("pending");
    expect(await getApprovedProfileBySlug(updated.slug)).toBeNull();
  });

  it("test_profileModeration_rejectedBySteward_remainsHiddenFromPublicDirectory", async () => {
    const created = await upsertStudentProfile(rejectedUid, {
      displayName: "Meera Test",
      roleTagline: "Canteen chai critic",
      accentColor: "rose",
      consentApproved: true,
    });

    await moderateEntity("profile", created.id, stewardId, "rejected");

    expect(await getApprovedProfileBySlug(created.slug)).toBeNull();
    const directory = await listApprovedProfiles();
    expect(directory.some((p) => p.id === created.id)).toBe(false);
  });
});
