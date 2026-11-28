# 0003 — Vercel Blob Direct Uploads and RSC + Server Actions State

**Status:** Accepted

The app runs on **Next.js 15 App Router** targeting **Vercel**, using async Server Components for reads (`lib/services/*`), Zod-validated Server Actions (`lib/actions/*`) with `revalidatePath` for writes, and **Vercel Blob** direct browser-to-storage uploads (`app/api/uploads/blob/route.ts` minting scoped tokens for authenticated batchmates, max 8 MB JPEG/PNG/WebP). All batchmate-submitted content defaults to `status = "pending"` and requires Steward moderation before appearing in public views, while confessions omit `user_id` entirely and enforce daily rate limits via a one-way `HMAC-SHA256` hash (`rate_limit_hash`).

**Considered Options:**
- **REST/GraphQL API + Client State Store + S3/Supabase Storage** — decoupled frontend/backend, but adds API boilerplate, client cache invalidation, and IAM/CORS setup.
- **RSC + Server Actions + Vercel Blob (chosen)** — minimal client bundle, end-to-end TypeScript types, and zero-server-proxy media uploads integrated with Vercel hosting.

**Consequences:**
- Media URLs (`blobUrl`, `blobPathname`) are tied to Vercel Blob (`*.public.blob.vercel-storage.com` must be allowed in `next.config.ts`).
- Because confessions store no `user_id`, authors can never be retroactively identified or given an "edit my confession" flow.

**Reversal Condition:** If the app moves off Vercel or adds a native mobile client requiring a public API, introduce versioned REST endpoints and S3-compatible object storage.
