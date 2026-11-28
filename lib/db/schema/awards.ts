import { pgTable, text, timestamp, boolean, uuid, integer, uniqueIndex } from "drizzle-orm/pg-core";
import { moderationStatusEnum, user } from "./auth";
import { studentProfiles } from "./people";

export const awardCategories = pgTable("award_categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  subtitle: text("subtitle").notNull(),
  displayOrder: integer("display_order").notNull().default(0),
  votingOpen: boolean("voting_open").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const awardNominations = pgTable(
  "award_nominations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => awardCategories.id, { onDelete: "cascade" }),
    nomineeProfileId: uuid("nominee_profile_id")
      .notNull()
      .references(() => studentProfiles.id, { onDelete: "cascade" }),
    reason: text("reason").notNull(),
    nominatedBy: text("nominated_by")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    status: moderationStatusEnum("status").notNull().default("pending"),
    moderatedBy: text("moderated_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("award_nominations_category_nominee_idx").on(table.categoryId, table.nomineeProfileId),
  ]
);

export const awardVotes = pgTable(
  "award_votes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => awardCategories.id, { onDelete: "cascade" }),
    nominationId: uuid("nomination_id")
      .notNull()
      .references(() => awardNominations.id, { onDelete: "cascade" }),
    voterUserId: text("voter_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("award_votes_category_voter_idx").on(table.categoryId, table.voterUserId),
  ]
);
