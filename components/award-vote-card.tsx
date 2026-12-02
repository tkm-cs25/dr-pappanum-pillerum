"use client";

import { useRef, useState, useTransition } from "react";
import { castVoteAction, nominatePeerAction, submitProjectAction } from "@/lib/actions/awards-projects";

export function VoteButton({
  categoryId,
  nominationId,
  isSelected,
  voteCount,
  disabled,
}: {
  categoryId: string;
  nominationId: string;
  isSelected: boolean;
  voteCount: number;
  disabled: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const inFlightRef = useRef(false);
  const [err, setErr] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={disabled || isPending}
        onClick={() => {
          if (inFlightRef.current) return;
          inFlightRef.current = true;
          setErr(null);
          startTransition(async () => {
            try {
              const res = await castVoteAction(categoryId, nominationId);
              if (!res.ok) setErr(res.error);
            } finally {
              inFlightRef.current = false;
            }
          });
        }}
        className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
          isSelected
            ? "bg-[#526B50] text-[#F6EEDC]"
            : "border border-[#34312D] text-[#34312D] hover:bg-[#34312D] hover:text-[#F6EEDC]"
        } disabled:opacity-50`}
      >
        {isPending ? "..." : isSelected ? `Voted (${voteCount})` : `Vote (${voteCount})`}
      </button>
      {err && <span className="text-xs text-[#A65E3F]">{err}</span>}
    </div>
  );
}

export function NominationForm({
  categories,
  profiles,
}: {
  categories: { id: string; title: string }[];
  profiles: { id: string; displayName: string }[];
}) {
  const [isPending, startTransition] = useTransition();
  const inFlightRef = useRef(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    const form = e.currentTarget;
    const fd = new FormData(form);
    setFeedback(null);
    startTransition(async () => {
      try {
        const res = await nominatePeerAction(fd);
        if (res.ok) {
          form.reset();
          setFeedback({ ok: true, text: res.message ?? "Nominated!" });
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
      className="rounded-2xl border border-[#D9B98C] bg-[#FAF4E8] p-6 space-y-4"
    >
      <h2 className="font-serif text-xl text-[#34312D]">Nominate a batchmate</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <select
          name="categoryId"
          required
          className="rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
        >
          <option value="">Select award category...</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
        <select
          name="nomineeProfileId"
          required
          className="rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
        >
          <option value="">Select approved batchmate...</option>
          {profiles.map((p) => (
            <option key={p.id} value={p.id}>
              {p.displayName}
            </option>
          ))}
        </select>
      </div>
      <input
        name="reason"
        required
        placeholder="Why do they deserve this title? (keep it warm and fun)"
        className="w-full rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
      />
      <button
        type="submit"
        disabled={isPending || profiles.length === 0}
        className="rounded-full bg-[#34312D] px-6 py-2 text-sm font-medium text-[#F6EEDC] disabled:opacity-50"
      >
        {isPending ? "Submitting..." : "Submit nomination"}
      </button>
      {feedback && (
        <p className={`rounded-lg px-3 py-2 text-sm ${feedback.ok ? "bg-[#526B50]/15 text-[#354B34]" : "bg-[#A65E3F]/15 text-[#8B4326]"}`}>
          {feedback.text}
        </p>
      )}
    </form>
  );
}

export function ProjectSubmissionForm() {
  const [isPending, startTransition] = useTransition();
  const inFlightRef = useRef(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    const form = e.currentTarget;
    const fd = new FormData(form);
    setFeedback(null);
    startTransition(async () => {
      try {
        const res = await submitProjectAction(fd);
        if (res.ok) {
          form.reset();
          setFeedback({ ok: true, text: res.message ?? "Submitted!" });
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
      className="rounded-2xl border border-[#D9B98C] bg-[#FAF4E8] p-6 space-y-4"
    >
      <h2 className="font-serif text-xl text-[#34312D]">Add your project to the shelf</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <input
          name="title"
          required
          placeholder="Project title"
          className="rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
        />
        <input
          name="category"
          required
          placeholder="Category (Web app, AI, Hardware...)"
          className="rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
        />
      </div>
      <input
        name="tagline"
        required
        placeholder="One-line summary"
        className="w-full rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
      />
      <textarea
        name="description"
        required
        rows={3}
        placeholder="What does it do and what did your team build?"
        className="w-full rounded-lg border border-[#D9B98C] bg-white p-3 text-sm text-[#34312D]"
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <input
          name="repoUrl"
          type="url"
          placeholder="GitHub Repo URL (optional)"
          className="rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
        />
        <input
          name="liveUrl"
          type="url"
          placeholder="Live Demo URL (optional)"
          className="rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
        />
      </div>
      <button
        type="submit"
        disabled={isPending}
        className="rounded-full bg-[#34312D] px-6 py-2 text-sm font-medium text-[#F6EEDC] disabled:opacity-50"
      >
        {isPending ? "Submitting..." : "Submit project"}
      </button>
      {feedback && (
        <p className={`rounded-lg px-3 py-2 text-sm ${feedback.ok ? "bg-[#526B50]/15 text-[#354B34]" : "bg-[#A65E3F]/15 text-[#8B4326]"}`}>
          {feedback.text}
        </p>
      )}
    </form>
  );
}
