import { pgEnum, pgTable, text, timestamp, boolean, uuid, index } from "drizzle-orm/pg-core";
import { moderationStatusEnum, user } from "./auth";

export const noteColorEnum = pgEnum("note_color", ["yellow", "pink", "green"]);

/**
 * True anonymity contract: confessions NEVER store user_id.
 * Rate limiting uses a daily salted one-way HMAC hash (rate_limit_hash).
 */
export const confessions = pgTable(
  "confessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    body: text("body").notNull(),
    noteColor: noteColorEnum("note_color").notNull().default("yellow"),
    rateLimitHash: text("rate_limit_hash").notNull(),
    status: moderationStatusEnum("status").notNull().default("pending"),
    moderatedBy: text("moderated_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("confessions_rate_limit_hash_idx").on(table.rateLimitHash)]
);

export const guestbookEntries = pgTable("guestbook_entries", {
  id: uuid("id").defaultRandom().primaryKey(),
  authorUserId: text("author_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  authorDisplayName: text("author_display_name").notNull(),
  message: text("message").notNull(),
  status: moderationStatusEnum("status").notNull().default("pending"),
  moderatedBy: text("moderated_by").references(() => user.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const timeCapsuleLetters = pgTable("time_capsule_letters", {
  id: uuid("id").defaultRandom().primaryKey(),
  authorUserId: text("author_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  recipientLabel: text("recipient_label").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  revealAt: timestamp("reveal_at", { withTimezone: true }).notNull(),
  isPublicOnReveal: boolean("is_public_on_reveal").notNull().default(true),
  status: moderationStatusEnum("status").notNull().default("pending"),
  moderatedBy: text("moderated_by").references(() => user.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
