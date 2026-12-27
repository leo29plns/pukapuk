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
export function albumPath(albumId: string): string {
  return `/albums/${encode(albumId)}`;
}

/** Builds the favorites page path. */
export function favoritesPath(): string {
  return "/favoris";
}

/**
 * Builds the page path of a media item: photos open in the viewer, videos in
 * the reels.
 *
 * @param collectionPath album or favorites path the item is browsed from.
 */
export function mediaPath(
  collectionPath: string,
  media: { id: string; kind: "photo" | "video" },
): string {
  return media.kind === "photo"
    ? viewerPath(collectionPath, media.id)
    : `${collectionPath}/reels/${encode(media.id)}`;
}

/** Builds the viewer path of a photo or video, inside a collection. */
export function viewerPath(collectionPath: string, mediaId: string): string {
  return `${collectionPath}/${encode(mediaId)}`;
}

/** Builds the management page path of an album. */
export function albumEditPath(albumId: string): string {
  return `${albumPath(albumId)}/edit`;
}

/**
 * Builds the path of the map of an album.
 *
 * @param mediaId medium to show first.
 */
export function albumMapPath(albumId: string, mediaId?: string): string {
  const path = `${albumPath(albumId)}/carte`;
  return mediaId === undefined ? path : `${path}?media=${encode(mediaId)}`;
}

/** Builds the account page path. */
export function accountPath(): string {
  return "/compte";
}

/** Builds the path of the accounts, for administrators. */
export function usersPath(): string {
  return "/utilisateurs";
}

/** Builds the management page path of an account. */
export function userPath(userId: string): string {
  return `${usersPath()}/${encode(userId)}`;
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

/** Builds the favorites API path. */
export function apiFavoritesPath(): string {
  return "/api/favorites";
}

/** Builds the album detail API path. */
export function apiAlbumDetailPath(albumId: string): string {
  return `/api/albums/${encode(albumId)}`;
}

export function apiAlbumMediaPath(albumId: string): string {
  return `${apiAlbumDetailPath(albumId)}/media`;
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

/** Builds the API path that converts a failed media item again. */
export function apiMediaRetryPath(mediaId: string): string {
  return `${apiMediaDetailPath(mediaId)}/retry`;
}

/** Builds the favorite API path of a media item. */
export function apiFavoritePath(mediaId: string): string {
  return `/api/favorites/${encode(mediaId)}`;
}

/** Builds the login API path. */
export function apiLoginPath(): string {
  return "/api/auth/login";
}

/** Builds the logout API path. */
export function apiLogoutPath(): string {
  return "/api/auth/logout";
}

/** Builds the password change API path. */
export function apiPasswordPath(): string {
  return "/api/auth/password";
}

/** Builds the current-user API path. */
export function apiAuthMePath(): string {
  return "/api/auth/me";
}

/** Builds the API path of the accounts, for administrators. */
export function apiUsersPath(): string {
  return "/api/users";
}

/** Builds the API path of an account. */
export function apiUserPath(userId: string): string {
  return `${apiUsersPath()}/${encode(userId)}`;
}

/** Builds the API path that replaces the password of an account. */
export function apiUserPasswordPath(userId: string): string {
  return `${apiUserPath(userId)}/password`;
}
