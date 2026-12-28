/** Builds the album collection API path. */
export function apiAlbumsPath(): string {
  return "/api/albums";
}

/** Builds the album detail API path. */
export function apiAlbumDetailPath(albumId: string): string {
  return `/api/albums/${encodeURIComponent(albumId)}`;
}

export function apiAlbumMediaPath(albumId: string): string {
  return `${apiAlbumDetailPath(albumId)}/media`;
}

/** Builds the media detail API path. */
export function apiMediaDetailPath(mediaId: string): string {
  return `/api/media/${encodeURIComponent(mediaId)}`;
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

/** Builds the API path of the original of a media item, to download it. */
export function apiMediaOriginalPath(mediaId: string): string {
  return `${apiMediaDetailPath(mediaId)}/original`;
}

/** Builds the API path that downloads several originals of an album. */
export function apiAlbumArchivePath(albumId: string): string {
  return `${apiAlbumDetailPath(albumId)}/archive`;
}
