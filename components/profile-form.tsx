"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { upload } from "@vercel/blob/client";
import { saveMyProfileAction } from "@/lib/actions/people";

const ALLOWED_AVATAR_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_AVATAR_BYTES = 8 * 1024 * 1024;

interface ExistingProfile {
  displayName: string;
  nickname: string | null;
  roleTagline: string;
  bio: string | null;
  avatarUrl: string | null;
  accentColor: "sage" | "clay" | "blue" | "rose";
  status: "pending" | "approved" | "rejected";
  socialsJson: { github?: string; linkedin?: string; instagram?: string };
}

export function ProfileForm({ existing }: { existing: ExistingProfile | null }) {
  const [isPending, startTransition] = useTransition();
  const inFlightRef = useRef(false);
  const [avatarUrl, setAvatarUrl] = useState<string>(existing?.avatarUrl ?? "");
  const [avatarChanged, setAvatarChanged] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!avatarChanged) {
      setAvatarUrl(existing?.avatarUrl ?? "");
    }
  }, [existing?.avatarUrl, avatarChanged]);

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarError(null);

    if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
      setAvatarError("Only JPEG, PNG, and WebP profile photos are allowed.");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setAvatarError("Profile photo must be 8 MB or smaller.");
      e.target.value = "";
      return;
    }

    setUploadingAvatar(true);
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const blob = await upload(`avatars/${safeName}`, file, {
        access: "public",
        handleUploadUrl: "/api/uploads/blob",
      });
      setAvatarUrl(blob.url);
      setAvatarChanged(true);
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : "Could not upload profile photo.");
    } finally {
      setUploadingAvatar(false);
      e.target.value = "";
    }
  }

  function handleRemoveAvatar() {
    setAvatarUrl("");
    setAvatarChanged(true);
    setAvatarError(null);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Synchronous ref lock guarantees button idempotency even under rapid double-clicks.
    if (inFlightRef.current || isPending || uploadingAvatar) {
      return;
    }
    inFlightRef.current = true;
    const fd = new FormData(e.currentTarget);
    if (avatarChanged) {
      fd.set("avatarUrl", avatarUrl);
    } else {
      fd.delete("avatarUrl");
    }
    setFeedback(null);
    startTransition(async () => {
      try {
        const res = await saveMyProfileAction(fd);
        if (res.ok) {
          setAvatarChanged(false);
          setFeedback({ ok: true, text: res.message ?? "Saved!" });
        } else {
          setFeedback({ ok: false, text: res.error });
        }
      } finally {
        inFlightRef.current = false;
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[#D9B98C] bg-[#FAF4E8] p-6 shadow-sm space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-xl text-[#34312D]">
          {existing ? "Edit your batch profile" : "Create your batch profile"}
        </h2>
        {existing && (
          <span className="rounded-full bg-[#EFE4CC] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#6E655A]">
            Status: {existing.status}
          </span>
        )}
      </div>

      {existing?.status === "pending" && (
        <p className="rounded-lg border border-[#D9B98C] bg-[#EFE4CC]/70 px-3.5 py-2 text-xs text-[#5C5349]">
          Your profile is currently awaiting Steward approval. You can still edit your details or add a profile photo below.
        </p>
      )}
      {existing?.status === "approved" && (
        <p className="rounded-lg border border-[#D9B98C] bg-[#EFE4CC]/70 px-3.5 py-2 text-xs text-[#5C5349]">
          Note: Saving changes will temporarily hide your published profile from the directory until a Steward re-approves it.
        </p>
      )}
      {existing?.status === "rejected" && (
        <p className="rounded-lg border border-[#A65E3F]/40 bg-[#A65E3F]/10 px-3.5 py-2 text-xs text-[#8B4326]">
          Your previous profile submission was not approved. Update your details below and resubmit for review.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[#D9B98C]/70 bg-white/70 p-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#D9B98C] bg-[#EFE4CC] font-serif text-lg font-semibold text-[#34312D]">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt="Profile preview" className="h-full w-full object-cover" />
          ) : (
            <span>{(existing?.displayName ?? "B").slice(0, 2).toUpperCase()}</span>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <label
            htmlFor="profile-avatar-file"
            className="block text-xs font-semibold uppercase tracking-wider text-[#6E655A]"
          >
            Profile Photo (optional · JPEG, PNG, WebP · max 8 MB)
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <input
              id="profile-avatar-file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={uploadingAvatar || isPending}
              onChange={handleAvatarChange}
              className="text-xs text-[#34312D] file:mr-3 file:rounded-full file:border-0 file:bg-[#34312D] file:px-3.5 file:py-1.5 file:text-xs file:font-medium file:text-[#F6EEDC] disabled:opacity-50"
            />
            {avatarUrl && (
              <button
                type="button"
                disabled={uploadingAvatar || isPending}
                onClick={handleRemoveAvatar}
                className="text-xs font-semibold text-[#A65E3F] underline disabled:opacity-50"
              >
                Remove photo
              </button>
            )}
          </div>
          {uploadingAvatar && <p className="text-xs text-[#6E655A]">Uploading profile photo...</p>}
          {avatarError && <p className="text-xs text-[#8B4326]">{avatarError}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label
            htmlFor="profile-display-name"
            className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6E655A]"
          >
            Display Name *
          </label>
          <input
            id="profile-display-name"
            name="displayName"
            required
            defaultValue={existing?.displayName ?? ""}
            className="w-full rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
          />
        </div>
        <div>
          <label
            htmlFor="profile-nickname"
            className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6E655A]"
          >
            Nickname (optional)
          </label>
          <input
            id="profile-nickname"
            name="nickname"
            defaultValue={existing?.nickname ?? ""}
            className="w-full rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
          />
        </div>
        <div>
          <label
            htmlFor="profile-tagline"
            className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6E655A]"
          >
            Batch Tagline *
          </label>
          <input
            id="profile-tagline"
            name="roleTagline"
            required
            placeholder="e.g. Chief last-minute expert"
            defaultValue={existing?.roleTagline ?? ""}
            className="w-full rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
          />
        </div>
        <div>
          <label
            htmlFor="profile-accent-color"
            className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6E655A]"
          >
            Card Color
          </label>
          <select
            id="profile-accent-color"
            name="accentColor"
            defaultValue={existing?.accentColor ?? "sage"}
            className="w-full rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
          >
            <option value="sage">Olive Sage</option>
            <option value="clay">Terracotta Clay</option>
            <option value="blue">Ink Blue</option>
            <option value="rose">Warm Rose</option>
          </select>
        </div>
      </div>

      <div>
        <label
          htmlFor="profile-bio"
          className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6E655A]"
        >
          Short Bio
        </label>
        <textarea
          id="profile-bio"
          name="bio"
          rows={3}
          defaultValue={existing?.bio ?? ""}
          placeholder="Favorite TKM memory, hostel story, or a note for the batch..."
          className="w-full rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <input
          name="github"
          type="url"
          placeholder="GitHub URL"
          defaultValue={existing?.socialsJson?.github ?? ""}
          className="rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
        />
        <input
          name="linkedin"
          type="url"
          placeholder="LinkedIn URL"
          defaultValue={existing?.socialsJson?.linkedin ?? ""}
          className="rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
        />
        <input
          name="instagram"
          type="url"
          placeholder="Instagram URL"
          defaultValue={existing?.socialsJson?.instagram ?? ""}
          className="rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
        />
      </div>

      <label className="flex items-start gap-2 text-sm text-[#34312D]">
        <input type="checkbox" name="consentApproved" required defaultChecked={Boolean(existing)} className="mt-1" />
        <span>I consent to publishing my name, tagline, and details in the 2025 CSE Kahanni memory book.</span>
      </label>

      {feedback && (
        <p
          className={`rounded-lg px-3 py-2 text-sm ${
            feedback.ok
              ? "bg-[#526B50]/15 text-[#354B34]"
              : "bg-[#A65E3F]/15 text-[#8B4326]"
          }`}
        >
          {feedback.text}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending || uploadingAvatar}
        aria-busy={isPending || uploadingAvatar}
        className="rounded-full bg-[#34312D] px-6 py-2.5 text-sm font-medium text-[#F6EEDC] transition hover:opacity-90 disabled:opacity-50"
      >
        {uploadingAvatar
          ? "Uploading photo..."
          : isPending
            ? "Saving..."
            : existing
              ? "Save & resubmit for approval"
              : "Submit profile for approval"}
      </button>
    </form>
  );
}
