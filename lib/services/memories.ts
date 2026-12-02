import { and, asc, count, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { albums, milestones, photos } from "@/lib/db/schema";
import { NotFoundError, ValidationError } from "@/lib/db/errors";
import { vercelBlobUrlSchema } from "@/lib/validation/url";

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const ALLOWED_UPLOAD_PREFIXES = ["avatars/", "memories/", "projects/"] as const;
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

export function validateBlobUploadRequest(input: {
  pathname: string;
  contentType?: string;
  sizeBytes?: number;
}): void {
  if (
    input.pathname.includes("..") ||
    input.pathname.includes("\\") ||
    input.pathname.includes("\0")
  ) {
    throw new ValidationError("Invalid upload path.");
  }
  const hasValidPrefix = ALLOWED_UPLOAD_PREFIXES.some((prefix) => input.pathname.startsWith(prefix));
  if (!hasValidPrefix) {
    throw new ValidationError("Upload path must start with avatars/, memories/, or projects/.");
  }
  if (
    input.contentType &&
    !ALLOWED_IMAGE_TYPES.includes(input.contentType as (typeof ALLOWED_IMAGE_TYPES)[number])
  ) {
    throw new ValidationError("Only JPEG, PNG, and WebP images are allowed.");
  }
  if (input.sizeBytes !== undefined && input.sizeBytes > MAX_UPLOAD_BYTES) {
    throw new ValidationError("Image must be 8 MB or smaller.");
  }
}

const albumSchema = z.object({
  title: z.string().trim().min(2).max(100),
  description: z.string().trim().max(400).optional().or(z.literal("")),
  category: z.string().trim().min(2).max(60),
  eventDate: z.string().trim().min(2).max(40),
});

const photoSchema = z.object({
  albumId: z.string().uuid("Select a valid album."),
  blobUrl: vercelBlobUrlSchema,
  blobPathname: z.string().trim().min(1),
  caption: z.string().trim().min(2, "Add a short caption.").max(200),
  shape: z.enum(["tall", "wide", "square"]).default("square"),
});

const milestoneSchema = z.object({
  title: z.string().trim().min(3).max(120),
  summary: z.string().trim().min(10).max(600),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format."),
  displayDateLabel: z.string().trim().min(3).max(40),
  category: z.string().trim().min(2).max(50).default("Campus"),
});

export async function createAlbum(userId: string, rawInput: z.input<typeof albumSchema>) {
  const parsed = albumSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid album.");
  }
  const slug =
    parsed.data.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) +
    "-" +
    Date.now().toString(36);

  const db = getDb();
  const [created] = await db
    .insert(albums)
    .values({
      slug,
      title: parsed.data.title,
      description: parsed.data.description || null,
      category: parsed.data.category,
      eventDate: parsed.data.eventDate,
      createdBy: userId,
    })
    .returning();
  return created;
}

export async function listAlbumsWithPhotoCounts() {
  const db = getDb();
  return db
    .select({
      id: albums.id,
      slug: albums.slug,
      title: albums.title,
      description: albums.description,
      category: albums.category,
      eventDate: albums.eventDate,
      approvedPhotoCount: count(photos.id),
    })
    .from(albums)
    .leftJoin(photos, and(eq(photos.albumId, albums.id), eq(photos.status, "approved")))
    .groupBy(albums.id)
    .orderBy(desc(albums.createdAt));
}

export async function submitPhoto(userId: string, rawInput: z.input<typeof photoSchema>) {
  const parsed = photoSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid photo submission.");
  }

  validateBlobUploadRequest({ pathname: parsed.data.blobPathname });
  if (
    !parsed.data.blobPathname.startsWith("memories/") ||
    parsed.data.blobPathname.length <= "memories/".length
  ) {
    throw new ValidationError("Photo upload path must be inside memories/.");
  }

  let urlPath: string;
  try {
    urlPath = decodeURIComponent(new URL(parsed.data.blobUrl).pathname.replace(/^\/+/, ""));
  } catch {
    throw new ValidationError("Photo URL contains an invalid encoded path.");
  }
  if (urlPath !== parsed.data.blobPathname) {
    throw new ValidationError("Photo URL does not match upload pathname.");
  }

  const db = getDb();
  const [album] = await db
    .select({ id: albums.id })
    .from(albums)
    .where(eq(albums.id, parsed.data.albumId))
    .limit(1);
  if (!album) {
    throw new NotFoundError("Selected album was not found.");
  }

  const [created] = await db
    .insert(photos)
    .values({
      albumId: parsed.data.albumId,
      uploadedBy: userId,
      blobUrl: parsed.data.blobUrl,
      blobPathname: parsed.data.blobPathname,
      caption: parsed.data.caption,
      shape: parsed.data.shape,
      status: "pending",
    })
    .returning();
  return created;
}

export async function listApprovedPhotos(limit = 24, offset = 0) {
  const safeLimit = Math.min(100, Math.max(1, Math.trunc(limit)));
  const safeOffset = Math.min(25_000, Math.max(0, Math.trunc(offset)));
  const db = getDb();
  return db
    .select({
      id: photos.id,
      title: photos.caption,
      image: photos.blobUrl,
      shape: photos.shape,
      date: albums.eventDate,
      category: albums.category,
      albumTitle: albums.title,
    })
    .from(photos)
    .innerJoin(albums, eq(photos.albumId, albums.id))
    .where(eq(photos.status, "approved"))
    .orderBy(desc(photos.createdAt))
    .limit(safeLimit)
    .offset(safeOffset);
}

export async function submitMilestone(userId: string, rawInput: z.input<typeof milestoneSchema>) {
  const parsed = milestoneSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid milestone.");
  }

  const db = getDb();
  const [created] = await db
    .insert(milestones)
    .values({
      title: parsed.data.title,
      summary: parsed.data.summary,
      eventDate: parsed.data.eventDate,
      displayDateLabel: parsed.data.displayDateLabel,
      category: parsed.data.category,
      createdBy: userId,
      status: "pending",
    })
    .returning();
  return created;
}

export async function listApprovedMilestones() {
  const db = getDb();
  return db
    .select()
    .from(milestones)
    .where(eq(milestones.status, "approved"))
    .orderBy(asc(milestones.eventDate));
}
