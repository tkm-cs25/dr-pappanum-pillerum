"use server";

import { revalidatePath } from "next/cache";
import { requireSteward } from "@/lib/auth/session";
import {
  moderateEntity,
  provisionBatchmate,
  toggleCategoryVoting,
  updateBatchmateRole,
  type ModeratableEntity,
} from "@/lib/services/admin";
import { toActionError, type ActionResult } from "./result";

export async function moderateEntityAction(
  entity: ModeratableEntity,
  id: string,
  decision: "approved" | "rejected"
): Promise<ActionResult> {
  try {
    const session = await requireSteward();
    const result = await moderateEntity(entity, id, session.user.id, decision);
    for (const path of result.revalidatePaths) {
      revalidatePath(path);
    }
    if (entity === "profile") {
      revalidatePath("/people/[slug]", "page");
    }
    return { ok: true, message: `Marked as ${decision}.` };
  } catch (err) {
    return toActionError(err);
  }
}

export async function addAllowlistAction(
  formData: FormData
): Promise<ActionResult<{ temporaryPassword?: string | null }>> {
  try {
    await requireSteward();
    const { entry, accountProvisioned, temporaryPassword } = await provisionBatchmate({
      email: String(formData.get("email") ?? ""),
      fullName: String(formData.get("fullName") ?? ""),
      rollNumber: String(formData.get("rollNumber") ?? ""),
      defaultRole: String(formData.get("defaultRole") ?? "batchmate") as "batchmate" | "steward",
    });
    revalidatePath("/admin");
    return {
      ok: true,
      data: { temporaryPassword },
      message: accountProvisioned && temporaryPassword
        ? `Added ${entry.fullName} (${entry.email}). One-time password: ${temporaryPassword} — share privately and ask them to change it in Account.`
        : `Added ${entry.fullName} to the 2025 CSE batch allowlist.`,
    };
  } catch (err) {
    return toActionError(err);
  }
}

export async function toggleCategoryVotingAction(
  categoryId: string,
  votingOpen: boolean
): Promise<ActionResult> {
  try {
    await requireSteward();
    const updated = await toggleCategoryVoting(categoryId, votingOpen);
    revalidatePath("/admin");
    revalidatePath("/hall-of-fame");
    return {
      ok: true,
      message: `${updated.title}: voting ${updated.votingOpen ? "opened" : "closed"}.`,
    };
  } catch (err) {
    return toActionError(err);
  }
}

export async function updateBatchmateRoleAction(
  targetUserId: string,
  newRole: "batchmate" | "steward"
): Promise<ActionResult> {
  try {
    const session = await requireSteward();
    const updated = await updateBatchmateRole(targetUserId, newRole, session.user.id);
    revalidatePath("/admin");
    revalidatePath("/account");
    revalidatePath("/memories");
    revalidatePath("/");
    return {
      ok: true,
      message:
        newRole === "steward"
          ? `${updated.name} now has Steward access.`
          : `Removed Steward access from ${updated.name}.`,
    };
  } catch (err) {
    return toActionError(err);
  }
}
