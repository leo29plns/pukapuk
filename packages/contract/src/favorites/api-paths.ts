/** Builds the favorites API path. */
export function apiFavoritesPath(): string {
  return "/api/favorites";
}

/** Builds the favorite API path of a media item. */
export function apiFavoritePath(mediaId: string): string {
  return `/api/favorites/${encodeURIComponent(mediaId)}`;
}
