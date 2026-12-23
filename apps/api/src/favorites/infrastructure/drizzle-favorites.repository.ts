import { Injectable } from "@nestjs/common";
import { type Media, mediaSchema } from "@pukapuk/shared";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";

import { media } from "../../database/schema/catalog.js";
import { favorites } from "../../database/schema/favorites.js";
import { DatabaseTransactionHost } from "../../database/transaction-host.js";
import { FavoritesRepository } from "../domain/ports/favorites-repository.js";

const mediaRowSchema = z.object({
  id: z.uuid(),
  albumId: z.uuid(),
  kind: z.enum(["photo", "video"]),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  durationMs: z.number().int().nonnegative().nullable(),
  takenAt: z.iso.datetime({ offset: true }).nullable(),
  position: z.number().int().nonnegative(),
  status: z.enum(["processing", "ready", "failed"]).default("ready"),
});

const columns = {
  id: media.id,
  albumId: media.albumId,
  kind: media.kind,
  width: media.width,
  height: media.height,
  durationMs: media.durationMs,
  takenAt: media.takenAt,
  position: media.position,
  status: media.status,
};

const toMedia = (row: unknown): Media => {
  const record = mediaRowSchema.parse(row);
  return mediaSchema.parse({
    ...record,
    durationMs: record.kind === "photo" ? null : record.durationMs,
    isFavorite: true,
  });
};

@Injectable()
export class DrizzleFavoritesRepository extends FavoritesRepository {
  constructor(private readonly txHost: DatabaseTransactionHost) {
    super();
  }

  listFavoriteIds(userId: string): Set<string> {
    const rows = this.txHost.tx
      .select({ mediaId: favorites.mediaId })
      .from(favorites)
      .where(eq(favorites.userId, userId))
      .all();
    return new Set(rows.map((row) => z.uuid().parse(row.mediaId)));
  }

  listFavoriteMedia(userId: string): Media[] {
    return this.txHost.tx
      .select(columns)
      .from(media)
      .innerJoin(favorites, eq(favorites.mediaId, media.id))
      .where(and(eq(favorites.userId, userId), eq(media.status, "ready")))
      .orderBy(asc(favorites.createdAt), asc(media.id))
      .all()
      .map(toMedia);
  }

  mediaExists(mediaId: string): boolean {
    return (
      this.txHost.tx
        .select({ id: media.id })
        .from(media)
        .where(eq(media.id, mediaId))
        .get() !== undefined
    );
  }

  setFavorite(userId: string, mediaId: string, favorite: boolean): void {
    if (favorite) {
      this.txHost.tx
        .insert(favorites)
        .values({
          userId,
          mediaId,
          createdAt: new Date().toISOString(),
        })
        .onConflictDoNothing({
          target: [favorites.userId, favorites.mediaId],
        })
        .run();
      return;
    }

    this.txHost.tx
      .delete(favorites)
      .where(and(eq(favorites.userId, userId), eq(favorites.mediaId, mediaId)))
      .run();
  }
}
