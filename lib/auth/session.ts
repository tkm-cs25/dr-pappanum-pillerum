import { cache } from "react";
import { headers } from "next/headers";
import { getAuth } from "./index";
import { ForbiddenError, UnauthorizedError } from "@/lib/db/errors";

export type UserRole = "batchmate" | "steward";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role: UserRole;
}

export interface AuthSession {
  user: AuthUser;
}

/**
 * CONTRACT (lib/auth/session.ts):
 * - GUARANTEES: `getSession()` is deduplicated per request via `React.cache()`.
 *   `requireBatchmate()` and `requireSteward()` enforce RBAC deterministically.
 * - EXPECTS: Called within a Next.js request context (RSC, Server Action, Route Handler).
 * - FAILURE BEHAVIOR: Unauthenticated -> UnauthorizedError (401); non-steward -> ForbiddenError (403).
 * - DOES NOT: Leak allowlist records or expose passwords/tokens.
 */
export const getSession = cache(async (): Promise<AuthSession | null> => {
  // Always read request headers first so Next.js never statically prerenders
  // session-aware pages as logged-out HTML even when DATABASE_URL is absent at build time.
  const reqHeaders = await headers();
  if (!process.env.DATABASE_URL) {
    return null;
  }
  const result = await getAuth().api.getSession({ headers: reqHeaders });
  if (!result?.user) {
    return null;
  }
  const rawRole = (result.user as { role?: string }).role;
  const role: UserRole = rawRole === "steward" ? "steward" : "batchmate";
  return {
    user: {
      id: result.user.id,
      name: result.user.name,
      email: result.user.email,
      image: result.user.image ?? null,
      role,
    },
  };
});

export function assertBatchmateSession(session: AuthSession | null): AuthSession {
  if (!session) {
    throw new UnauthorizedError();
  }
  return session;
}

export function assertStewardSession(session: AuthSession | null): AuthSession {
  const authed = assertBatchmateSession(session);
  if (authed.user.role !== "steward") {
    throw new ForbiddenError("Steward role is required for this action.");
  }
  return authed;
}

export async function requireBatchmate(): Promise<AuthSession> {
  const session = await getSession();
  return assertBatchmateSession(session);
}

export async function requireSteward(): Promise<AuthSession> {
  const session = await getSession();
  return assertStewardSession(session);
}
