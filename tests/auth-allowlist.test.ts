import { afterAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { batchAllowlist, user } from "@/lib/db/schema";
import { getAuth } from "@/lib/auth";
import { ForbiddenError, UnauthorizedError, ValidationError } from "@/lib/db/errors";
import { assertBatchmateSession, assertStewardSession } from "@/lib/auth/session";
import { addAllowlistEntry, provisionBatchmate, updateBatchmateRole } from "@/lib/services/admin";

const stamp = Date.now();
const TEST_ALLOWED_EMAIL = `test-batchmate-${stamp}@tkmce.ac.in`;
const TEST_STEWARD_EMAIL = `test-steward-${stamp}@tkmce.ac.in`;
const TEST_DUP_EMAIL = `test-dup-${stamp}@tkmce.ac.in`;
const TEST_PROVISIONED_EMAIL = `test-provisioned-${stamp}@tkmce.ac.in`;
const TEST_PROVISIONED_ROLL = `B25T${String(stamp).slice(-4)}`;
const TEST_DENIED_EMAIL = `outsider-${stamp}@example.com`;

describe("Better Auth allowlist gate and Steward RBAC", () => {
  afterAll(async () => {
    const db = getDb();
    for (const email of [TEST_ALLOWED_EMAIL, TEST_STEWARD_EMAIL, TEST_DUP_EMAIL, TEST_PROVISIONED_EMAIL]) {
      await db.delete(user).where(eq(user.email, email));
      await db.delete(batchAllowlist).where(eq(batchAllowlist.email, email));
    }
  });

  it("test_signUp_nonAllowlistedEmail_isRejected", async () => {
    const auth = getAuth();
    await expect(
      auth.api.signUpEmail({
        body: {
          name: "Outsider",
          email: TEST_DENIED_EMAIL,
          password: "Password123!",
        },
      })
    ).rejects.toThrow(/allowlist/i);

    const db = getDb();
    const rows = await db.select().from(user).where(eq(user.email, TEST_DENIED_EMAIL));
    expect(rows).toHaveLength(0);
  });

  it("test_signUp_allowlistedEmail_succeedsAndClaimsAllowlistRow", async () => {
    const db = getDb();
    await db.insert(batchAllowlist).values({
      email: TEST_ALLOWED_EMAIL,
      fullName: "Test Batchmate",
      defaultRole: "batchmate",
    });

    const auth = getAuth();
    const res = await auth.api.signUpEmail({
      body: {
        name: "Test Batchmate",
        email: TEST_ALLOWED_EMAIL,
        password: "Password123!",
      },
    });

    expect(res.user.email).toBe(TEST_ALLOWED_EMAIL);

    const [claimed] = await db
      .select()
      .from(batchAllowlist)
      .where(eq(batchAllowlist.email, TEST_ALLOWED_EMAIL))
      .limit(1);

    expect(claimed?.claimedByUserId).toBe(res.user.id);
  });

  it("test_rbacGuards_enforceBatchmateAndStewardRoles", () => {
    expect(() => assertBatchmateSession(null)).toThrow(UnauthorizedError);
    expect(() =>
      assertStewardSession({
        user: { id: "u1", name: "A", email: "a@tkmce.ac.in", role: "batchmate" },
      })
    ).toThrow(ForbiddenError);

    const steward = assertStewardSession({
      user: { id: "u2", name: "S", email: "s@tkmce.ac.in", role: "steward" },
    });
    expect(steward.user.role).toBe("steward");
  });

  it("test_allowlistSignUpAndSignIn_stewardEntry_assignsStewardRoleAndAuthenticates", async () => {
    await addAllowlistEntry({
      email: TEST_STEWARD_EMAIL,
      fullName: "Steward SignIn Test",
      defaultRole: "steward",
    });

    const auth = getAuth();
    const signedUp = await auth.api.signUpEmail({
      body: {
        name: "Steward SignIn Test",
        email: TEST_STEWARD_EMAIL,
        password: "Password123!",
      },
    });
    expect((signedUp.user as { role?: string }).role).toBe("steward");

    const signedIn = await auth.api.signInEmail({
      body: {
        email: TEST_STEWARD_EMAIL,
        password: "Password123!",
      },
    });
    expect(signedIn.user.email).toBe(TEST_STEWARD_EMAIL);
    expect((signedIn.user as { role?: string }).role).toBe("steward");
  });

  it("test_allowlistCreation_duplicateEmail_throwsValidationError", async () => {
    await addAllowlistEntry({
      email: TEST_DUP_EMAIL,
      fullName: "Original Batchmate",
      defaultRole: "batchmate",
    });

    await expect(
      addAllowlistEntry({
        email: TEST_DUP_EMAIL.toUpperCase(),
        fullName: "Duplicate Batchmate",
        defaultRole: "batchmate",
      })
    ).rejects.toThrow(ValidationError);
  });

  it("test_provisionBatchmate_and_updateBatchmateRole_enablesDirectSignInAndStewardPromotion", async () => {
    const { accountProvisioned, temporaryPassword } = await provisionBatchmate({
      email: TEST_PROVISIONED_EMAIL,
      fullName: "Provisioned Batchmate",
      rollNumber: TEST_PROVISIONED_ROLL.toLowerCase(),
      defaultRole: "batchmate",
    });
    expect(accountProvisioned).toBe(true);
    expect(temporaryPassword).toBeTruthy();
    expect(temporaryPassword).not.toBe(TEST_PROVISIONED_ROLL);

    await expect(
      addAllowlistEntry({
        email: `another-${stamp}@tkmce.ac.in`,
        fullName: "Duplicate Roll",
        rollNumber: TEST_PROVISIONED_ROLL,
        defaultRole: "batchmate",
      })
    ).rejects.toThrow(ValidationError);

    const auth = getAuth();
    const signedIn = await auth.api.signInEmail({
      body: {
        email: TEST_PROVISIONED_EMAIL,
        password: temporaryPassword!,
      },
    });
    expect(signedIn.user.email).toBe(TEST_PROVISIONED_EMAIL);
    expect((signedIn.user as { role?: string }).role).toBe("batchmate");

    const promoted = await updateBatchmateRole(signedIn.user.id, "steward", "other-steward-id");
    expect(promoted.role).toBe("steward");

    await expect(
      updateBatchmateRole(signedIn.user.id, "batchmate", signedIn.user.id)
    ).rejects.toThrow(ValidationError);

    const demoted = await updateBatchmateRole(signedIn.user.id, "batchmate", "other-steward-id");
    expect(demoted.role).toBe("batchmate");

    const signInRes = await auth.api.signInEmail({
      body: {
        email: TEST_PROVISIONED_EMAIL,
        password: temporaryPassword!,
      },
      asResponse: true,
    });
    const setCookie = signInRes.headers.get("set-cookie");
    expect(setCookie).toBeTruthy();

    const newMixedPassword = `MyNewPass!${String(stamp).slice(-4)}`;
    await auth.api.changePassword({
      body: {
        currentPassword: temporaryPassword!,
        newPassword: newMixedPassword,
        revokeOtherSessions: true,
      },
      headers: new Headers({ cookie: setCookie! }),
    });

    await expect(
      auth.api.signInEmail({
        body: {
          email: TEST_PROVISIONED_EMAIL,
          password: temporaryPassword!,
        },
      })
    ).rejects.toThrow();

    const reSignedIn = await auth.api.signInEmail({
      body: {
        email: TEST_PROVISIONED_EMAIL,
        password: newMixedPassword,
      },
    });
    expect(reSignedIn.user.email).toBe(TEST_PROVISIONED_EMAIL);
  });
});
