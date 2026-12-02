import crypto from "crypto";
import { and, count, desc, eq, gt, lte, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { confessions, guestbookEntries, timeCapsuleLetters } from "@/lib/db/schema";
import { DomainError, RateLimitError, ValidationError } from "@/lib/db/errors";

const MAX_CONFESSIONS_PER_DAY = 5;

const confessionSchema = z.object({
  body: z.string().trim().min(10, "Confession must be at least 10 characters.").max(1000),
  noteColor: z.enum(["yellow", "pink", "green"]).default("yellow"),
});

const guestbookSchema = z.object({
  authorDisplayName: z.string().trim().min(2, "Add your display name.").max(80),
  message: z.string().trim().min(5, "Message must be at least 5 characters.").max(800),
});

const timeCapsuleSchema = z.object({
  recipientLabel: z.string().trim().min(2, "Who is this letter for?").max(80),
  title: z.string().trim().min(3, "Add a title for your letter.").max(120),
  body: z.string().trim().min(10, "Write at least 10 characters.").max(4000),
  revealAt: z.coerce.date(),
  isPublicOnReveal: z.boolean().default(true),
});

export function computeDailyConfessionHash(userId: string, now = new Date()): string {
  const secret =
    process.env.CONFESSION_HASH_SECRET?.trim() || process.env.BETTER_AUTH_SECRET?.trim();
  if (!secret) {
    throw new DomainError(
      "CONFESSION_HASH_SECRET or BETTER_AUTH_SECRET must be configured.",
      "MISSING_CONFESSION_HASH_SECRET",
      500
    );
  }
  const utcDay = now.toISOString().slice(0, 10);
  return crypto.createHmac("sha256", secret).update(`${userId}:${utcDay}`).digest("hex");
}

export async function submitConfession(
  userId: string,
  rawInput: z.input<typeof confessionSchema>,
  now = new Date()
) {
  const parsed = confessionSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid confession.");
  }

  const db = getDb();
  const rateLimitHash = computeDailyConfessionHash(userId, now);

  // Single-statement atomic lock + cap check + insert (safe under stateless neon-http).
  const inserted = await db.execute(sql`
    WITH lock AS (
      SELECT pg_advisory_xact_lock(hashtext(${rateLimitHash}))
    ),
    existing AS (
      SELECT count(*)::int AS total
      FROM confessions
      WHERE rate_limit_hash = ${rateLimitHash}
    )
    INSERT INTO confessions (body, note_color, rate_limit_hash, status)
    SELECT ${parsed.data.body}, ${parsed.data.noteColor}::note_color, ${rateLimitHash}, 'pending'::moderation_status
    FROM lock, existing
    WHERE existing.total < ${MAX_CONFESSIONS_PER_DAY}
    RETURNING id, body, note_color AS "noteColor", status, created_at AS "createdAt"
  `);

  const created = inserted.rows[0] as
    | {
        id: string;
        body: string;
        noteColor: "yellow" | "pink" | "green";
        status: "pending" | "approved" | "rejected";
        createdAt: Date;
      }
    | undefined;

  if (!created) {
    throw new RateLimitError("You can submit up to 5 anonymous confessions per day.");
  }

  return created;
}

export async function listApprovedConfessions() {
  const db = getDb();
  return db
    .select({
      id: confessions.id,
      body: confessions.body,
      noteColor: confessions.noteColor,
      createdAt: confessions.createdAt,
    })
    .from(confessions)
    .where(eq(confessions.status, "approved"))
    .orderBy(desc(confessions.createdAt));
}

export async function submitGuestbookEntry(
  userId: string,
  rawInput: z.input<typeof guestbookSchema>
) {
  const parsed = guestbookSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid guestbook note.");
  }

  const db = getDb();
  const [created] = await db
    .insert(guestbookEntries)
    .values({
      authorUserId: userId,
      authorDisplayName: parsed.data.authorDisplayName,
      message: parsed.data.message,
      status: "pending",
    })
    .returning();
  return created;
}

