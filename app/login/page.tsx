"use client";

import { useRef, useState } from "react";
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
  const inFlightRef = useRef(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setError(null);
    setLoading(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();
      if (mode === "signin") {
        const res = await authClient.signIn.email({
          email: normalizedEmail,
          password,
        });
        if (res.error) {
          setError(res.error.message ?? "Invalid email or password.");
          return;
        }
      } else {
        const res = await authClient.signUp.email(
          {
            name: name.trim(),
            email: normalizedEmail,
            password,
          },
          inviteCode.trim()
            ? { headers: { "x-invite-code": inviteCode.trim() } }
            : undefined
        );
        if (res.error) {
          setError(res.error.message ?? "Could not claim allowlist account.");
          return;
        }
      }
      router.push("/people");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
      inFlightRef.current = false;
    }
  }

  return (
    <ScrapbookShell
      eyebrow="BATCHMATE ACCESS · 2025 CSE"
      title={mode === "signin" ? "Welcome back to Kahanni." : "Claim your batchmate account."}
      description={
        mode === "signin"
          ? "Sign in with your TKMCE batch email and password."
          : "Activate your pre-approved 2025 CSE allowlist email with a personal password."
      }
    >
      <div className="mx-auto max-w-md rounded-2xl border border-[#D9B98C] bg-[#FAF4E8] p-6 shadow-sm">
        <div className="mb-5 grid grid-cols-2 gap-2 rounded-full border border-[#D9B98C] bg-[#EFE4CC]/60 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setError(null);
            }}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              mode === "signin" ? "bg-[#34312D] text-[#F6EEDC]" : "text-[#5C5349]"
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
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              mode === "signup" ? "bg-[#34312D] text-[#F6EEDC]" : "text-[#5C5349]"
            }`}
          >
            Claim allowlist
          </button>
        </div>

        <p className="mb-5 rounded-lg border border-[#D9B98C]/70 bg-[#EFE4CC]/60 px-3.5 py-2.5 text-xs leading-relaxed text-[#5C5349]">
          {mode === "signin"
            ? "Use the TKMCE email and password provided by a Steward or your updated personal password. You can change your password anytime in Account settings."
            : "Only emails on the 2025 CSE batch allowlist can register. Contact a Steward if your email is not listed yet."}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <div>
              <label
                htmlFor="login-name"
                className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6E655A]"
              >
                Full Name
              </label>
              <input
                id="login-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
              />
            </div>
          )}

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
              placeholder="name@tkmce.ac.in"
              className="w-full rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6E655A]"
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              minLength={mode === "signup" ? 8 : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
              className="w-full rounded-lg border border-[#D9B98C] bg-white px-3 py-2 text-sm text-[#34312D]"
            />
          </div>

          {mode === "signup" && (
            <div>
              <label
                htmlFor="login-invite"
                className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#6E655A]"
              >
                Invite Code (if required)
              </label>
              <input
                id="login-invite"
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
            {loading
              ? mode === "signin"
                ? "Signing in..."
                : "Creating account..."
              : mode === "signin"
                ? "Sign in"
                : "Create account"}
          </button>
        </form>
      </div>
    </ScrapbookShell>
  );
}
