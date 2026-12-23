const encode = (value: string): string => encodeURIComponent(value);

/** Returns whether a path is local to the application and safe to redirect to. */
export function isInternalPath(value: string): boolean {
  const hasControlCharacter = [...value].some((character) => {
    const codePoint = character.codePointAt(0) ?? 0;
    return codePoint <= 0x1f || codePoint === 0x7f;
  });

  return (
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.includes("\\") &&
    !hasControlCharacter
  );
}

/** Builds the public path of an album. */
export function albumPath(slug: string): string {
  return `/albums/${encode(slug)}`;
}

/** Builds the viewer path of a media item. */
export function mediaPath(slug: string, mediaId: string): string {
  return `${albumPath(slug)}/${encode(mediaId)}`;
}

/** Builds the reels path of a video. */
export function reelsPath(slug: string, mediaId: string): string {
  return `${albumPath(slug)}/reels/${encode(mediaId)}`;
}

/** Builds the virtual favorites album path. */
export function favoritesPath(): string {
  return albumPath("favoris");
}

/** Builds the login path with an optional validated return path. */
export function loginPath(next?: string): string {
  if (next !== undefined && !isInternalPath(next)) {
    throw new Error("The next path must be internal");
  }

  return next === undefined ? "/login" : `/login?next=${encode(next)}`;
}

/** Builds the album collection API path. */
export function apiAlbumsPath(): string {
  return "/api/albums";
}

/** Builds the album detail API path. */
export function apiAlbumDetailPath(slug: string): string {
  return `/api/albums/${encode(slug)}`;
}

export function apiAlbumMediaPath(slug: string): string {
  return `${apiAlbumDetailPath(slug)}/media`;
}

/** Builds the media detail API path. */
export function apiMediaDetailPath(mediaId: string): string {
  return `/api/media/${encode(mediaId)}`;
}

/** Builds the media file API path. */
export function apiMediaFilePath(mediaId: string): string {
  return `${apiMediaDetailPath(mediaId)}/file`;
}

/** Builds the media thumbnail API path. */
export function apiMediaThumbnailPath(mediaId: string): string {
  return `${apiMediaDetailPath(mediaId)}/thumbnail`;
}

/** Builds the favorite API path of a media item. */
export function apiFavoritePath(mediaId: string): string {
  return `${apiMediaDetailPath(mediaId)}/favorite`;
}

/** Builds the login API path. */
export function apiLoginPath(): string {
  return "/api/auth/login";
}

/** Builds the logout API path. */
export function apiLogoutPath(): string {
  return "/api/auth/logout";
}

/** Builds the current-user API path. */
export function apiAuthMePath(): string {
  return "/api/auth/me";
}
