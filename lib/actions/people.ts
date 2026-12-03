"use server";

import { revalidatePath } from "next/cache";
import { requireBatchmate } from "@/lib/auth/session";
import { upsertStudentProfile } from "@/lib/services/people";
import { toActionError, type ActionResult } from "./result";

export async function saveMyProfileAction(formData: FormData): Promise<ActionResult<{ slug: string }>> {
  try {
    const session = await requireBatchmate();
    const profile = await upsertStudentProfile(session.user.id, {
      displayName: String(formData.get("displayName") ?? ""),
      nickname: String(formData.get("nickname") ?? ""),
      roleTagline: String(formData.get("roleTagline") ?? ""),
      bio: String(formData.get("bio") ?? ""),
      ...(formData.has("avatarUrl") ? { avatarUrl: String(formData.get("avatarUrl") ?? "") } : {}),
      accentColor: (String(formData.get("accentColor") ?? "sage") as "sage" | "clay" | "blue" | "rose"),
      github: String(formData.get("github") ?? ""),
      linkedin: String(formData.get("linkedin") ?? ""),
      instagram: String(formData.get("instagram") ?? ""),
      consentApproved: formData.get("consentApproved") === "on" ? true : (false as never),
    });

    revalidatePath("/account");
    revalidatePath("/people");
    revalidatePath(`/people/${profile.slug}`);
    revalidatePath("/admin");
    revalidatePath("/");
    return {
      ok: true,
      data: { slug: profile.slug },
      message: "Profile saved and sent for Steward approval.",
    };
  } catch (err) {
    return toActionError(err);
  }
}
