import type { MediaKind } from "./media-schemas.js";

/**
 * Builds the public path of an album. Printed QR codes hold this address, and
 * those of its photos and videos: they must keep working.
 */
export function albumPath(albumId: string): string {
  return `/albums/${encodeURIComponent(albumId)}`;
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
  const path = `${albumPath(albumId)}/map`;
  return mediaId === undefined
    ? path
    : `${path}?media=${encodeURIComponent(mediaId)}`;
}

/**
 * Builds the page path of a media item: photos open in the viewer, videos in
 * the reels.
 *
 * @param collectionPath album or favorites path the item is browsed from.
 */
export function mediaPath(
  collectionPath: string,
  media: { id: string; kind: MediaKind },
): string {
  return media.kind === "photo"
    ? viewerPath(collectionPath, media.id)
    : `${collectionPath}/reels/${encodeURIComponent(media.id)}`;
}

/** Builds the viewer path of a photo or video, inside a collection. */
export function viewerPath(collectionPath: string, mediaId: string): string {
  return `${collectionPath}/${encodeURIComponent(mediaId)}`;
}
