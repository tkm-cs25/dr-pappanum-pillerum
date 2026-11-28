import { pgTable, text, timestamp, uuid, primaryKey } from "drizzle-orm/pg-core";
import { moderationStatusEnum, user } from "./auth";
import { studentProfiles } from "./people";

export const projects = pgTable("projects", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  tagline: text("tagline").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  repoUrl: text("repo_url"),
  liveUrl: text("live_url"),
  thumbnailUrl: text("thumbnail_url"),
  createdBy: text("created_by")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  status: moderationStatusEnum("status").notNull().default("pending"),
  moderatedBy: text("moderated_by").references(() => user.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const projectMembers = pgTable(
  "project_members",
  {
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => studentProfiles.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.projectId, table.profileId] })]
);
