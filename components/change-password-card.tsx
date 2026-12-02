"use client";

import { useRef, useState } from "react";
import { authClient } from "@/lib/auth/client";

export function ChangePasswordCard() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const inFlightRef = useRef(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (inFlightRef.current) return;
    setStatus(null);

    if (newPassword.length < 8) {
      setStatus({ ok: false, text: "New password must be at least 8 characters." });
      return;
    }

    if (newPassword !== confirmPassword) {
      setStatus({ ok: false, text: "New passwords do not match." });
      return;
    }

    if (currentPassword === newPassword) {
      setStatus({ ok: false, text: "New password must be different from your current password." });
      return;
    }

    inFlightRef.current = true;
    setLoading(true);
    try {
      const res = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      });

      if (res.error) {
        setStatus({
          ok: false,
          text: res.error.message ?? "Could not update password. Check your current password.",
        });
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setStatus({
        ok: true,
        text: "Password updated! Other active sessions have been signed out.",
      });
    } catch (err) {
      setStatus({
        ok: false,
        text: err instanceof Error ? err.message : "Could not update password.",
      });
    } finally {
      setLoading(false);
      inFlightRef.current = false;
    }
  }

  return (
    <section className="rounded-2xl border border-[#D9B98C] bg-[#FAF4E8] p-6 shadow-sm">
      <h2 className="font-serif text-xl text-[#34312D]">Change password</h2>
      <p className="mt-1 text-xs text-[#6E655A]">
        Replace your initial or temporary password with a personal password. Changing your password
        also signs out any other devices.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label
            htmlFor="current-password"
            className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6E655A]"
          >
            Current password
          </label>
          <input
            id="current-password"
            type="password"
            required
            disabled={loading}
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Current or temporary password"
            className="w-full rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D] disabled:opacity-50"
          />
        </div>

        <div>
          <label
            htmlFor="new-password"
            className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6E655A]"
          >
            New password
          </label>
          <input
            id="new-password"
            type="password"
            required
            minLength={8}
            disabled={loading}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="At least 8 characters"
            className="w-full rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D] disabled:opacity-50"
          />
        </div>

        <div>
          <label
            htmlFor="confirm-password"
            className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6E655A]"
          >
            Confirm new password
          </label>
          <input
            id="confirm-password"
            type="password"
            required
            minLength={8}
            disabled={loading}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Repeat new password"
            className="w-full rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D] disabled:opacity-50"
          />
        </div>

        <div className="md:col-span-3 flex flex-wrap items-center justify-between gap-3">
          {status ? (
            <p
              role="status"
              className={`rounded-lg px-3.5 py-2 text-sm ${
                status.ok
                  ? "bg-[#526B50]/15 text-[#354B34]"
                  : "bg-[#A65E3F]/15 text-[#8B4326]"
              }`}
            >
              {status.text}
            </p>
          ) : (
            <span />
          )}

          <button
            type="submit"
            disabled={loading}
            className="rounded-full bg-[#34312D] px-5 py-2 text-xs font-semibold text-[#F6EEDC] transition hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Updating..." : "Update password"}
          </button>
        </div>
      </form>
    </section>
  );
}
