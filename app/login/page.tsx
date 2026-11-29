"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { ScrapbookShell } from "@/components/scrapbook-shell";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const trimmedEmail = email.trim().toLowerCase();
      const trimmedPassword = password.trim();
      let res = await authClient.signIn.email({
        email: trimmedEmail,
        password: trimmedPassword,
      });
      if (res.error && trimmedPassword !== trimmedPassword.toUpperCase()) {
        res = await authClient.signIn.email({
          email: trimmedEmail,
          password: trimmedPassword.toUpperCase(),
        });
      }
      if (res.error) {
        setError(res.error.message ?? "Invalid TKMCE email or password.");
        return;
      }
      router.push("/people");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrapbookShell
      eyebrow="BATCHMATE ACCESS · 2025 CSE"
      title="Welcome back to Kahanni."
      description="Sign in directly with your TKMCE admission email and Class Roll Number — no signup required."
    >
      <div className="mx-auto max-w-md rounded-2xl border border-[#D9B98C] bg-[#FAF4E8] p-6 shadow-sm">
        <p className="mb-5 rounded-lg border border-[#D9B98C]/70 bg-[#EFE4CC]/60 px-3.5 py-2.5 text-xs leading-relaxed text-[#5C5349]">
          Use your admission email (e.g. <strong className="text-[#34312D]">250000@tkmce.ac.in</strong>) and your
          password (initially your Class Roll Number, e.g. <strong className="text-[#34312D]">B25CSB00</strong>). You
          can change your password anytime after signing in.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6E655A]"
            >
              TKMCE Email
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="250000@tkmce.ac.in"
              className="w-full rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6E655A]"
            >
              Class Roll Number (Password)
            </label>
            <input
              id="login-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="e.g. B25CSB00"
              className="w-full rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-[#A65E3F]/40 bg-[#A65E3F]/10 px-3 py-2 text-sm text-[#8B4326]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#34312D] px-5 py-2.5 text-sm font-medium text-[#F6EEDC] transition hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </ScrapbookShell>
  );
}
