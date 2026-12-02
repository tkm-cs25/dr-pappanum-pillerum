import { and, asc, count, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import {
  awardCategories,
  awardNominations,
  awardVotes,
  projects,
  studentProfiles,
} from "@/lib/db/schema";
import { ForbiddenError, NotFoundError, ValidationError } from "@/lib/db/errors";
import { optionalHttpUrlSchema } from "@/lib/validation/url";

const nominationSchema = z.object({
  categoryId: z.string().uuid(),
  nomineeProfileId: z.string().uuid(),
  reason: z.string().trim().min(5, "Add a friendly reason for the nomination.").max(300),
});

const castVoteSchema = z.object({
  categoryId: z.string().uuid("Invalid award category."),
  nominationId: z.string().uuid("Invalid nomination."),
});

const projectSchema = z.object({
  title: z.string().trim().min(2).max(100),
  tagline: z.string().trim().min(4).max(140),
  description: z.string().trim().min(10).max(1500),
  category: z.string().trim().min(2).max(60),
  repoUrl: optionalHttpUrlSchema("Repository URL must be a valid http(s) URL."),
  liveUrl: optionalHttpUrlSchema("Live demo URL must be a valid http(s) URL."),
});

export async function listAwardCategoriesWithStandings(viewerUserId?: string) {
  const db = getDb();
  const [categories, nominationsWithCounts, viewerVotes] = await Promise.all([
    db.select().from(awardCategories).orderBy(asc(awardCategories.displayOrder)),
    db
      .select({
        id: awardNominations.id,
        categoryId: awardNominations.categoryId,
        nomineeProfileId: awardNominations.nomineeProfileId,
        nomineeName: studentProfiles.displayName,
        nomineeSlug: studentProfiles.slug,
        reason: awardNominations.reason,
        voteCount: count(awardVotes.id),
      })
      .from(awardNominations)
      .innerJoin(studentProfiles, eq(awardNominations.nomineeProfileId, studentProfiles.id))
      .leftJoin(awardVotes, eq(awardVotes.nominationId, awardNominations.id))
      .where(
        and(
          eq(awardNominations.status, "approved"),
          eq(studentProfiles.status, "approved"),
          eq(studentProfiles.consentApproved, true)
        )
      )
      .groupBy(awardNominations.id, studentProfiles.displayName, studentProfiles.slug),
    viewerUserId
      ? db
          .select({
            categoryId: awardVotes.categoryId,
            nominationId: awardVotes.nominationId,
          })
          .from(awardVotes)
          .where(eq(awardVotes.voterUserId, viewerUserId))
      : Promise.resolve([]),
  ]);

  const voteByCategory = new Map(viewerVotes.map((v) => [v.categoryId, v.nominationId]));

  return categories.map((cat) => ({
    ...cat,
    myVoteNominationId: voteByCategory.get(cat.id) ?? null,
    nominations: nominationsWithCounts
      .filter((n) => n.categoryId === cat.id)
      .sort((a, b) => Number(b.voteCount) - Number(a.voteCount)),
  }));
}

export async function submitNomination(
  userId: string,
  rawInput: z.input<typeof nominationSchema>
) {
  const parsed = nominationSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid nomination.");
  }

  const db = getDb();
  const [[category], [profile]] = await Promise.all([
    db
      .select({ id: awardCategories.id })
      .from(awardCategories)
      .where(eq(awardCategories.id, parsed.data.categoryId))
      .limit(1),
    db
      .select({ id: studentProfiles.id })
      .from(studentProfiles)
      .where(
        and(
          eq(studentProfiles.id, parsed.data.nomineeProfileId),
          eq(studentProfiles.status, "approved"),
          eq(studentProfiles.consentApproved, true)
        )
      )
      .limit(1),
  ]);

  if (!category) {
    throw new NotFoundError("Award category not found.");
  }
  if (!profile) {
    throw new NotFoundError("Approved batchmate profile not found.");
  }

  const [created] = await db
    .insert(awardNominations)
    .values({
      categoryId: parsed.data.categoryId,
      nomineeProfileId: parsed.data.nomineeProfileId,
      reason: parsed.data.reason,
      nominatedBy: userId,
      status: "pending",
    })
    .onConflictDoNothing({
      target: [awardNominations.categoryId, awardNominations.nomineeProfileId],
    })
    .returning();

  if (!created) {
    throw new ValidationError("This batchmate is already nominated in that category.");
  }
  return created;
}

export async function castAwardVote(
  voterUserId: string,
  rawInput: { categoryId: string; nominationId: string }
) {
  const parsed = castVoteSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid vote selection.");
  }
  const input = parsed.data;

  const db = getDb();
  const [category] = await db
    .select()
    .from(awardCategories)
    .where(eq(awardCategories.id, input.categoryId))
    .limit(1);

  if (!category) throw new NotFoundError("Award category not found.");
  if (!category.votingOpen) throw new ForbiddenError("Voting is closed for this category.");

  const [nomination] = await db
    .select()
    .from(awardNominations)
    .where(
      and(
        eq(awardNominations.id, input.nominationId),
        eq(awardNominations.categoryId, input.categoryId),
        eq(awardNominations.status, "approved")
      )
    )
    .limit(1);

  if (!nomination) throw new NotFoundError("Approved nomination not found in this category.");

  const [vote] = await db
    .insert(awardVotes)
    .values({
      categoryId: input.categoryId,
      nominationId: input.nominationId,
      voterUserId,
    })
    .onConflictDoUpdate({
      target: [awardVotes.categoryId, awardVotes.voterUserId],
      set: { nominationId: input.nominationId, createdAt: new Date() },
    })
    .returning();

  return vote;
}

export async function submitProject(userId: string, rawInput: z.input<typeof projectSchema>) {
  const parsed = projectSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid project.");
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
    .insert(projects)
    .values({
      slug,
      title: parsed.data.title,
      tagline: parsed.data.tagline,
      description: parsed.data.description,
      category: parsed.data.category,
      repoUrl: parsed.data.repoUrl || null,
      liveUrl: parsed.data.liveUrl || null,
      createdBy: userId,
      status: "pending",
    })
    .returning();
  return created;
}

export async function listApprovedProjects(limit = 30, offset = 0) {
  const safeLimit = Math.min(100, Math.max(1, Math.trunc(limit)));
  const safeOffset = Math.min(25_000, Math.max(0, Math.trunc(offset)));
  const db = getDb();
  return db
    .select()
    .from(projects)
    .where(eq(projects.status, "approved"))
    .orderBy(desc(projects.createdAt))
    .limit(safeLimit)
    .offset(safeOffset);
}
