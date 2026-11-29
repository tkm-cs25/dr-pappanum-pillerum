import { asc, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import {
  awardCategories,
  awardNominations,
  batchAllowlist,
  confessions,
  guestbookEntries,
  milestones,
  photos,
  projects,
  studentProfiles,
  timeCapsuleLetters,
  user,
} from "@/lib/db/schema";
import { NotFoundError, ValidationError } from "@/lib/db/errors";
import { normalizeEmail } from "@/lib/auth/allowlist";
import { createCredentialUserWithoutSession } from "@/lib/auth/provision";

export const MODERATABLE_ENTITIES = [
  "profile",
  "photo",
  "milestone",
  "confession",
  "guestbook",
  "timeCapsule",
  "nomination",
  "project",
] as const;

export type ModeratableEntity = (typeof MODERATABLE_ENTITIES)[number];

export interface ModerationQueueItem {
  id: string;
  entity: ModeratableEntity;
  label: string;
  title: string;
  detail: string;
  createdAt: string;
}

type DbClient = ReturnType<typeof getDb>;

interface ModerationRegistryEntry {
  table:
    | typeof studentProfiles
    | typeof photos
    | typeof milestones
    | typeof confessions
    | typeof guestbookEntries
    | typeof timeCapsuleLetters
    | typeof awardNominations
    | typeof projects;
  label: string;
  revalidatePaths: readonly string[];
  hasUpdatedAt?: true;
  fetchPending: (db: DbClient) => Promise<ModerationQueueItem[]>;
}

const MODERATION_REGISTRY: Record<ModeratableEntity, ModerationRegistryEntry> = {
  profile: {
    table: studentProfiles,
    label: "Profile",
    revalidatePaths: ["/admin", "/", "/people"],
    hasUpdatedAt: true,
    async fetchPending(db) {
      const rows = await db
        .select()
        .from(studentProfiles)
        .where(eq(studentProfiles.status, "pending"))
        .orderBy(desc(studentProfiles.createdAt));

      return rows.map((p) => {
        const links = Object.entries(p.socialsJson ?? {})
          .filter(([, value]) => Boolean(value))
          .map(([k, v]) => `${k}: ${v}`)
          .join(" · ");
        const parts = [p.roleTagline, p.bio, p.avatarUrl ? `avatar: ${p.avatarUrl}` : null, links].filter(Boolean);
        return {
          id: p.id,
          entity: "profile",
          label: "Profile",
          title: p.displayName,
          detail: parts.join(" — "),
          createdAt: p.createdAt.toISOString(),
        };
      });
    },
  },
  photo: {
    table: photos,
    label: "Photo",
    revalidatePaths: ["/admin", "/", "/memories"],
    async fetchPending(db) {
      const rows = await db
        .select()
        .from(photos)
        .where(eq(photos.status, "pending"))
        .orderBy(desc(photos.createdAt));

      return rows.map((p) => ({
        id: p.id,
        entity: "photo",
        label: "Photo",
        title: p.caption,
        detail: p.blobUrl,
        createdAt: p.createdAt.toISOString(),
      }));
    },
  },
  milestone: {
    table: milestones,
    label: "Milestone",
    revalidatePaths: ["/admin", "/", "/journey"],
    async fetchPending(db) {
      const rows = await db
        .select()
        .from(milestones)
        .where(eq(milestones.status, "pending"))
        .orderBy(desc(milestones.createdAt));

      return rows.map((m) => ({
        id: m.id,
        entity: "milestone",
        label: "Milestone",
        title: `${m.displayDateLabel} — ${m.title}`,
        detail: m.summary,
        createdAt: m.createdAt.toISOString(),
      }));
    },
  },
  confession: {
    table: confessions,
    label: "Confession",
    revalidatePaths: ["/admin", "/confessions"],
    async fetchPending(db) {
      // Strict projection: never select or return rateLimitHash.
      const rows = await db
        .select({
          id: confessions.id,
          body: confessions.body,
          noteColor: confessions.noteColor,
          createdAt: confessions.createdAt,
        })
        .from(confessions)
        .where(eq(confessions.status, "pending"))
        .orderBy(desc(confessions.createdAt));

      return rows.map((c) => ({
        id: c.id,
        entity: "confession",
        label: "Confession",
        title: `Note (${c.noteColor})`,
        detail: c.body,
        createdAt: c.createdAt.toISOString(),
      }));
    },
  },
  guestbook: {
    table: guestbookEntries,
    label: "Guestbook Note",
    revalidatePaths: ["/admin", "/guestbook"],
    async fetchPending(db) {
      const rows = await db
        .select()
        .from(guestbookEntries)
        .where(eq(guestbookEntries.status, "pending"))
        .orderBy(desc(guestbookEntries.createdAt));

      return rows.map((g) => ({
        id: g.id,
        entity: "guestbook",
        label: "Guestbook Note",
        title: g.authorDisplayName,
        detail: g.message,
        createdAt: g.createdAt.toISOString(),
      }));
    },
  },
  timeCapsule: {
    table: timeCapsuleLetters,
    label: "Time Capsule Letter",
    revalidatePaths: ["/admin", "/time-capsule"],
    async fetchPending(db) {
      const rows = await db
        .select()
        .from(timeCapsuleLetters)
        .where(eq(timeCapsuleLetters.status, "pending"))
        .orderBy(desc(timeCapsuleLetters.createdAt));

      return rows.map((t) => ({
        id: t.id,
        entity: "timeCapsule",
        label: "Time Capsule Letter",
        title: `${t.title} (To: ${t.recipientLabel})`,
        detail: `Reveals ${t.revealAt.toISOString().slice(0, 10)} — ${t.body}`,
        createdAt: t.createdAt.toISOString(),
      }));
    },
  },
  nomination: {
    table: awardNominations,
    label: "Nomination",
    revalidatePaths: ["/admin", "/hall-of-fame"],
    async fetchPending(db) {
      const rows = await db
        .select({
          id: awardNominations.id,
          reason: awardNominations.reason,
          createdAt: awardNominations.createdAt,
          nomineeName: studentProfiles.displayName,
          categoryTitle: awardCategories.title,
        })
        .from(awardNominations)
        .innerJoin(studentProfiles, eq(awardNominations.nomineeProfileId, studentProfiles.id))
        .innerJoin(awardCategories, eq(awardNominations.categoryId, awardCategories.id))
        .where(eq(awardNominations.status, "pending"))
        .orderBy(desc(awardNominations.createdAt));

      return rows.map((n) => ({
        id: n.id,
        entity: "nomination",
        label: "Nomination",
        title: `${n.nomineeName} — ${n.categoryTitle}`,
        detail: n.reason,
        createdAt: n.createdAt.toISOString(),
      }));
    },
  },
  project: {
    table: projects,
    label: "Project",
    revalidatePaths: ["/admin", "/", "/projects"],
    async fetchPending(db) {
      const rows = await db
        .select()
        .from(projects)
        .where(eq(projects.status, "pending"))
        .orderBy(desc(projects.createdAt));

      return rows.map((pr) => {
        const links = [pr.repoUrl ? `repo: ${pr.repoUrl}` : null, pr.liveUrl ? `live: ${pr.liveUrl}` : null]
          .filter(Boolean)
          .join(" · ");
        const parts = [pr.tagline, pr.description, links].filter(Boolean);
        return {
          id: pr.id,
          entity: "project",
          label: "Project",
          title: pr.title,
          detail: parts.join(" — "),
          createdAt: pr.createdAt.toISOString(),
        };
      });
    },
  },
};

export interface BatchmateAccessRow {
  id: string;
  name: string;
  email: string;
  role: "batchmate" | "steward";
}

export interface AllowlistSummary {
  total: number;
  claimed: number;
}

const allowlistSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  fullName: z.string().trim().min(2).max(80),
  rollNumber: z.string().trim().max(32).optional().or(z.literal("")),
  defaultRole: z.enum(["batchmate", "steward"]).default("batchmate"),
});

