import type { MediaMetadata, SortOrder } from "@pukapuk/contract/catalog";
import { sql } from "drizzle-orm";
import {
  type AnySQLiteColumn,
  check,
  index,
  integer,
  sqliteTable,
  text,
  unique,
} from "drizzle-orm/sqlite-core";

export const albums = sqliteTable("albums", {
  id: text().primaryKey(),
  title: text().notNull(),
  sourceDir: text("source_dir").notNull().unique(),
  coverMediaId: text("cover_media_id").references(
    (): AnySQLiteColumn => media.id,
    { onDelete: "set null" },
  ),
  createdAt: text("created_at").notNull(),
  sortOrder: text("sort_order")
    .$type<SortOrder>()
    .notNull()
    .default("oldest-first"),
  note: text(),
});

export const media = sqliteTable(
  "media",
  {
    id: text().primaryKey(),
    albumId: text("album_id")
      .notNull()
      .references(() => albums.id, { onDelete: "cascade" }),
    kind: text({ enum: ["photo", "video"] }).notNull(),
    contentHash: text("content_hash").notNull(),
    sourcePath: text("source_path").notNull(),
    width: integer().notNull(),
    height: integer().notNull(),
    durationMs: integer("duration_ms"),
    takenAt: text("taken_at"),
    metadata: text({ mode: "json" }).$type<MediaMetadata>(),
    position: integer().notNull(),
    createdAt: text("created_at").notNull(),
    status: text({ enum: ["processing", "ready", "failed"] })
      .notNull()
      .default("ready"),
    processingError: text("processing_error"),
    caption: text(),
  },
  (table) => [
    unique("media_album_content_hash_unique").on(
      table.albumId,
      table.contentHash,
    ),
    index("media_album_hash_idx").on(table.albumId, table.contentHash),
    index("media_album_position_idx").on(table.albumId, table.position),
    check("media_kind_check", sql`${table.kind} in ('photo', 'video')`),
    check("media_width_check", sql`${table.width} > 0`),
    check("media_height_check", sql`${table.height} > 0`),
    check(
      "media_duration_check",
      sql`${table.durationMs} is null or ${table.durationMs} >= 0`,
    ),
    check("media_position_check", sql`${table.position} >= 0`),
    check(
      "media_kind_duration_check",
      sql`(${table.kind} = 'photo' and ${table.durationMs} is null) or (${table.kind} = 'video' and ${table.durationMs} is not null)`,
    ),
  ],
);
