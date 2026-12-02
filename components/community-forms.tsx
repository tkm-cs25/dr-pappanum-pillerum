"use client";

import { useRef, useState, useTransition } from "react";
import {
  submitConfessionAction,
  submitGuestbookAction,
  submitTimeCapsuleAction,
} from "@/lib/actions/community";

export function ConfessionForm() {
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
        const res = await submitConfessionAction(fd);
        if (res.ok) {
          form.reset();
          setFeedback({ ok: true, text: res.message ?? "Sent!" });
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
      <h2 className="font-serif text-xl text-[#34312D]">Leave an anonymous note</h2>
      <p className="text-xs text-[#6E655A]">
        Your identity is never stored with this confession. Up to 5 notes per day, published after Steward review.
      </p>
      <textarea
        name="body"
        required
        minLength={10}
        maxLength={1000}
        rows={4}
        placeholder="Keep it kind. Keep it real."
        className="w-full rounded-lg border border-[#D9B98C] bg-white p-3 text-sm text-[#34312D]"
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          name="noteColor"
          defaultValue="yellow"
          className="rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
        >
          <option value="yellow">Warm Yellow Paper</option>
          <option value="pink">Blush Pink Paper</option>
          <option value="green">Sage Green Paper</option>
        </select>
        <button
          type="submit"
          disabled={isPending}
          className="rounded-full bg-[#34312D] px-6 py-2 text-sm font-medium text-[#F6EEDC] disabled:opacity-50"
        >
          {isPending ? "Sending..." : "Submit anonymously"}
        </button>
      </div>
      {feedback && (
        <p className={`rounded-lg px-3 py-2 text-sm ${feedback.ok ? "bg-[#526B50]/15 text-[#354B34]" : "bg-[#A65E3F]/15 text-[#8B4326]"}`}>
          {feedback.text}
        </p>
      )}
    </form>
  );
}

export function GuestbookForm({ defaultName }: { defaultName: string }) {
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
        const res = await submitGuestbookAction(fd);
        if (res.ok) {
          form.reset();
          setFeedback({ ok: true, text: res.message ?? "Signed!" });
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
      <h2 className="font-serif text-xl text-[#34312D]">Sign the guestbook</h2>
      <input
        name="authorDisplayName"
        required
        defaultValue={defaultName}
        placeholder="Your name"
        className="w-full rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
      />
      <textarea
        name="message"
        required
        minLength={5}
        maxLength={800}
        rows={3}
        placeholder="A thank-you, memory, or message for the batch..."
        className="w-full rounded-lg border border-[#D9B98C] bg-white p-3 text-sm text-[#34312D]"
      />
      <button
        type="submit"
        disabled={isPending}
        className="rounded-full bg-[#34312D] px-6 py-2 text-sm font-medium text-[#F6EEDC] disabled:opacity-50"
      >
        {isPending ? "Signing..." : "Post to guestbook"}
      </button>
      {feedback && (
        <p className={`rounded-lg px-3 py-2 text-sm ${feedback.ok ? "bg-[#526B50]/15 text-[#354B34]" : "bg-[#A65E3F]/15 text-[#8B4326]"}`}>
          {feedback.text}
        </p>
      )}
    </form>
  );
}

export function TimeCapsuleForm({ minRevealDate }: { minRevealDate?: string }) {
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
        const res = await submitTimeCapsuleAction(fd);
        if (res.ok) {
          form.reset();
          setFeedback({ ok: true, text: res.message ?? "Sealed!" });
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
      <h2 className="font-serif text-xl text-[#34312D]">Seal a letter for the future</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <input
          name="recipientLabel"
          required
          placeholder="To: Future 2025 CSE / My 2029 self"
          className="rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
        />
        <input
          name="revealAt"
          type="date"
          min={minRevealDate}
          max="2100-12-31"
          required
          className="rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
        />
      </div>
      <input
        name="title"
        required
        placeholder="Letter title"
        className="w-full rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
      />
      <textarea
        name="body"
        required
        minLength={10}
        rows={4}
        placeholder="Dear future us..."
        className="w-full rounded-lg border border-[#D9B98C] bg-white p-3 text-sm text-[#34312D]"
      />
      <label className="flex items-center gap-2 text-sm text-[#34312D]">
        <input type="checkbox" name="isPublicOnReveal" defaultChecked />
        <span>Make this letter visible to the batch once its reveal date arrives</span>
      </label>
      <button
        type="submit"
        disabled={isPending}
        className="rounded-full bg-[#34312D] px-6 py-2 text-sm font-medium text-[#F6EEDC] disabled:opacity-50"
      >
        {isPending ? "Sealing..." : "Seal in time capsule"}
      </button>
      {feedback && (
        <p className={`rounded-lg px-3 py-2 text-sm ${feedback.ok ? "bg-[#526B50]/15 text-[#354B34]" : "bg-[#A65E3F]/15 text-[#8B4326]"}`}>
          {feedback.text}
        </p>
      )}
    </form>
  );
}
