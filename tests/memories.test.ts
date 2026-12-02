import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { albums, milestones, photos, user } from "@/lib/db/schema";
import {
  createAlbum,
  listAlbumsWithPhotoCounts,
  listApprovedMilestones,
  listApprovedPhotos,
  submitMilestone,
  submitPhoto,
  validateBlobUploadRequest,
} from "@/lib/services/memories";
import { moderateEntity } from "@/lib/services/admin";
import { ValidationError } from "@/lib/db/errors";

const stamp = Date.now();
const uid = `test-mem-${stamp}`;
const stewardId = `test-mem-steward-${stamp}`;
const blobHost = process.env.VERCEL_BLOB_STORE_HOST?.trim() || "example.public.blob.vercel-storage.com";

describe("Memories Blob validation & Journey vertical slice", () => {
  beforeAll(async () => {
    const db = getDb();
    await db.insert(user).values([
      {
        id: uid,
        name: "Memory Tester",
        email: `${uid}@tkmce.ac.in`,
        role: "batchmate",
      },
      {
        id: stewardId,
        name: "Memory Steward",
        email: `${stewardId}@tkmce.ac.in`,
        role: "steward",
      },
    ]);
  });

  afterAll(async () => {
    const db = getDb();
    await db.delete(photos).where(eq(photos.uploadedBy, uid));
    await db.delete(albums).where(eq(albums.createdBy, uid));
    await db.delete(milestones).where(eq(milestones.createdBy, uid));
    await db.delete(user).where(eq(user.id, uid));
    await db.delete(user).where(eq(user.id, stewardId));
  });

  it("test_blobUploadValidation_rejectsBadPrefixMimeAndOversizedFiles", () => {
    expect(() =>
      validateBlobUploadRequest({ pathname: "secrets/file.png", contentType: "image/png" })
    ).toThrow(ValidationError);

    expect(() =>
      validateBlobUploadRequest({ pathname: "memories/script.js", contentType: "application/javascript" })
    ).toThrow(ValidationError);

    expect(() =>
      validateBlobUploadRequest({
        pathname: "memories/huge.jpg",
        contentType: "image/jpeg",
        sizeBytes: 10 * 1024 * 1024,
      })
    ).toThrow(ValidationError);

    expect(() =>
      validateBlobUploadRequest({
        pathname: "memories/campus.webp",
        contentType: "image/webp",
        sizeBytes: 1024 * 500,
      })
    ).not.toThrow();
  });

  it("test_memoriesAndJourney_approvedItemsAppearInPublicQueries", async () => {
    const db = getDb();
    const album = await createAlbum(uid, {
      title: "First Day at TKM",
      category: "First chapters",
      eventDate: "AUG 2025",
    });

    const photo = await submitPhoto(uid, {
      albumId: album.id,
      blobUrl: `https://${blobHost}/memories/first-day.jpg`,
      blobPathname: "memories/first-day.jpg",
      caption: "Rain outside the main block",
      shape: "wide",
    });

    const milestone = await submitMilestone(uid, {
      title: "Orientation Day",
      summary: "The 2025 CSE batch met for the very first time in the auditorium.",
      eventDate: "2025-08-18",
      displayDateLabel: "AUGUST 2025",
      category: "First chapters",
    });

    await db.update(photos).set({ status: "approved" }).where(eq(photos.id, photo.id));
    await db.update(milestones).set({ status: "approved" }).where(eq(milestones.id, milestone.id));

    const publicPhotos = await listApprovedPhotos();
    const publicMilestones = await listApprovedMilestones();

    expect(publicPhotos.some((p) => p.id === photo.id)).toBe(true);
    expect(publicMilestones.some((m) => m.id === milestone.id)).toBe(true);
  });

  it("test_memoryLaneModeration_stewardApprovalPublishesPhotoAndRejectionHidesIt", async () => {
    const album = await createAlbum(uid, {
      title: `Hestia Fest ${stamp}`,
      category: "Fests",
      eventDate: "MAR 2025",
    });

    const approvedPhoto = await submitPhoto(uid, {
      albumId: album.id,
      blobUrl: `https://${blobHost}/memories/hestia-stage.jpg`,
      blobPathname: "memories/hestia-stage.jpg",
      caption: "Main stage lights at Hestia",
      shape: "tall",
    });
    const rejectedPhoto = await submitPhoto(uid, {
      albumId: album.id,
      blobUrl: `https://${blobHost}/memories/hestia-blur.jpg`,
      blobPathname: "memories/hestia-blur.jpg",
      caption: "Accidental pocket shot",
      shape: "square",
    });

    await moderateEntity("photo", approvedPhoto.id, stewardId, "approved");
    await moderateEntity("photo", rejectedPhoto.id, stewardId, "rejected");

    const publicPhotos = await listApprovedPhotos(100);
    expect(publicPhotos.some((p) => p.id === approvedPhoto.id)).toBe(true);
    expect(publicPhotos.some((p) => p.id === rejectedPhoto.id)).toBe(false);

    const albumList = await listAlbumsWithPhotoCounts();
    const foundAlbum = albumList.find((a) => a.id === album.id);
    expect(foundAlbum?.title).toBe(`Hestia Fest ${stamp}`);
  });

  it("test_milestoneModeration_stewardApprovalPublishesMilestoneAndRejectionHidesIt", async () => {
    const approvedMilestone = await submitMilestone(uid, {
      title: `Final Viva Complete ${stamp}`,
      summary: "Every team wrapped up their final-year CSE project viva.",
      eventDate: "2025-05-12",
      displayDateLabel: "MAY 2025",
      category: "Academics",
    });
    const rejectedMilestone = await submitMilestone(uid, {
      title: `Duplicate Draft ${stamp}`,
      summary: "Accidental duplicate milestone submission that should be rejected.",
      eventDate: "2025-05-13",
      displayDateLabel: "MAY 2025",
      category: "Academics",
    });

    await moderateEntity("milestone", approvedMilestone.id, stewardId, "approved");
    await moderateEntity("milestone", rejectedMilestone.id, stewardId, "rejected");

    const publicMilestones = await listApprovedMilestones();
    expect(publicMilestones.some((m) => m.id === approvedMilestone.id)).toBe(true);
    expect(publicMilestones.some((m) => m.id === rejectedMilestone.id)).toBe(false);
  });
});
