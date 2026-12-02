"use server";

import { revalidatePath } from "next/cache";
import { requireBatchmate } from "@/lib/auth/session";
import {
  submitConfession,
  submitGuestbookEntry,
  submitTimeCapsuleLetter,
} from "@/lib/services/community";
import { toActionError, type ActionResult } from "./result";

export async function submitConfessionAction(formData: FormData): Promise<ActionResult> {
  try {
    const session = await requireBatchmate();
    await submitConfession(session.user.id, {
      body: String(formData.get("body") ?? ""),
      noteColor: (String(formData.get("noteColor") ?? "yellow") as "yellow" | "pink" | "green"),
    });
    revalidatePath("/confessions");
    revalidatePath("/admin");
    return { ok: true, message: "Submitted anonymously! It will appear once a Steward approves it." };
  } catch (err) {
    return toActionError(err);
  }
}

export async function submitGuestbookAction(formData: FormData): Promise<ActionResult> {
  try {
    const session = await requireBatchmate();
    await submitGuestbookEntry(session.user.id, {
      authorDisplayName: String(formData.get("authorDisplayName") ?? session.user.name),
      message: String(formData.get("message") ?? ""),
    });
    revalidatePath("/guestbook");
    revalidatePath("/admin");
    return { ok: true, message: "Note received! It will appear on the wall after Steward approval." };
  } catch (err) {
    return toActionError(err);
  }
}

export async function submitTimeCapsuleAction(formData: FormData): Promise<ActionResult> {
  try {
    const session = await requireBatchmate();
    await submitTimeCapsuleLetter(session.user.id, {
      recipientLabel: String(formData.get("recipientLabel") ?? ""),
      title: String(formData.get("title") ?? ""),
      body: String(formData.get("body") ?? ""),
      revealAt: String(formData.get("revealAt") ?? ""),
      isPublicOnReveal: formData.get("isPublicOnReveal") === "on",
    });
    revalidatePath("/time-capsule");
    revalidatePath("/admin");
    return { ok: true, message: "Letter sealed! It will stay locked until its reveal date." };
  } catch (err) {
    return toActionError(err);
  }
}
