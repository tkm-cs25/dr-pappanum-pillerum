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
    <form onSubmit={handleSubmit} className="scrapbook-card space-y-5 p-6">
      <div>
        <h2 className="font-serif text-xl font-semibold text-[#34312d]">Leave an anonymous note</h2>
        <p className="mt-1 text-sm text-[#5d5347]">
          Your identity is never stored with this confession. Up to 5 notes per day, published after Steward review.
        </p>
      </div>
      <div>
        <label htmlFor="confession-body" className="scrapbook-label">
          Your Confession
        </label>
        <textarea
          id="confession-body"
          name="body"
          required
          minLength={10}
          maxLength={1000}
          rows={4}
          placeholder="Keep it kind. Keep it real."
          className="scrapbook-input"
        />
      </div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-[200px]">
          <label htmlFor="confession-color" className="scrapbook-label">
            Paper Color
          </label>
          <select id="confession-color" name="noteColor" defaultValue="yellow" className="scrapbook-input">
            <option value="yellow">Warm Yellow Paper</option>
            <option value="pink">Blush Pink Paper</option>
            <option value="green">Sage Green Paper</option>
          </select>
        </div>
        <button type="submit" disabled={isPending} className="scrapbook-btn-dark">
          {isPending ? "Sending..." : "Submit anonymously"}
        </button>
      </div>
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
    <form onSubmit={handleSubmit} className="scrapbook-card space-y-5 p-6">
      <h2 className="font-serif text-xl font-semibold text-[#34312d]">Sign the guestbook</h2>
      <div>
        <label htmlFor="guestbook-author" className="scrapbook-label">
          Your Name
        </label>
        <input
          id="guestbook-author"
          name="authorDisplayName"
          required
          defaultValue={defaultName}
          placeholder="Your name"
          className="scrapbook-input"
        />
      </div>
      <div>
        <label htmlFor="guestbook-message" className="scrapbook-label">
          Guestbook Note
        </label>
        <textarea
          id="guestbook-message"
          name="message"
          required
          minLength={5}
          maxLength={800}
          rows={3}
          placeholder="A thank-you, memory, or message for the batch..."
          className="scrapbook-input"
        />
      </div>
      <button type="submit" disabled={isPending} className="scrapbook-btn-dark">
        {isPending ? "Signing..." : "Post to guestbook"}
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
    <form onSubmit={handleSubmit} className="scrapbook-card space-y-5 p-6">
      <h2 className="font-serif text-xl font-semibold text-[#34312d]">Seal a letter for the future</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="capsule-recipient" className="scrapbook-label">
            Recipient
          </label>
          <input
            id="capsule-recipient"
            name="recipientLabel"
            required
            placeholder="To: Future 2025 CSE / My 2029 self"
            className="scrapbook-input"
          />
        </div>
        <div>
          <label htmlFor="capsule-reveal-date" className="scrapbook-label">
            Reveal Date
          </label>
          <input
            id="capsule-reveal-date"
            name="revealAt"
            type="date"
            min={minRevealDate}
            max="2100-12-31"
            required
            className="scrapbook-input"
          />
        </div>
      </div>
      <div>
        <label htmlFor="capsule-title" className="scrapbook-label">
          Letter Title
        </label>
        <input id="capsule-title" name="title" required placeholder="Letter title" className="scrapbook-input" />
      </div>
      <div>
        <label htmlFor="capsule-body" className="scrapbook-label">
          Letter
        </label>
        <textarea
          id="capsule-body"
          name="body"
          required
          minLength={10}
          rows={4}
          placeholder="Dear future us..."
          className="scrapbook-input"
        />
      </div>
      <label className="flex min-h-[40px] cursor-pointer items-center gap-2.5 text-sm text-[#34312d]">
        <input type="checkbox" name="isPublicOnReveal" defaultChecked className="h-4 w-4 accent-[#87452f]" />
        <span>Make this letter visible to the batch once its reveal date arrives</span>
      </label>
      <button type="submit" disabled={isPending} className="scrapbook-btn-dark">
        {isPending ? "Sealing..." : "Seal in time capsule"}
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
