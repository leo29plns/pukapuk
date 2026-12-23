import type { Media } from "@pukapuk/shared";

/** Persistence port for per-user favorite media. */
export abstract class FavoritesRepository {
  abstract listFavoriteIds(userId: string): Set<string>;
  abstract listFavoriteMedia(userId: string): Media[];
  abstract mediaExists(mediaId: string): boolean;
  abstract setFavorite(
    userId: string,
    mediaId: string,
    favorite: boolean,
  ): void;
}
