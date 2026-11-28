import { pgEnum, pgTable, text, timestamp, boolean, uuid, jsonb } from "drizzle-orm/pg-core";
import { moderationStatusEnum, user } from "./auth";

export const profileColorEnum = pgEnum("profile_color", ["sage", "clay", "blue", "rose"]);

export interface ProfileSocials {
  github?: string;
  linkedin?: string;
  instagram?: string;
  website?: string;
}

export const studentProfiles = pgTable("student_profiles", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  slug: text("slug").notNull().unique(),
  displayName: text("display_name").notNull(),
  nickname: text("nickname"),
  roleTagline: text("role_tagline").notNull(),
  bio: text("bio"),
  avatarUrl: text("avatar_url"),
  accentColor: profileColorEnum("accent_color").notNull().default("sage"),
  socialsJson: jsonb("socials_json").$type<ProfileSocials>().notNull().default({}),
  consentApproved: boolean("consent_approved").notNull().default(false),
  status: moderationStatusEnum("status").notNull().default("pending"),
  moderatedBy: text("moderated_by").references(() => user.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
