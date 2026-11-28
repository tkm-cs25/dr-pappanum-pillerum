import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import {
  awardNominations,
  batchAllowlist,
  confessions,
  guestbookEntries,
  milestones,
  photos,
  projects,
  studentProfiles,
  timeCapsuleLetters,
} from "@/lib/db/schema";
import { NotFoundError, ValidationError } from "@/lib/db/errors";
import { normalizeEmail } from "@/lib/auth/allowlist";

export type ModeratableEntity =
  | "profile"
  | "photo"
  | "milestone"
  | "confession"
  | "guestbook"
  | "timeCapsule"
  | "nomination"
  | "project";

const allowlistSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  fullName: z.string().trim().min(2).max(80),
  rollNumber: z.string().trim().max(32).optional().or(z.literal("")),
  defaultRole: z.enum(["batchmate", "steward"]).default("batchmate"),
});

export async function listPendingModerationItems() {
  const db = getDb();
  const [
    pendingProfiles,
    pendingPhotos,
    pendingMilestones,
    pendingConfessions,
    pendingGuestbook,
    pendingCapsules,
    pendingNominations,
    pendingProjects,
    allowlist,
  ] = await Promise.all([
    db.select().from(studentProfiles).where(eq(studentProfiles.status, "pending")).orderBy(desc(studentProfiles.createdAt)),
    db.select().from(photos).where(eq(photos.status, "pending")).orderBy(desc(photos.createdAt)),
    db.select().from(milestones).where(eq(milestones.status, "pending")).orderBy(desc(milestones.createdAt)),
    db
      .select({
        id: confessions.id,
        body: confessions.body,
        noteColor: confessions.noteColor,
        createdAt: confessions.createdAt,
      })
      .from(confessions)
      .where(eq(confessions.status, "pending"))
      .orderBy(desc(confessions.createdAt)),
    db.select().from(guestbookEntries).where(eq(guestbookEntries.status, "pending")).orderBy(desc(guestbookEntries.createdAt)),
    db.select().from(timeCapsuleLetters).where(eq(timeCapsuleLetters.status, "pending")).orderBy(desc(timeCapsuleLetters.createdAt)),
    db.select().from(awardNominations).where(eq(awardNominations.status, "pending")).orderBy(desc(awardNominations.createdAt)),
    db.select().from(projects).where(eq(projects.status, "pending")).orderBy(desc(projects.createdAt)),
    db.select().from(batchAllowlist).orderBy(desc(batchAllowlist.createdAt)),
  ]);

  return {
    pendingProfiles,
    pendingPhotos,
    pendingMilestones,
    pendingConfessions,
    pendingGuestbook,
    pendingCapsules,
    pendingNominations,
    pendingProjects,
    allowlist,
  };
}

const moderateEntitySchema = z.object({
  entity: z.enum([
    "profile",
    "photo",
    "milestone",
    "confession",
    "guestbook",
    "timeCapsule",
    "nomination",
    "project",
  ]),
  id: z.string().uuid("Invalid item identifier."),
  decision: z.enum(["approved", "rejected"]),
});

export async function moderateEntity(
  entity: ModeratableEntity,
  id: string,
  stewardUserId: string,
  decision: "approved" | "rejected"
) {
  const parsed = moderateEntitySchema.safeParse({ entity, id, decision });
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid moderation request.");
  }

  const db = getDb();
  const tableMap = {
    profile: studentProfiles,
    photo: photos,
    milestone: milestones,
    confession: confessions,
    guestbook: guestbookEntries,
    timeCapsule: timeCapsuleLetters,
    nomination: awardNominations,
    project: projects,
  } as const;

  if (!Object.hasOwn(tableMap, parsed.data.entity)) {
    throw new ValidationError("Unsupported moderation entity.");
  }

  const target = tableMap[parsed.data.entity];
  const [updated] = await db
    .update(target)
    .set({ status: parsed.data.decision, moderatedBy: stewardUserId })
    .where(eq(target.id, parsed.data.id))
    .returning({ id: target.id, status: target.status });

  if (!updated) {
    throw new NotFoundError(`${parsed.data.entity} item not found.`);
  }
  return updated;
}

export async function addAllowlistEntry(rawInput: z.input<typeof allowlistSchema>) {
  const parsed = allowlistSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid allowlist entry.");
  }

  const db = getDb();
  const [created] = await db
    .insert(batchAllowlist)
    .values({
      email: normalizeEmail(parsed.data.email),
      fullName: parsed.data.fullName,
      rollNumber: parsed.data.rollNumber || null,
      defaultRole: parsed.data.defaultRole,
    })
    .onConflictDoNothing({ target: batchAllowlist.email })
    .returning();

  if (!created) {
    throw new ValidationError("That email is already on the batch allowlist.");
  }
  return created;
}
