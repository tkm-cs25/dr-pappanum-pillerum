"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { ScrapbookShell } from "@/components/scrapbook-shell";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === "signup") {
        const trimmedCode = inviteCode.trim();
        const res = await authClient.signUp.email({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          ...(trimmedCode
            ? { fetchOptions: { headers: { "x-invite-code": trimmedCode } } }
            : {}),
        });
        if (res.error) {
          setError(res.error.message ?? "Could not create account. Verify your email is on the batch allowlist.");
          return;
        }
      } else {
        const res = await authClient.signIn.email({
          email: email.trim().toLowerCase(),
          password,
        });
        if (res.error) {
          setError(res.error.message ?? "Invalid email or password.");
          return;
        }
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
      title={mode === "signin" ? "Welcome back to Kahanni." : "Claim your place in Kahanni."}
      description="Only verified 2025 B.Tech CSE batchmates on the allowlist can sign up, submit memories, vote, or leave notes."
    >
      <div className="mx-auto max-w-md rounded-2xl border border-[#D9B98C] bg-[#FAF4E8] p-6 shadow-sm">
        <div className="mb-6 flex gap-2 rounded-lg bg-[#EFE4CC] p-1">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setError(null);
            }}
            className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition ${
              mode === "signin" ? "bg-[#34312D] text-[#F6EEDC]" : "text-[#34312D]"
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError(null);
            }}
            className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition ${
              mode === "signup" ? "bg-[#34312D] text-[#F6EEDC]" : "text-[#34312D]"
            }`}
          >
            First-time signup
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6E655A]">
                Full name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6E655A]">
              Allowlisted email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@tkmce.ac.in"
              className="w-full rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6E655A]">
              Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="w-full rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
            />
          </div>

          {mode === "signup" && (
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6E655A]">
                Invite code (if issued)
              </label>
              <input
                type="text"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                placeholder="Optional batch invite code"
                className="w-full rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
              />
            </div>
          )}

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
            {loading ? "Please wait..." : mode === "signin" ? "Sign in" : "Create batchmate account"}
          </button>
        </form>
      </div>
    </ScrapbookShell>
  );
}