export async function listApprovedGuestbookEntries() {
  const db = getDb();
  return db
    .select({
      id: guestbookEntries.id,
      authorDisplayName: guestbookEntries.authorDisplayName,
      message: guestbookEntries.message,
      createdAt: guestbookEntries.createdAt,
    })
    .from(guestbookEntries)
    .where(eq(guestbookEntries.status, "approved"))
    .orderBy(desc(guestbookEntries.createdAt));
}

export async function submitTimeCapsuleLetter(
  userId: string,
  rawInput: z.input<typeof timeCapsuleSchema>,
  options?: { now?: Date }
) {
  const parsed = timeCapsuleSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid time capsule letter.");
  }

  const referenceNow = options?.now ?? new Date();
  if (parsed.data.revealAt.getTime() <= referenceNow.getTime()) {
    throw new ValidationError("Choose a future reveal date for your time capsule letter.");
  }
  if (parsed.data.revealAt.getUTCFullYear() > 2100) {
    throw new ValidationError("Reveal date must be in or before the year 2100.");
  }

  const db = getDb();
  const [created] = await db
    .insert(timeCapsuleLetters)
    .values({
      authorUserId: userId,
      recipientLabel: parsed.data.recipientLabel,
      title: parsed.data.title,
      body: parsed.data.body,
      revealAt: parsed.data.revealAt,
      isPublicOnReveal: parsed.data.isPublicOnReveal,
      status: "pending",
    })
    .returning();
  return created;
}

export async function listUnlockedTimeCapsules(now = new Date()) {
  const db = getDb();
  return db
    .select({
      id: timeCapsuleLetters.id,
      recipientLabel: timeCapsuleLetters.recipientLabel,
      title: timeCapsuleLetters.title,
      body: timeCapsuleLetters.body,
      revealAt: timeCapsuleLetters.revealAt,
      createdAt: timeCapsuleLetters.createdAt,
    })
    .from(timeCapsuleLetters)
    .where(
      and(
        eq(timeCapsuleLetters.status, "approved"),
        eq(timeCapsuleLetters.isPublicOnReveal, true),
        lte(timeCapsuleLetters.revealAt, now)
      )
    )
    .orderBy(desc(timeCapsuleLetters.revealAt));
}

export async function countSealedTimeCapsules(now = new Date()): Promise<number> {
  const db = getDb();
  const [row] = await db
    .select({ total: count() })
    .from(timeCapsuleLetters)
    .where(
      and(
        eq(timeCapsuleLetters.status, "approved"),
        eq(timeCapsuleLetters.isPublicOnReveal, true),
        gt(timeCapsuleLetters.revealAt, now)
      )
    );
  return row?.total ?? 0;
}

export async function listMyTimeCapsules(userId: string, now = new Date()) {
  const db = getDb();
  const rows = await db
    .select({
      id: timeCapsuleLetters.id,
      recipientLabel: timeCapsuleLetters.recipientLabel,
      title: timeCapsuleLetters.title,
      body: timeCapsuleLetters.body,
      revealAt: timeCapsuleLetters.revealAt,
      isPublicOnReveal: timeCapsuleLetters.isPublicOnReveal,
      status: timeCapsuleLetters.status,
      createdAt: timeCapsuleLetters.createdAt,
    })
    .from(timeCapsuleLetters)
    .where(eq(timeCapsuleLetters.authorUserId, userId))
    .orderBy(desc(timeCapsuleLetters.createdAt));

  return rows.map((row) => {
    const isUnlocked = row.revealAt.getTime() <= now.getTime();
    return {
      id: row.id,
      recipientLabel: row.recipientLabel,
      title: row.title,
      body: isUnlocked ? row.body : null,
      revealAt: row.revealAt,
      isPublicOnReveal: row.isPublicOnReveal,
      status: row.status,
      isUnlocked,
    };
  });
}
