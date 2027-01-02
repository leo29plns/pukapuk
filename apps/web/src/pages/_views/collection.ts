import { type AlbumDetail, albumPath } from "@pukapuk/contract/catalog";
import { idSchema } from "@pukapuk/contract/common";
import { favoritesPath } from "@pukapuk/contract/favorites";

import { getAlbum } from "../../features/catalog/api/albums";
import { getFavorites } from "../../features/favorites/api/favorites";
import { ApiRequestError } from "../../shared/api/client";

/** Media browsed together: an album or the favorites. */
export interface Collection {
  path: string;
  album: AlbumDetail;
}

/** Returns the album of a page, or null when there is none to show. */
export async function loadAlbum(
  request: Request,
  albumId: string | undefined,
): Promise<Collection | null> {
  if (albumId === undefined || !idSchema.safeParse(albumId).success) {
    return null;
  }
  const album = await orNull(getAlbum(request, albumId));
  return album === null ? null : { path: albumPath(albumId), album };
}

export async function loadFavorites(
  request: Request,
  locale: string,
): Promise<Collection> {
  return { path: favoritesPath(), album: await getFavorites(request, locale) };
}

/** Keeps the media that can be displayed. */
export function readyOnly(collection: Collection): Collection {
  const media = collection.album.media.filter(
    ({ status }) => status === "ready",
  );
  return { ...collection, album: { ...collection.album, media } };
}

/** Turns a missing resource into null; other failures reach the error page. */
export async function orNull<T>(result: Promise<T>): Promise<T | null> {
  try {
    return await result;
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) {
      return null;
    }
    throw error;
  }
}