export async function listPendingModerationItems() {
  const db = getDb();
  const [entityQueues, allowlist, users] = await Promise.all([
    Promise.all(
      MODERATABLE_ENTITIES.map(async (entity) => [entity, await MODERATION_REGISTRY[entity].fetchPending(db)] as const)
    ),
    db.select().from(batchAllowlist).orderBy(desc(batchAllowlist.createdAt)),
    db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      })
      .from(user)
      .orderBy(desc(user.role), asc(user.name)),
  ]);

  const batchmates: BatchmateAccessRow[] = users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
  }));

  const allowlistSummary: AllowlistSummary = {
    total: allowlist.length,
    claimed: allowlist.filter((row) => Boolean(row.claimedByUserId)).length,
  };

  const byEntity = Object.fromEntries(entityQueues) as Record<ModeratableEntity, ModerationQueueItem[]>;
  const queue = MODERATABLE_ENTITIES.flatMap((entity) => byEntity[entity]);

  return {
    queue,
    pendingProfiles: byEntity.profile,
    pendingPhotos: byEntity.photo,
    pendingMilestones: byEntity.milestone,
    pendingConfessions: byEntity.confession,
    pendingGuestbook: byEntity.guestbook,
    pendingCapsules: byEntity.timeCapsule,
    pendingNominations: byEntity.nomination,
    pendingProjects: byEntity.project,
    allowlist,
    allowlistSummary,
    batchmates,
  };
}

