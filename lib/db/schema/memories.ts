import { pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { moderationStatusEnum, user } from "./auth";

export const photoShapeEnum = pgEnum("photo_shape", ["tall", "wide", "square"]);

export const albums = pgTable("albums", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  description: text("description"),
  category: text("category").notNull(),
  eventDate: text("event_date").notNull(),
  coverPhotoUrl: text("cover_photo_url"),
  createdBy: text("created_by")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const photos = pgTable("photos", {
  id: uuid("id").defaultRandom().primaryKey(),
  albumId: uuid("album_id")
    .notNull()
    .references(() => albums.id, { onDelete: "cascade" }),
  uploadedBy: text("uploaded_by")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  blobUrl: text("blob_url").notNull(),
  blobPathname: text("blob_pathname").notNull(),
  caption: text("caption").notNull(),
  shape: photoShapeEnum("shape").notNull().default("square"),
  takenAt: timestamp("taken_at", { withTimezone: true }),
  status: moderationStatusEnum("status").notNull().default("pending"),
  moderatedBy: text("moderated_by").references(() => user.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
