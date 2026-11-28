import { pgTable, text, timestamp, uuid, date } from "drizzle-orm/pg-core";
import { moderationStatusEnum, user } from "./auth";

export const milestones = pgTable("milestones", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  eventDate: date("event_date").notNull(),
  displayDateLabel: text("display_date_label").notNull(),
  category: text("category").notNull().default("Campus"),
  coverUrl: text("cover_url"),
  createdBy: text("created_by")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  status: moderationStatusEnum("status").notNull().default("pending"),
  moderatedBy: text("moderated_by").references(() => user.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
