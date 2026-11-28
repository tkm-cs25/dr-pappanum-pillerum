"use client";

import { useState, useTransition } from "react";
import { addAllowlistAction, moderateEntityAction } from "@/lib/actions/admin";
import type { ModeratableEntity, ModerationQueueItem } from "@/lib/services/admin";

export function AdminModerationPanel({
  queue,
  allowlist,
}: {
  queue: ModerationQueueItem[];
  allowlist: { id: string; email: string; fullName: string; defaultRole: string; claimedByUserId: string | null }[];
}) {
  const [isPending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  function decide(entity: ModeratableEntity, id: string, decision: "approved" | "rejected") {
    setMsg(null);
    startTransition(async () => {
      const res = await moderateEntityAction(entity, id, decision);
      setMsg(res.ok ? { ok: true, text: res.message ?? "Updated." } : { ok: false, text: res.error });
    });
  }

  return (
    <div className="space-y-10">
      {msg && (
        <p className={`rounded-lg px-4 py-2 text-sm ${msg.ok ? "bg-[#526B50]/15 text-[#354B34]" : "bg-[#A65E3F]/15 text-[#8B4326]"}`}>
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
        <h2 className="font-serif text-xl text-[#34312D]">Add batchmate to allowlist</h2>
        <form
          action={(fd) => {
            setMsg(null);
            startTransition(async () => {
              const res = await addAllowlistAction(fd);
              setMsg(res.ok ? { ok: true, text: res.message ?? "Added!" } : { ok: false, text: res.error });
            });
          }}
          className="grid grid-cols-1 gap-3 md:grid-cols-4"
        >
          <input
            name="fullName"
            required
            placeholder="Full name"
            className="rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
          />
          <input
            name="email"
            type="email"
            required
            placeholder="student@tkmce.ac.in"
            className="rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
          />
          <input
            name="rollNumber"
            placeholder="Roll No (optional)"
            className="rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
          />
          <div className="flex gap-2">
            <select
              name="defaultRole"
              defaultValue="batchmate"
              className="rounded-lg border border-[#D9B98C] bg-white px-2 py-2 text-sm text-[#34312D]"
            >
              <option value="batchmate">Batchmate</option>
              <option value="steward">Steward</option>
            </select>
            <button
              type="submit"
              disabled={isPending}
              className="rounded-full bg-[#34312D] px-4 py-2 text-xs font-semibold text-[#F6EEDC]"
            >
              Add
            </button>
          </div>
        </form>

        <div className="pt-2 text-xs text-[#6E655A]">
          <strong>{allowlist.length}</strong> allowlisted emails ({allowlist.filter((a) => a.claimedByUserId).length} claimed).
        </div>
      </section>
    </div>
  );
}
