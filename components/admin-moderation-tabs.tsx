"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import {
  addAllowlistAction,
  moderateEntityAction,
  toggleCategoryVotingAction,
  updateBatchmateRoleAction,
} from "@/lib/actions/admin";
import type {
  AdminAwardCategoryRow,
  AllowlistSummary,
  BatchmateAccessRow,
  ModeratableEntity,
  ModerationQueueItem,
} from "@/lib/services/admin";

export function AdminModerationPanel({
  queue,
  allowlistSummary,
  batchmates,
  awardCategories,
  currentUserId,
}: {
  queue: ModerationQueueItem[];
  allowlistSummary: AllowlistSummary;
  batchmates: BatchmateAccessRow[];
  awardCategories: AdminAwardCategoryRow[];
  currentUserId: string;
}) {
  const [isPending, startTransition] = useTransition();
  const inFlightRef = useRef(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [provisionedCreds, setProvisionedCreds] = useState<{
    name: string;
    email: string;
    temporaryPassword: string;
  } | null>(null);
  const [batchmateSearch, setBatchmateSearch] = useState("");

  const stewards = useMemo(() => batchmates.filter((b) => b.role === "steward"), [batchmates]);

  const filteredBatchmates = useMemo(() => {
    const q = batchmateSearch.trim().toLowerCase();
    if (!q) return batchmates;
    return batchmates.filter(
      (b) => b.name.toLowerCase().includes(q) || b.email.toLowerCase().includes(q)
    );
  }, [batchmates, batchmateSearch]);

  function decide(entity: ModeratableEntity, id: string, decision: "approved" | "rejected") {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setMsg(null);
    startTransition(async () => {
      try {
        const res = await moderateEntityAction(entity, id, decision);
        setMsg(res.ok ? { ok: true, text: res.message ?? "Updated." } : { ok: false, text: res.error });
      } finally {
        inFlightRef.current = false;
      }
    });
  }

  function changeRole(targetUserId: string, targetName: string, newRole: "batchmate" | "steward") {
    if (inFlightRef.current) return;
    const promptText =
      newRole === "steward"
        ? `Grant Steward moderation access to ${targetName}?`
        : `Remove Steward access from ${targetName}?`;
    if (typeof window !== "undefined" && !window.confirm(promptText)) {
      return;
    }
    inFlightRef.current = true;
    setMsg(null);
    startTransition(async () => {
      try {
        const res = await updateBatchmateRoleAction(targetUserId, newRole);
        setMsg(res.ok ? { ok: true, text: res.message ?? "Updated role." } : { ok: false, text: res.error });
      } finally {
        inFlightRef.current = false;
      }
    });
  }

  function toggleVoting(categoryId: string, nextOpen: boolean) {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setMsg(null);
    startTransition(async () => {
      try {
        const res = await toggleCategoryVotingAction(categoryId, nextOpen);
        setMsg(res.ok ? { ok: true, text: res.message ?? "Updated voting status." } : { ok: false, text: res.error });
      } finally {
        inFlightRef.current = false;
      }
    });
  }

  function handleAddBatchmate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const submittedName = String(fd.get("fullName") ?? "").trim();
    const submittedEmail = String(fd.get("email") ?? "").trim().toLowerCase();
    setMsg(null);
    startTransition(async () => {
      try {
        const res = await addAllowlistAction(fd);
        if (res.ok) {
          form.reset();
          if (res.data?.temporaryPassword) {
            setProvisionedCreds({
              name: submittedName,
              email: submittedEmail,
              temporaryPassword: res.data.temporaryPassword,
            });
          }
          setMsg({ ok: true, text: res.message ?? "Added!" });
        } else {
          setMsg({ ok: false, text: res.error });
        }
      } finally {
        inFlightRef.current = false;
      }
    });
  }

  return (
    <div className="space-y-10">
      {msg && (
        <p
          role="status"
          className={`rounded-[4px] px-4 py-3 text-sm font-medium ${
            msg.ok ? "bg-[#526b50]/15 text-[#354b34]" : "bg-[#a65e3f]/12 text-[#75351f]"
          }`}
        >
          {msg.text}
        </p>
      )}

      <section className="space-y-4">
        <h2 className="font-serif text-2xl font-medium text-[#34312d]">Pending moderation ({queue.length})</h2>
        {queue.length === 0 ? (
          <div className="collection-paper">
            <strong>All caught up!</strong>
            <small>No pending submissions waiting for Steward review.</small>
          </div>
        ) : (
          <div className="space-y-3">
            {queue.map((item) => (
              <div
                key={`${item.entity}-${item.id}`}
                className="scrapbook-card flex flex-wrap items-center justify-between gap-4 p-5"
              >
                <div className="min-w-0 max-w-2xl flex-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#87452f]">
                    {item.label}
                  </span>
                  <h3 className="mt-0.5 font-semibold text-[#34312d] break-words">{item.title}</h3>
                  {item.entity === "photo" ? (
                    <a
                      href={item.detail}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex flex-col gap-1.5"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.detail}
                        alt={item.title}
                        className="h-28 w-44 rounded-[4px] border border-[rgba(76,59,43,0.18)] object-cover"
                      />
                      <span className="text-xs font-semibold text-[#87452f] underline underline-offset-2">
                        Open full image
                      </span>
                    </a>
                  ) : (
                    <p className="mt-1 text-sm text-[#5d5347] break-words">{item.detail}</p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => decide(item.entity, item.id, "approved")}
                    className="scrapbook-btn-olive"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => decide(item.entity, item.id, "rejected")}
                    className="scrapbook-btn-danger"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="scrapbook-card space-y-5 p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#34312d]">
              Steward access ({stewards.length} {stewards.length === 1 ? "Steward" : "Stewards"})
            </h2>
            <p className="mt-1 text-sm text-[#5d5347]">
              Promote any Batchmate to Steward or revoke Steward access.
            </p>
          </div>
          <div className="w-full max-w-xs">
            <label htmlFor="steward-search" className="scrapbook-label">
              Search Batchmates
            </label>
            <input
              id="steward-search"
              type="search"
              value={batchmateSearch}
              onChange={(e) => setBatchmateSearch(e.target.value)}
              placeholder="Name or email..."
              className="scrapbook-input"
            />
          </div>
        </div>

        <div className="max-h-80 divide-y divide-[rgba(76,59,43,0.14)] overflow-y-auto border-t border-[rgba(76,59,43,0.14)]">
          {filteredBatchmates.length === 0 ? (
            <p className="py-4 text-sm text-[#5d5347]">No matching batchmates found.</p>
          ) : (
            filteredBatchmates.map((batchmate) => {
              const isSelf = batchmate.id === currentUserId;
              const isSteward = batchmate.role === "steward";
              return (
                <div
                  key={batchmate.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#34312d] break-words">{batchmate.name}</span>
                      {isSteward && (
                        <span className="rounded-[4px] bg-[#526b50]/15 px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-[#354b34]">
                          Steward
                        </span>
                      )}
                      {isSelf && <span className="text-xs text-[#5d5347]">(You)</span>}
                    </div>
                    <p className="text-xs text-[#5d5347] break-all">{batchmate.email}</p>
                  </div>
                  <div className="shrink-0">
                    {isSteward ? (
                      <button
                        type="button"
                        disabled={isPending || isSelf}
                        onClick={() => changeRole(batchmate.id, batchmate.name, "batchmate")}
                        className="scrapbook-btn-danger"
                      >
                        Remove Steward
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => changeRole(batchmate.id, batchmate.name, "steward")}
                        className="scrapbook-btn-dark"
                      >
                        Make Steward
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      <section className="scrapbook-card space-y-5 p-6">
        <div>
          <h2 className="font-serif text-xl font-semibold text-[#34312d]">Hall of Fame voting controls</h2>
          <p className="mt-1 text-sm text-[#5d5347]">
            Open or close voting for individual Award Categories.
          </p>
        </div>
        {awardCategories.length === 0 ? (
          <p className="text-sm text-[#5d5347]">No award categories configured.</p>
        ) : (
          <div className="divide-y divide-[rgba(76,59,43,0.14)] border-t border-[rgba(76,59,43,0.14)]">
            {awardCategories.map((cat) => (
              <div key={cat.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[#34312d]">{cat.title}</span>
                  <span
                    className={`rounded-[4px] px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ${
                      cat.votingOpen
                        ? "bg-[#526b50]/15 text-[#354b34]"
                        : "bg-[#a65e3f]/12 text-[#75351f]"
                    }`}
                  >
                    {cat.votingOpen ? "Open" : "Closed"}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => toggleVoting(cat.id, !cat.votingOpen)}
                  className="scrapbook-btn-secondary"
                >
                  {cat.votingOpen ? "Close voting" : "Open voting"}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="scrapbook-card space-y-5 p-6">
        <div>
          <h2 className="font-serif text-xl font-semibold text-[#34312d]">Add batchmate</h2>
          <p className="mt-1 text-sm text-[#5d5347]">
            Adds to the allowlist and generates a secure one-time password (shown once) when a Class Roll Number is supplied.
          </p>
        </div>
        <form onSubmit={handleAddBatchmate} className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="allowlist-name" className="scrapbook-label">
              Full Name
            </label>
            <input
              id="allowlist-name"
              name="fullName"
              required
              disabled={isPending}
              placeholder="Full name"
              className="scrapbook-input"
            />
          </div>
          <div>
            <label htmlFor="allowlist-email" className="scrapbook-label">
              TKMCE Email
            </label>
            <input
              id="allowlist-email"
              name="email"
              type="email"
              required
              disabled={isPending}
              placeholder="250000@tkmce.ac.in"
              className="scrapbook-input"
            />
          </div>
          <div>
            <label htmlFor="allowlist-roll" className="scrapbook-label">
              Class Roll No
            </label>
            <input
              id="allowlist-roll"
              name="rollNumber"
              required
              minLength={8}
              disabled={isPending}
              placeholder="e.g. B25CSB00"
              className="scrapbook-input"
            />
          </div>
          <div>
            <label htmlFor="allowlist-role" className="scrapbook-label">
              Role
            </label>
            <div className="flex gap-2">
              <select
                id="allowlist-role"
                name="defaultRole"
                defaultValue="batchmate"
                disabled={isPending}
                className="scrapbook-input"
              >
                <option value="batchmate">Batchmate</option>
                <option value="steward">Steward</option>
              </select>
              <button type="submit" disabled={isPending} className="scrapbook-btn-dark shrink-0">
                Add
              </button>
            </div>
          </div>
        </form>

        {provisionedCreds && (
          <div
            role="status"
            className="rounded-[4px] border border-[#526b50]/35 bg-[#526b50]/12 p-4 text-sm text-[#354b34]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong>One-time credentials for {provisionedCreds.name}</strong>
              <button
                type="button"
                onClick={() => setProvisionedCreds(null)}
                className="min-h-[36px] px-2 text-xs font-bold underline"
              >
                Dismiss
              </button>
            </div>
            <p className="mt-1.5 text-sm">
              Email: <code className="font-mono font-semibold">{provisionedCreds.email}</code> · Temporary Password:{" "}
              <code className="rounded bg-white/85 px-1.5 py-0.5 font-mono font-semibold text-[#34312d]">
                {provisionedCreds.temporaryPassword}
              </code>
            </p>
            <p className="mt-1 text-xs">Share privately and ask them to change it in Account settings.</p>
          </div>
        )}

        <div className="border-t border-[rgba(76,59,43,0.14)] pt-3 text-sm text-[#5d5347]">
          <strong>{allowlistSummary.total}</strong> allowlisted emails ({allowlistSummary.claimed} active accounts).
        </div>
      </section>
    </div>
  );
}
