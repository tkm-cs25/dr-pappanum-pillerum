import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { AllowlistDeniedError } from "@/lib/db/errors";
import { claimAllowlistEntry, verifyEmailOnAllowlist } from "./allowlist";

function resolveAuthOrigins() {
  const candidates = [
    process.env.BETTER_AUTH_URL,
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
  ]
    .map((val) => val?.trim().replace(/\/+$/, ""))
    .filter((val): val is string => Boolean(val));

  const baseURL = candidates[0] ?? "http://localhost:3000";
  const trustedOrigins = Array.from(new Set([baseURL, ...candidates]));
  return { baseURL, trustedOrigins };
}

function createAuth() {
  const googleClientId = process.env.GOOGLE_CLIENT_ID;
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const { baseURL, trustedOrigins } = resolveAuthOrigins();

  return betterAuth({
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema,
    }),
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL,
    trustedOrigins,
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
    },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 30,
    },
    ...(googleClientId && googleClientSecret
      ? {
          socialProviders: {
            google: {
              clientId: googleClientId,
              clientSecret: googleClientSecret,
            },
          },
        }
      : {}),
    user: {
      additionalFields: {
        role: {
          type: "string",
          defaultValue: "batchmate",
          input: false,
        },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (newUser, ctx) => {
            try {
              const bodyInvite =
                ctx?.body &&
                typeof ctx.body === "object" &&
                "inviteCode" in ctx.body &&
                typeof ctx.body.inviteCode === "string"
                  ? ctx.body.inviteCode
                  : undefined;
              const headerInvite = ctx?.headers?.get("x-invite-code") ?? undefined;
              const entry = await verifyEmailOnAllowlist(newUser.email, bodyInvite ?? headerInvite);
              return {
                data: {
                  ...newUser,
                  email: entry.email,
                  role: entry.defaultRole,
                },
              };
            } catch (err) {
              if (err instanceof AllowlistDeniedError) {
                throw new APIError("FORBIDDEN", { message: err.message });
              }
              throw err;
            }
          },
          after: async (createdUser) => {
            await claimAllowlistEntry(createdUser.email, createdUser.id);
          },
        },
      },
    },
    plugins: [nextCookies()],
  });
}

export type KahanniAuth = ReturnType<typeof createAuth>;

let _auth: KahanniAuth | null = null;

export function getAuth(): KahanniAuth {
  if (!_auth) {
    _auth = createAuth();
  }
  return _auth;
}
