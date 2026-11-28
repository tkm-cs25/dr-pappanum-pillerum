"use client";

import { useState, useTransition } from "react";
import { saveMyProfileAction } from "@/lib/actions/people";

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
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  function onSubmit(formData: FormData) {
    setFeedback(null);
    startTransition(async () => {
      const res = await saveMyProfileAction(formData);
      if (res.ok) {
        setFeedback({ ok: true, text: res.message ?? "Saved!" });
      } else {
        setFeedback({ ok: false, text: res.error });
      }
    });
  }

  return (
    <form
      action={onSubmit}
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

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6E655A]">
            Display Name *
          </label>
          <input
            name="displayName"
            required
            defaultValue={existing?.displayName ?? ""}
            className="w-full rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6E655A]">
            Nickname (optional)
          </label>
          <input
            name="nickname"
            defaultValue={existing?.nickname ?? ""}
            className="w-full rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6E655A]">
            Batch Tagline *
          </label>
          <input
            name="roleTagline"
            required
            placeholder="e.g. Chief last-minute expert"
            defaultValue={existing?.roleTagline ?? ""}
            className="w-full rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6E655A]">
            Card Color
          </label>
          <select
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
        <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6E655A]">
          Short Bio
        </label>
        <textarea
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
        disabled={isPending}
        className="rounded-full bg-[#34312D] px-6 py-2.5 text-sm font-medium text-[#F6EEDC] transition hover:opacity-90 disabled:opacity-50"
      >
        {isPending ? "Saving..." : "Submit profile for approval"}
      </button>
    </form>
  );
}