const moderateEntitySchema = z.object({
  entity: z.enum(MODERATABLE_ENTITIES),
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
  const entry = MODERATION_REGISTRY[parsed.data.entity];
  const target = entry.table;

  const updateValues = entry.hasUpdatedAt
    ? { status: parsed.data.decision, moderatedBy: stewardUserId, updatedAt: sql`now()` as unknown as Date }
    : { status: parsed.data.decision, moderatedBy: stewardUserId };

  const [updated] = await db
    .update(target)
    .set(updateValues)
    .where(eq(target.id, parsed.data.id))
    .returning({ id: target.id, status: target.status });

  if (!updated) {
    throw new NotFoundError(`${parsed.data.entity} item not found.`);
  }

  return {
    ...updated,
    revalidatePaths: entry.revalidatePaths,
  };
}

export async function addAllowlistEntry(rawInput: z.input<typeof allowlistSchema>) {
  const parsed = allowlistSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid allowlist entry.");
  }

  const normalizedEmail = normalizeEmail(parsed.data.email);
  const normalizedRoll = parsed.data.rollNumber?.trim().toUpperCase() || null;

  const db = getDb();
  if (normalizedRoll) {
    const [existingRoll] = await db
      .select({ id: batchAllowlist.id })
      .from(batchAllowlist)
      .where(eq(batchAllowlist.rollNumber, normalizedRoll))
      .limit(1);
    if (existingRoll) {
      throw new ValidationError("That roll number is already on the batch allowlist.");
    }
  }

  const [created] = await db
    .insert(batchAllowlist)
    .values({
      email: normalizedEmail,
      fullName: parsed.data.fullName,
      rollNumber: normalizedRoll,
      defaultRole: parsed.data.defaultRole,
    })
    .onConflictDoNothing({ target: batchAllowlist.email })
    .returning();

  if (!created) {
    throw new ValidationError("That email is already on the batch allowlist.");
  }
  return created;
}

export async function provisionBatchmate(rawInput: z.input<typeof allowlistSchema>) {
  const rawRoll = typeof rawInput.rollNumber === "string" ? rawInput.rollNumber.trim().toUpperCase() : "";
  if (rawRoll && rawRoll.length < 8) {
    throw new ValidationError("Class Roll Number must be at least 8 characters.");
  }

  const entry = await addAllowlistEntry({ ...rawInput, rollNumber: rawRoll });

  if (!entry.rollNumber) {
    return { entry, accountProvisioned: false };
  }

  const db = getDb();
  try {
    await createCredentialUserWithoutSession({
      name: entry.fullName,
      email: entry.email,
      password: entry.rollNumber,
      role: entry.defaultRole,
    });
  } catch (err) {
    await db.delete(batchAllowlist).where(eq(batchAllowlist.id, entry.id)).catch(() => {});
    throw err;
  }

  return { entry, accountProvisioned: true };
}

const updateRoleSchema = z.object({
  targetUserId: z.string().trim().min(1, "Invalid batchmate identifier."),
  newRole: z.enum(["batchmate", "steward"]),
});

export async function updateBatchmateRole(
  targetUserId: string,
  newRole: "batchmate" | "steward",
  actingStewardUserId: string
) {
  const parsed = updateRoleSchema.safeParse({ targetUserId, newRole });
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid role update.");
  }

  if (parsed.data.targetUserId === actingStewardUserId && parsed.data.newRole === "batchmate") {
    throw new ValidationError("You cannot remove your own Steward access.");
  }

  const db = getDb();
  const [updated] = await db
    .update(user)
    .set({ role: parsed.data.newRole, updatedAt: sql`now()` })
    .where(eq(user.id, parsed.data.targetUserId))
    .returning({ id: user.id, name: user.name, email: user.email, role: user.role });

  if (!updated) {
    throw new NotFoundError("Batchmate account not found.");
  }

  await db
    .update(batchAllowlist)
    .set({ defaultRole: parsed.data.newRole })
    .where(eq(batchAllowlist.email, updated.email));

  return updated;
}
