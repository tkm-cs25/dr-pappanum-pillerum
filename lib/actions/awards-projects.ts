"use server";

import { revalidatePath } from "next/cache";
import { requireBatchmate } from "@/lib/auth/session";
import { castAwardVote, submitNomination, submitProject } from "@/lib/services/awards-projects";
import { toActionError, type ActionResult } from "./result";

export async function nominatePeerAction(formData: FormData): Promise<ActionResult> {
  try {
    const session = await requireBatchmate();
    await submitNomination(session.user.id, {
      categoryId: String(formData.get("categoryId") ?? ""),
      nomineeProfileId: String(formData.get("nomineeProfileId") ?? ""),
      reason: String(formData.get("reason") ?? ""),
    });
    revalidatePath("/hall-of-fame");
    revalidatePath("/admin");
    return { ok: true, message: "Nomination submitted for Steward approval!" };
  } catch (err) {
    return toActionError(err);
  }
}

export async function castVoteAction(categoryId: string, nominationId: string): Promise<ActionResult> {
  try {
    const session = await requireBatchmate();
    await castAwardVote(session.user.id, { categoryId, nominationId });
    revalidatePath("/hall-of-fame");
    return { ok: true, message: "Vote recorded!" };
  } catch (err) {
    return toActionError(err);
  }
}

export async function submitProjectAction(formData: FormData): Promise<ActionResult> {
  try {
    const session = await requireBatchmate();
    await submitProject(session.user.id, {
      title: String(formData.get("title") ?? ""),
      tagline: String(formData.get("tagline") ?? ""),
      description: String(formData.get("description") ?? ""),
      category: String(formData.get("category") ?? "Web app"),
      repoUrl: String(formData.get("repoUrl") ?? ""),
      liveUrl: String(formData.get("liveUrl") ?? ""),
    });
    revalidatePath("/projects");
    revalidatePath("/admin");
    revalidatePath("/");
    return { ok: true, message: "Project submitted for Steward approval!" };
  } catch (err) {
    return toActionError(err);
  }
}
