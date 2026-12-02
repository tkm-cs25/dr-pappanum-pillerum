import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  awardCategories,
  awardVotes,
  projects,
  studentProfiles,
  user,
} from "@/lib/db/schema";
import {
  castAwardVote,
  listApprovedProjects,
  listAwardCategoriesWithStandings,
  submitNomination,
  submitProject,
} from "@/lib/services/awards-projects";
import { listPendingModerationItems, moderateEntity } from "@/lib/services/admin";
import { upsertStudentProfile } from "@/lib/services/people";
import { ForbiddenError, NotFoundError, ValidationError } from "@/lib/db/errors";

const stamp = Date.now();
const voter1 = `voter1-${stamp}`;
const voter2 = `voter2-${stamp}`;
const nominee1User = `nom1-${stamp}`;
const nominee2User = `nom2-${stamp}`;
const nominee3User = `nom3-${stamp}`;
const stewardId = `award-steward-${stamp}`;
let categoryId = "";
let closedCategoryId = "";
let nom1Id = "";
let nom2Id = "";
let p1Id = "";
let p3Id = "";

describe("Hall of Fame voting & SQL aggregation vertical slice", () => {
  beforeAll(async () => {
    const db = getDb();
    await db.insert(user).values([
      { id: voter1, name: "Voter One", email: `${voter1}@tkmce.ac.in`, role: "batchmate" },
      { id: voter2, name: "Voter Two", email: `${voter2}@tkmce.ac.in`, role: "batchmate" },
      { id: nominee1User, name: "Nominee One", email: `${nominee1User}@tkmce.ac.in`, role: "batchmate" },
      { id: nominee2User, name: "Nominee Two", email: `${nominee2User}@tkmce.ac.in`, role: "batchmate" },
      { id: nominee3User, name: "Nominee Three", email: `${nominee3User}@tkmce.ac.in`, role: "batchmate" },
      { id: stewardId, name: "Award Steward", email: `${stewardId}@tkmce.ac.in`, role: "steward" },
    ]);

    const p1 = await upsertStudentProfile(nominee1User, {
      displayName: "Nominee One",
      roleTagline: "Always debugging",
      accentColor: "sage",
      consentApproved: true,
    });
    const p2 = await upsertStudentProfile(nominee2User, {
      displayName: "Nominee Two",
      roleTagline: "Always shipping",
      accentColor: "clay",
      consentApproved: true,
    });
    const p3 = await upsertStudentProfile(nominee3User, {
      displayName: "Nominee Three",
      roleTagline: "Always prototyping",
      accentColor: "blue",
      consentApproved: true,
    });
    await moderateEntity("profile", p1.id, stewardId, "approved");
    await moderateEntity("profile", p2.id, stewardId, "approved");
    await moderateEntity("profile", p3.id, stewardId, "approved");
    p1Id = p1.id;
    p3Id = p3.id;

    const [cat] = await db
      .insert(awardCategories)
      .values({
        slug: `test-cat-${stamp}`,
        title: "Test Legend",
        subtitle: "Testing SQL tallies",
        displayOrder: 99,
      })
      .returning();
    categoryId = cat.id;

    const [closedCat] = await db
      .insert(awardCategories)
      .values({
        slug: `test-closed-cat-${stamp}`,
        title: "Closed Award",
        subtitle: "Voting already closed",
        displayOrder: 100,
        votingOpen: false,
      })
      .returning();
    closedCategoryId = closedCat.id;

    const n1 = await submitNomination(voter1, {
      categoryId,
      nomineeProfileId: p1.id,
      reason: "Debugged prod at 2 AM",
    });
    const n2 = await submitNomination(voter2, {
      categoryId,
      nomineeProfileId: p2.id,
      reason: "Shipped the whole app in one night",
    });
    nom1Id = n1.id;
    nom2Id = n2.id;

    await moderateEntity("nomination", nom1Id, stewardId, "approved");
    await moderateEntity("nomination", nom2Id, stewardId, "approved");
  });

  afterAll(async () => {
    const db = getDb();
    await db.delete(projects).where(eq(projects.createdBy, voter1));
    if (categoryId) {
      await db.delete(awardCategories).where(eq(awardCategories.id, categoryId));
    }
    if (closedCategoryId) {
      await db.delete(awardCategories).where(eq(awardCategories.id, closedCategoryId));
    }
    for (const id of [voter1, voter2, nominee1User, nominee2User, nominee3User, stewardId]) {
      await db.delete(studentProfiles).where(eq(studentProfiles.userId, id));
      await db.delete(user).where(eq(user.id, id));
    }
  });

  it("test_awardVoting_oneVotePerCategoryUpdatesCleanlyAndAggregatesInSql", async () => {
    await castAwardVote(voter1, { categoryId, nominationId: nom1Id });
    // Switching vote in same category should update, NOT create a 2nd vote row
    await castAwardVote(voter1, { categoryId, nominationId: nom2Id });
    await castAwardVote(voter2, { categoryId, nominationId: nom2Id });

    const db = getDb();
    const rawVotes = await db.select().from(awardVotes).where(eq(awardVotes.categoryId, categoryId));
    expect(rawVotes).toHaveLength(2);

    const standings = await listAwardCategoriesWithStandings(voter1);
    const cat = standings.find((c) => c.id === categoryId);
    expect(cat?.myVoteNominationId).toBe(nom2Id);
    expect(Number(cat?.nominations.find((n) => n.id === nom2Id)?.voteCount)).toBe(2);
    expect(Number(cat?.nominations.find((n) => n.id === nom1Id)?.voteCount)).toBe(0);
  });

  it("test_nominationSubmission_duplicateNomineeInCategory_throwsValidationError", async () => {
    await expect(
      submitNomination(voter2, {
        categoryId,
        nomineeProfileId: p1Id,
        reason: "Trying to nominate the same Batchmate twice in one category.",
      })
    ).rejects.toThrow(ValidationError);
  });

  it("test_awardVoting_unapprovedNomination_throwsNotFoundError", async () => {
    const pendingNomination = await submitNomination(voter1, {
      categoryId,
      nomineeProfileId: p3Id,
      reason: "Still waiting for Steward approval before voting opens.",
    });

    await expect(
      castAwardVote(voter1, { categoryId, nominationId: pendingNomination.id })
    ).rejects.toThrow(NotFoundError);
  });

  it("test_awardVoting_closedCategory_throwsForbiddenError", async () => {
    const closedNom = await submitNomination(voter1, {
      categoryId: closedCategoryId,
      nomineeProfileId: p1Id,
      reason: "Nominated for a category whose voting window has closed.",
    });
    await moderateEntity("nomination", closedNom.id, stewardId, "approved");

    await expect(
      castAwardVote(voter1, { categoryId: closedCategoryId, nominationId: closedNom.id })
    ).rejects.toThrow(ForbiddenError);
  });

  it("test_projectLifecycle_pendingHiddenThenStewardApproved_appearsInPublicProjects", async () => {
    const created = await submitProject(voter1, {
      title: `Kahanni Rover ${stamp}`,
      tagline: "Autonomous campus delivery bot",
      description: "Built by the 2025 CSE batch for the final-year hardware showcase.",
      category: "Hardware",
      repoUrl: "https://github.com/tkmce-cse-2025/kahanni-rover",
      liveUrl: "https://rover.example.com",
    });

    expect(created.status).toBe("pending");
    const publicBefore = await listApprovedProjects(100);
    expect(publicBefore.some((p) => p.id === created.id)).toBe(false);

    const queue = await listPendingModerationItems();
    expect(queue.pendingProjects.some((p) => p.id === created.id)).toBe(true);

    await moderateEntity("project", created.id, stewardId, "approved");

    const publicAfter = await listApprovedProjects(100);
    expect(publicAfter.some((p) => p.id === created.id)).toBe(true);
  });

  it("test_projectModeration_rejectedBySteward_staysHiddenFromPublicProjects", async () => {
    const created = await submitProject(voter1, {
      title: `Rejected Prototype ${stamp}`,
      tagline: "Incomplete draft submission",
      description: "This draft project should remain hidden after Steward rejection.",
      category: "Web app",
    });

    await moderateEntity("project", created.id, stewardId, "rejected");

    const publicProjects = await listApprovedProjects(100);
    expect(publicProjects.some((p) => p.id === created.id)).toBe(false);
  });
});
