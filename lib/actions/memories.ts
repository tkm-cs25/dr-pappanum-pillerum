"use server";

import { revalidatePath } from "next/cache";
import { requireBatchmate, requireSteward } from "@/lib/auth/session";
import { createAlbum, submitMilestone, submitPhoto } from "@/lib/services/memories";
import { toActionError, type ActionResult } from "./result";

export async function createAlbumAction(formData: FormData): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await requireSteward();
    const album = await createAlbum(session.user.id, {
      title: String(formData.get("title") ?? ""),
      description: String(formData.get("description") ?? ""),
      category: String(formData.get("category") ?? "Campus life"),
      eventDate: String(formData.get("eventDate") ?? ""),
    });
    revalidatePath("/memories");
    return { ok: true, data: { id: album.id }, message: "Album created! Batchmates can now upload photos to it." };
  } catch (err) {
    return toActionError(err);
  }
}

export async function submitPhotoAction(input: {
  albumId: string;
  blobUrl: string;
  blobPathname: string;
  caption: string;
  shape: "tall" | "wide" | "square";
}): Promise<ActionResult> {
  try {
    const session = await requireBatchmate();
    await submitPhoto(session.user.id, input);
    revalidatePath("/memories");
    revalidatePath("/admin");
    revalidatePath("/");
    return { ok: true, message: "Photo uploaded and queued for Steward approval." };
  } catch (err) {
    return toActionError(err);
  }
}

export async function submitMilestoneAction(formData: FormData): Promise<ActionResult> {
  try {
    const session = await requireBatchmate();
    await submitMilestone(session.user.id, {
      title: String(formData.get("title") ?? ""),
      summary: String(formData.get("summary") ?? ""),
      eventDate: String(formData.get("eventDate") ?? ""),
      displayDateLabel: String(formData.get("displayDateLabel") ?? ""),
      category: String(formData.get("category") ?? "Campus"),
    });
    revalidatePath("/journey");
    revalidatePath("/admin");
    revalidatePath("/");
    return { ok: true, message: "Milestone submitted for Steward approval." };
  } catch (err) {
    return toActionError(err);
  }
}
