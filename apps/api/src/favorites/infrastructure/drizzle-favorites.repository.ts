import { Injectable } from "@nestjs/common";
import { and, asc, eq } from "drizzle-orm";

import { favorites } from "../../database/schema/favorites.js";
import { DatabaseTransactionHost } from "../../database/transaction-host.js";
import { FavoritesRepository } from "../domain/ports/favorites-repository.js";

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
      .orderBy(asc(favorites.createdAt), asc(favorites.mediaId))
      .all();
    return new Set(rows.map((row) => row.mediaId));
  }

  add(userId: string, mediaId: string): void {
    this.txHost.tx
      .insert(favorites)
      .values({ userId, mediaId, createdAt: new Date().toISOString() })
      .onConflictDoNothing()
      .run();
  }

  remove(userId: string, mediaId: string): void {
    this.txHost.tx
      .delete(favorites)
      .where(and(eq(favorites.userId, userId), eq(favorites.mediaId, mediaId)))
      .run();
  }
}
