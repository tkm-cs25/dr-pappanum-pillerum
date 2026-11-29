"use client";

import { useMemo, useState, useTransition } from "react";
import {
  addAllowlistAction,
  moderateEntityAction,
  updateBatchmateRoleAction,
} from "@/lib/actions/admin";
import type {
  AllowlistSummary,
  BatchmateAccessRow,
  ModeratableEntity,
  ModerationQueueItem,
} from "@/lib/services/admin";

export function AdminModerationPanel({
  queue,
  allowlistSummary,
  batchmates,
  currentUserId,
}: {
  queue: ModerationQueueItem[];
  allowlistSummary: AllowlistSummary;
  batchmates: BatchmateAccessRow[];
  currentUserId: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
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
    setMsg(null);
    startTransition(async () => {
      const res = await moderateEntityAction(entity, id, decision);
      setMsg(res.ok ? { ok: true, text: res.message ?? "Updated." } : { ok: false, text: res.error });
    });
  }

  function changeRole(targetUserId: string, newRole: "batchmate" | "steward") {
    setMsg(null);
    startTransition(async () => {
      const res = await updateBatchmateRoleAction(targetUserId, newRole);
      setMsg(res.ok ? { ok: true, text: res.message ?? "Updated role." } : { ok: false, text: res.error });
    });
  }

  function handleAddBatchmate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    setMsg(null);
    startTransition(async () => {
      const res = await addAllowlistAction(fd);
      if (res.ok) {
        form.reset();
        setMsg({ ok: true, text: res.message ?? "Added!" });
      } else {
        setMsg({ ok: false, text: res.error });
      }
    });
  }

  return (
    <div className="space-y-10">
      {msg && (
        <p
          role="status"
          className={`rounded-lg px-4 py-2 text-sm ${
            msg.ok ? "bg-[#526B50]/15 text-[#354B34]" : "bg-[#A65E3F]/15 text-[#8B4326]"
          }`}
        >
          {msg.text}
        </p>
      )}

      <section className="space-y-4">
        <h2 className="font-serif text-2xl text-[#34312D]">Pending moderation ({queue.length})</h2>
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
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#D9B98C] bg-[#FAF4E8] p-4"
              >
                <div className="max-w-2xl">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#A65E3F]">
                    {item.label}
                  </span>
                  <h3 className="font-medium text-[#34312D]">{item.title}</h3>
                  <p className="text-sm text-[#6E655A]">{item.detail}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => decide(item.entity, item.id, "approved")}
                    className="rounded-full bg-[#526B50] px-4 py-1.5 text-xs font-semibold text-[#F6EEDC] disabled:opacity-50"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => decide(item.entity, item.id, "rejected")}
                    className="rounded-full border border-[#A65E3F] px-4 py-1.5 text-xs font-semibold text-[#A65E3F] disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-[#D9B98C] bg-[#FAF4E8] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl text-[#34312D]">
              Steward access ({stewards.length} {stewards.length === 1 ? "Steward" : "Stewards"})
            </h2>
            <p className="text-xs text-[#6E655A]">
              Promote any Batchmate to Steward or revoke Steward access.
            </p>
          </div>
          <input
            type="search"
            value={batchmateSearch}
            onChange={(e) => setBatchmateSearch(e.target.value)}
            placeholder="Search by name or email..."
            aria-label="Search batchmates"
            className="w-full max-w-xs rounded-lg border border-[#D9B98C] bg-white px-3 py-1.5 text-sm text-[#34312D]"
          />
        </div>

        <div className="max-h-80 divide-y divide-[#D9B98C]/40 overflow-y-auto rounded-xl border border-[#D9B98C]/60 bg-white/70">
          {filteredBatchmates.length === 0 ? (
            <p className="p-4 text-sm text-[#6E655A]">No matching batchmates found.</p>
          ) : (
            filteredBatchmates.map((batchmate) => {
              const isSelf = batchmate.id === currentUserId;
              const isSteward = batchmate.role === "steward";
              return (
                <div
                  key={batchmate.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-sm"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-[#34312D]">{batchmate.name}</span>
                      {isSteward && (
                        <span className="rounded-full bg-[#526B50]/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#354B34]">
                          Steward
                        </span>
                      )}
                      {isSelf && <span className="text-[11px] text-[#6E655A]">(You)</span>}
                    </div>
                    <p className="text-xs text-[#6E655A]">{batchmate.email}</p>
                  </div>
                  <div>
                    {isSteward ? (
                      <button
                        type="button"
                        disabled={isPending || isSelf}
                        onClick={() => changeRole(batchmate.id, "batchmate")}
                        className="rounded-full border border-[#A65E3F] px-3 py-1 text-xs font-semibold text-[#A65E3F] disabled:opacity-40"
                      >
                        Remove Steward
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => changeRole(batchmate.id, "steward")}
                        className="rounded-full bg-[#34312D] px-3 py-1 text-xs font-semibold text-[#F6EEDC] disabled:opacity-50"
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

      <section className="rounded-2xl border border-[#D9B98C] bg-[#FAF4E8] p-6 space-y-4">
        <div>
          <h2 className="font-serif text-xl text-[#34312D]">Add batchmate</h2>
          <p className="text-xs text-[#6E655A]">
            Creates an instant login using their TKMCE email and Class Roll Number as password.
          </p>
        </div>
        <form onSubmit={handleAddBatchmate} className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <input
            name="fullName"
            required
            disabled={isPending}
            placeholder="Full name"
            className="rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D] disabled:opacity-50"
          />
          <input
            name="email"
            type="email"
            required
            disabled={isPending}
            placeholder="250000@tkmce.ac.in"
            className="rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D] disabled:opacity-50"
          />
          <input
            name="rollNumber"
            required
            minLength={8}
            disabled={isPending}
            placeholder="Class Roll No (e.g. B25CSB00)"
            className="rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D] disabled:opacity-50"
          />
          <div className="flex gap-2">
            <select
              name="defaultRole"
              defaultValue="batchmate"
              disabled={isPending}
              className="rounded-lg border border-[#D9B98C] bg-white px-2 py-2 text-sm text-[#34312D] disabled:opacity-50"
            >
              <option value="batchmate">Batchmate</option>
              <option value="steward">Steward</option>
            </select>
            <button
              type="submit"
              disabled={isPending}
              className="rounded-full bg-[#34312D] px-4 py-2 text-xs font-semibold text-[#F6EEDC] disabled:opacity-50"
            >
              Add
            </button>
          </div>
        </form>

        <div className="pt-2 text-xs text-[#6E655A]">
          <strong>{allowlistSummary.total}</strong> allowlisted emails ({allowlistSummary.claimed} active accounts).
        </div>
      </section>
    </div>
  );
}
