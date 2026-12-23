import { index, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

import { media } from "./catalog.js";
import { users } from "./identity.js";

export const favorites = sqliteTable(
  "favorites",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    mediaId: text("media_id")
      .notNull()
      .references(() => media.id, { onDelete: "cascade" }),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.mediaId] }),
    index("favorites_media_id_idx").on(table.mediaId),
  ],
);
