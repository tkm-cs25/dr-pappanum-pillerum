"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { upload } from "@vercel/blob/client";
import { saveMyProfileAction } from "@/lib/actions/people";

const ALLOWED_AVATAR_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_AVATAR_BYTES = 8 * 1024 * 1024;

interface ExistingProfile {
  slug?: string;
  displayName: string;
  nickname: string | null;
  roleTagline: string;
  bio: string | null;
  avatarUrl: string | null;
  accentColor: "sage" | "clay" | "blue" | "rose";
  status: "pending" | "approved" | "rejected";
  socialsJson: { github?: string; linkedin?: string; instagram?: string };
}

export function ProfileForm({
  existing,
  defaultDisplayName = "",
}: {
  existing: ExistingProfile | null;
  defaultDisplayName?: string;
}) {
  const router = useRouter();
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
          router.refresh();
        } else {
          setFeedback({ ok: false, text: res.error });
        }
      } finally {
        inFlightRef.current = false;
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="scrapbook-card space-y-5 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-xl font-semibold text-[#34312d]">
          {existing ? "Edit your batch profile" : "Create your batch profile"}
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          {existing?.status === "approved" && existing.slug && (
            <Link href={`/people/${existing.slug}`} className="text-link text-xs">
              View public profile
            </Link>
          )}
          {existing && (
            <span className="rounded-[4px] bg-[#eee1c9] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#554b3f]">
              Status: {existing.status}
            </span>
          )}
        </div>
      </div>

      {existing?.status === "pending" && (
        <p className="rounded-[4px] border border-[rgba(76,59,43,0.16)] bg-[#eee1c9]/70 px-4 py-2.5 text-sm text-[#534a3f]">
          Your profile is currently awaiting Steward approval. You can still edit your details or add a profile photo below.
        </p>
      )}
      {existing?.status === "approved" && (
        <p className="rounded-[4px] border border-[rgba(76,59,43,0.16)] bg-[#eee1c9]/70 px-4 py-2.5 text-sm text-[#534a3f]">
          Note: Saving changes will temporarily hide your published profile from the directory until a Steward re-approves it.
        </p>
      )}
      {existing?.status === "rejected" && (
        <p className="rounded-[4px] border border-[#87452f]/35 bg-[#a65e3f]/12 px-4 py-2.5 text-sm text-[#75351f]">
          Your previous profile submission was not approved. Update your details below and resubmit for review.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-4 border-y border-[rgba(76,59,43,0.14)] py-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[rgba(76,59,43,0.2)] bg-[#eee1c9] font-serif text-lg font-semibold text-[#34312d]">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt="Profile preview" className="h-full w-full object-cover" />
          ) : (
            <span>{(existing?.displayName || defaultDisplayName || "B").slice(0, 2).toUpperCase()}</span>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <label htmlFor="profile-avatar-file" className="scrapbook-label mb-0">
            Profile Photo (optional · JPEG, PNG, WebP · max 8 MB)
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <input
              id="profile-avatar-file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={uploadingAvatar || isPending}
              onChange={handleAvatarChange}
              className="max-w-full text-sm text-[#34312d] file:mr-3 file:min-h-[40px] file:cursor-pointer file:rounded-[4px] file:border-0 file:bg-[#34312d] file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-[#fff8ed] disabled:opacity-50"
            />
            {avatarUrl && (
              <button
                type="button"
                disabled={uploadingAvatar || isPending}
                onClick={handleRemoveAvatar}
                className="scrapbook-btn-danger"
              >
                Remove photo
              </button>
            )}
          </div>
          {uploadingAvatar && <p className="text-xs text-[#5d5347]">Uploading profile photo...</p>}
          {avatarError && (
            <p role="alert" className="text-xs font-medium text-[#75351f]">
              {avatarError}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="profile-display-name" className="scrapbook-label">
            Display Name *
          </label>
          <input
            id="profile-display-name"
            name="displayName"
            required
            defaultValue={existing?.displayName ?? defaultDisplayName}
            className="scrapbook-input"
          />
        </div>
        <div>
          <label htmlFor="profile-nickname" className="scrapbook-label">
            Nickname (optional)
          </label>
          <input
            id="profile-nickname"
            name="nickname"
            defaultValue={existing?.nickname ?? ""}
            className="scrapbook-input"
          />
        </div>
        <div>
          <label htmlFor="profile-tagline" className="scrapbook-label">
            Batch Tagline *
          </label>
          <input
            id="profile-tagline"
            name="roleTagline"
            required
            placeholder="e.g. Chief last-minute expert"
            defaultValue={existing?.roleTagline ?? ""}
            className="scrapbook-input"
          />
        </div>
        <div>
          <label htmlFor="profile-accent-color" className="scrapbook-label">
            Card Color
          </label>
          <select
            id="profile-accent-color"
            name="accentColor"
            defaultValue={existing?.accentColor ?? "sage"}
            className="scrapbook-input"
          >
            <option value="sage">Olive Sage</option>
            <option value="clay">Terracotta Clay</option>
            <option value="blue">Ink Blue</option>
            <option value="rose">Warm Rose</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="profile-bio" className="scrapbook-label">
          Short Bio
        </label>
        <textarea
          id="profile-bio"
          name="bio"
          rows={3}
          defaultValue={existing?.bio ?? ""}
          placeholder="Favorite TKM memory, hostel story, or a note for the batch..."
          className="scrapbook-input"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label htmlFor="profile-github" className="scrapbook-label">
            GitHub URL
          </label>
          <input
            id="profile-github"
            name="github"
            type="url"
            placeholder="https://github.com/..."
            defaultValue={existing?.socialsJson?.github ?? ""}
            className="scrapbook-input"
          />
        </div>
        <div>
          <label htmlFor="profile-linkedin" className="scrapbook-label">
            LinkedIn URL
          </label>
          <input
            id="profile-linkedin"
            name="linkedin"
            type="url"
            placeholder="https://linkedin.com/in/..."
            defaultValue={existing?.socialsJson?.linkedin ?? ""}
            className="scrapbook-input"
          />
        </div>
        <div>
          <label htmlFor="profile-instagram" className="scrapbook-label">
            Instagram URL
          </label>
          <input
            id="profile-instagram"
            name="instagram"
            type="url"
            placeholder="https://instagram.com/..."
            defaultValue={existing?.socialsJson?.instagram ?? ""}
            className="scrapbook-input"
          />
        </div>
      </div>

      <label className="flex min-h-[40px] cursor-pointer items-start gap-2.5 text-sm text-[#34312d]">
        <input
          type="checkbox"
          name="consentApproved"
          required
          defaultChecked={Boolean(existing)}
          className="mt-0.5 h-4 w-4 accent-[#87452f]"
        />
        <span>I consent to publishing my name, tagline, and details in the 2025 CSE Kahanni memory book.</span>
      </label>

      {feedback && (
        <p
          role="status"
          className={`rounded-[4px] px-3.5 py-2.5 text-sm font-medium ${
            feedback.ok ? "bg-[#526b50]/15 text-[#354b34]" : "bg-[#a65e3f]/12 text-[#75351f]"
          }`}
        >
          {feedback.text}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending || uploadingAvatar}
        aria-busy={isPending || uploadingAvatar}
        className="scrapbook-btn-dark"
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
