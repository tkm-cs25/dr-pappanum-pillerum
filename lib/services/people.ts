import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { studentProfiles, type ProfileSocials } from "@/lib/db/schema";
import { NotFoundError, ValidationError } from "@/lib/db/errors";
import { optionalHttpUrlSchema } from "@/lib/validation/url";

export const upsertProfileSchema = z.object({
  displayName: z.string().trim().min(2, "Display name must be at least 2 characters.").max(80),
  nickname: z.string().trim().max(40).optional().or(z.literal("")),
  roleTagline: z.string().trim().min(2, "Add a short batch tagline.").max(100),
  bio: z.string().trim().max(600).optional().or(z.literal("")),
  avatarUrl: optionalHttpUrlSchema("Avatar URL must be a valid http(s) URL."),
  accentColor: z.enum(["sage", "clay", "blue", "rose"]).default("sage"),
  github: optionalHttpUrlSchema("GitHub URL must be a valid http(s) URL."),
  linkedin: optionalHttpUrlSchema("LinkedIn URL must be a valid http(s) URL."),
  instagram: optionalHttpUrlSchema("Instagram URL must be a valid http(s) URL."),
  consentApproved: z.literal(true, {
    message: "You must approve publishing your profile to the batch scrapbook.",
  }),
});

export type UpsertProfileInput = z.input<typeof upsertProfileSchema>;

export function slugifyName(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return base || "batchmate";
}

export async function listApprovedProfiles() {
  const db = getDb();
  return db
    .select()
    .from(studentProfiles)
    .where(and(eq(studentProfiles.status, "approved"), eq(studentProfiles.consentApproved, true)))
    .orderBy(asc(studentProfiles.displayName));
}

export async function getApprovedProfileBySlug(slug: string) {
  const db = getDb();
  const [profile] = await db
    .select()
    .from(studentProfiles)
    .where(
      and(
        eq(studentProfiles.slug, slug),
        eq(studentProfiles.status, "approved"),
        eq(studentProfiles.consentApproved, true)
      )
    )
    .limit(1);
  return profile ?? null;
}

export async function getProfileByUserId(userId: string) {
  const db = getDb();
  const [profile] = await db
    .select()
    .from(studentProfiles)
    .where(eq(studentProfiles.userId, userId))
    .limit(1);
  return profile ?? null;
}

export async function upsertStudentProfile(userId: string, rawInput: UpsertProfileInput) {
  const parsed = upsertProfileSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid profile data.");
  }

  const data = parsed.data;
  const socials: ProfileSocials = {
    ...(data.github ? { github: data.github } : {}),
    ...(data.linkedin ? { linkedin: data.linkedin } : {}),
    ...(data.instagram ? { instagram: data.instagram } : {}),
  };

  const db = getDb();
  const existing = await getProfileByUserId(userId);
  const slug = existing?.slug ?? `${slugifyName(data.displayName)}-${userId.slice(0, 6).toLowerCase()}`;

  if (existing) {
    const [updated] = await db
      .update(studentProfiles)
      .set({
        displayName: data.displayName,
        nickname: data.nickname || null,
        roleTagline: data.roleTagline,
        bio: data.bio || null,
        avatarUrl: data.avatarUrl === undefined ? existing.avatarUrl : data.avatarUrl || null,
        accentColor: data.accentColor,
        socialsJson: socials,
        consentApproved: true,
        status: "pending",
        updatedAt: new Date(),
      })
      .where(eq(studentProfiles.id, existing.id))
      .returning();
    return updated;
  }

  const [created] = await db
    .insert(studentProfiles)
    .values({
      userId,
      slug,
      displayName: data.displayName,
      nickname: data.nickname || null,
      roleTagline: data.roleTagline,
      bio: data.bio || null,
      avatarUrl: data.avatarUrl || null,
      accentColor: data.accentColor,
      socialsJson: socials,
      consentApproved: true,
      status: "pending",
    })
    .returning();
  return created;
}

export async function moderateProfile(
  profileId: string,
  stewardUserId: string,
  status: "approved" | "rejected"
) {
  const db = getDb();
  const [updated] = await db
    .update(studentProfiles)
    .set({ status, moderatedBy: stewardUserId, updatedAt: new Date() })
    .where(eq(studentProfiles.id, profileId))
    .returning();

  if (!updated) {
    throw new NotFoundError("Student profile not found.");
  }
  return updated;
}
