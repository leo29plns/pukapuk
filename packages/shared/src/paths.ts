const encode = (value: string): string => encodeURIComponent(value);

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

export function albumPath(slug: string): string {
  return `/albums/${encode(slug)}`;
}

export function mediaPath(slug: string, mediaId: string): string {
  return `${albumPath(slug)}/${encode(mediaId)}`;
}

export function reelsPath(slug: string, mediaId: string): string {
  return `${albumPath(slug)}/reels/${encode(mediaId)}`;
}

export function favoritesPath(): string {
  return albumPath("favoris");
}

export function loginPath(next?: string): string {
  if (next !== undefined && !isInternalPath(next)) {
    throw new Error("The next path must be internal");
  }

  return next === undefined ? "/login" : `/login?next=${encode(next)}`;
}

export function apiAlbumsPath(): string {
  return "/api/albums";
}

export function apiAlbumDetailPath(slug: string): string {
  return `/api/albums/${encode(slug)}`;
}

export function apiMediaDetailPath(mediaId: string): string {
  return `/api/media/${encode(mediaId)}`;
}

export function apiMediaFilePath(mediaId: string): string {
  return `${apiMediaDetailPath(mediaId)}/file`;
}

export function apiMediaThumbnailPath(mediaId: string): string {
  return `${apiMediaDetailPath(mediaId)}/thumbnail`;
}

export function apiFavoritePath(mediaId: string): string {
  return `${apiMediaDetailPath(mediaId)}/favorite`;
}

export function apiLoginPath(): string {
  return "/api/auth/login";
}

export function apiLogoutPath(): string {
  return "/api/auth/logout";
}

export function apiAuthMePath(): string {
  return "/api/auth/me";
}
