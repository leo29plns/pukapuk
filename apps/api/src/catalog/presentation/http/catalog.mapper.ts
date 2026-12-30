import {
  type AlbumDetail,
  type AlbumSummary,
  albumDetailSchema,
  albumSummarySchema,
  type Media,
  mediaSchema,
} from "@pukapuk/contract/catalog";

import type { AlbumWithMedia } from "../../application/albums/get-album.js";
import type {
  AlbumOverview,
  MediaRecord,
} from "../../domain/entities/gallery.js";

const FAVORITES_ALBUM = {
  id: "00000000-0000-4000-8000-000000000001",
  title: "Favourites",
  isVirtual: true,
  sortOrder: "oldest-first",
  note: null,
  createdAt: "1970-01-01T00:00:00.000Z",
};

/** Exposes a medium to one user, without its storage details. */
export function toMedia(media: MediaRecord, favoriteIds: Set<string>): Media {
  return mediaSchema.parse({
    ...media,
    durationMs: media.kind === "photo" ? null : media.durationMs,
    isFavorite: favoriteIds.has(media.id),
  });
}

export function toAlbumSummary(
  { album, cover, mediaCount }: AlbumOverview,
  favoriteIds: Set<string>,
): AlbumSummary {
  return albumSummarySchema.parse({
    ...album,
    coverMedia: cover && toMedia(cover, favoriteIds),
    mediaCount,
    isVirtual: false,
  });
}

export function toAlbumDetail(
  album: AlbumWithMedia,
  favoriteIds: Set<string>,
): AlbumDetail {
  return {
    ...toAlbumSummary(album, favoriteIds),
    media: album.media.map((item) => toMedia(item, favoriteIds)),
  };
}

/** Presents the favorites of one user as an album. */
export function toFavoritesAlbum(
  records: readonly MediaRecord[],
  favoriteIds: Set<string>,
): AlbumDetail {
  const media = records.map((item) => toMedia(item, favoriteIds));
  return albumDetailSchema.parse({
    ...FAVORITES_ALBUM,
    coverMedia: media[0] ?? null,
    mediaCount: media.length,
    media,
  });
}
