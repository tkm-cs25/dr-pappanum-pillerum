"use server";

import { revalidatePath } from "next/cache";
import { requireSteward } from "@/lib/auth/session";
import { addAllowlistEntry, moderateEntity, type ModeratableEntity } from "@/lib/services/admin";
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
    return { ok: true, message: `Marked as ${decision}.` };
  } catch (err) {
    return toActionError(err);
  }
}

export async function addAllowlistAction(formData: FormData): Promise<ActionResult> {
  try {
    await requireSteward();
    await addAllowlistEntry({
      email: String(formData.get("email") ?? ""),
      fullName: String(formData.get("fullName") ?? ""),
      rollNumber: String(formData.get("rollNumber") ?? ""),
      defaultRole: (String(formData.get("defaultRole") ?? "batchmate") as "batchmate" | "steward"),
    });
    revalidatePath("/admin");
    return { ok: true, message: "Added to the 2025 CSE batch allowlist." };
  } catch (err) {
    return toActionError(err);
  }
}
