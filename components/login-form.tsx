"use client";

import { useRef, useState } from "react";
import { authClient } from "@/lib/auth/client";
import { ScrapbookShell } from "@/components/scrapbook-shell";

export function LoginForm({ nextPath = "/account" }: { nextPath?: string }) {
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
      // Full page navigation flushes Next.js's Client Router Cache so prefetched
      // unauthenticated pages (/people, /memories, /account, etc.) immediately
      // re-render with the new session cookie.
      window.location.assign(nextPath);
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
      <div className="scrapbook-card mx-auto max-w-md p-6">
        <div
          role="tablist"
          aria-label="Authentication mode"
          className="mb-5 grid grid-cols-2 gap-1.5 rounded-[6px] border border-[rgba(76,59,43,0.16)] bg-[#eee1c9]/75 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "signin"}
            onClick={() => {
              setMode("signin");
              setError(null);
            }}
            className={`min-h-[42px] whitespace-nowrap rounded-[4px] px-3 py-2 text-sm font-semibold transition ${
              mode === "signin"
                ? "bg-[#34312d] text-[#fff8ed] shadow-xs"
                : "text-[#534a3f] hover:text-[#34312d]"
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "signup"}
            onClick={() => {
              setMode("signup");
              setError(null);
            }}
            className={`min-h-[42px] whitespace-nowrap rounded-[4px] px-3 py-2 text-sm font-semibold transition ${
              mode === "signup"
                ? "bg-[#34312d] text-[#fff8ed] shadow-xs"
                : "text-[#534a3f] hover:text-[#34312d]"
            }`}
          >
            Claim allowlist
          </button>
        </div>

        <p className="mb-5 rounded-[4px] border border-[rgba(76,59,43,0.16)] bg-[#eee1c9]/55 px-4 py-3 text-sm leading-relaxed text-[#534a3f]">
          {mode === "signin"
            ? "Use the TKMCE email and password provided by a Steward or your updated personal password. You can edit your Profile, photo, and password anytime in Account."
            : "Only emails on the 2025 CSE batch allowlist can register. Contact a Steward if your email is not listed yet."}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <div>
              <label htmlFor="login-name" className="scrapbook-label">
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
                className="scrapbook-input"
              />
            </div>
          )}

          <div>
            <label htmlFor="login-email" className="scrapbook-label">
              TKMCE Email
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@tkmce.ac.in"
              className="scrapbook-input"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="scrapbook-label">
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
              className="scrapbook-input"
            />
          </div>

          {mode === "signup" && (
            <div>
              <label htmlFor="login-invite" className="scrapbook-label">
                Invite Code (if required)
              </label>
              <input
                id="login-invite"
                type="text"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                placeholder="Optional batch invite code"
                className="scrapbook-input"
              />
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-[4px] border border-[#87452f]/35 bg-[#a65e3f]/12 px-3.5 py-2.5 text-sm font-medium text-[#75351f]"
            >
              {error}
            </p>
          )}

          <button type="submit" disabled={loading} className="scrapbook-btn-dark w-full">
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
