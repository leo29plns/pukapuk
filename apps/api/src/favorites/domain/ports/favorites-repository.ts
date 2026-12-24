/** Persistence port for per-user favorite media. */
export abstract class FavoritesRepository {
  /** Oldest favorite first. */
  abstract listFavoriteIds(userId: string): Set<string>;
  abstract add(userId: string, mediaId: string): void;
  abstract remove(userId: string, mediaId: string): void;
}
