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
    <div className="flex shrink-0 flex-col items-end gap-1">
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
        className={isSelected ? "scrapbook-btn-olive" : "scrapbook-btn-secondary"}
      >
        {isPending ? "..." : isSelected ? `Voted (${voteCount})` : `Vote (${voteCount})`}
      </button>
      {err && (
        <span role="alert" className="text-xs font-medium text-[#87452f]">
          {err}
        </span>
      )}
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
    <form onSubmit={handleSubmit} className="scrapbook-card space-y-5 p-6">
      <h2 className="font-serif text-xl font-semibold text-[#34312d]">Nominate a batchmate</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="nomination-category" className="scrapbook-label">
            Award Category
          </label>
          <select id="nomination-category" name="categoryId" required className="scrapbook-input">
            <option value="">Select award category...</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="nomination-profile" className="scrapbook-label">
            Batchmate
          </label>
          <select id="nomination-profile" name="nomineeProfileId" required className="scrapbook-input">
            <option value="">Select approved batchmate...</option>
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.displayName}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="nomination-reason" className="scrapbook-label">
          Reason
        </label>
        <input
          id="nomination-reason"
          name="reason"
          required
          placeholder="Why do they deserve this title? (keep it warm and fun)"
          className="scrapbook-input"
        />
      </div>
      <button type="submit" disabled={isPending || profiles.length === 0} className="scrapbook-btn-dark">
        {isPending ? "Submitting..." : "Submit nomination"}
      </button>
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
    <form onSubmit={handleSubmit} className="scrapbook-card space-y-5 p-6">
      <h2 className="font-serif text-xl font-semibold text-[#34312d]">Add your project to the shelf</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="project-title" className="scrapbook-label">
            Project Title
          </label>
          <input id="project-title" name="title" required placeholder="Project title" className="scrapbook-input" />
        </div>
        <div>
          <label htmlFor="project-category" className="scrapbook-label">
            Category
          </label>
          <input
            id="project-category"
            name="category"
            required
            placeholder="Web app, AI, Hardware..."
            className="scrapbook-input"
          />
        </div>
      </div>
      <div>
        <label htmlFor="project-tagline" className="scrapbook-label">
          One-Line Summary
        </label>
        <input id="project-tagline" name="tagline" required placeholder="One-line summary" className="scrapbook-input" />
      </div>
      <div>
        <label htmlFor="project-description" className="scrapbook-label">
          Description
        </label>
        <textarea
          id="project-description"
          name="description"
          required
          rows={3}
          placeholder="What does it do and what did your team build?"
          className="scrapbook-input"
        />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="project-repo" className="scrapbook-label">
            GitHub Repo URL (optional)
          </label>
          <input
            id="project-repo"
            name="repoUrl"
            type="url"
            placeholder="https://github.com/..."
            className="scrapbook-input"
          />
        </div>
        <div>
          <label htmlFor="project-live" className="scrapbook-label">
            Live Demo URL (optional)
          </label>
          <input
            id="project-live"
            name="liveUrl"
            type="url"
            placeholder="https://..."
            className="scrapbook-input"
          />
        </div>
      </div>
      <button type="submit" disabled={isPending} className="scrapbook-btn-dark">
        {isPending ? "Submitting..." : "Submit project"}
      </button>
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
    </form>
  );
}
