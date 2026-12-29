import type {
  AlbumDetail,
  AlbumSummary,
  Media,
  MediaMetadata,
  PhotoMedia,
  VideoMedia,
} from "@pukapuk/contract/catalog";
import type { User } from "@pukapuk/contract/identity";

export const user: User = {
  id: "00000000-0000-4000-8000-000000000001",
  username: "alice",
  createdAt: "2026-01-01T00:00:00.000Z",
  isAdmin: false,
};

/** Metadata of a file whose camera wrote nothing. */
export function metadata(): MediaMetadata {
  return {
    fileSize: 1000,
    camera: null,
    lens: null,
    exposureTime: null,
    aperture: null,
    iso: null,
    focalLength: null,
    location: null,
  };
}

export function photo(id: string, width = 1200, height = 800): PhotoMedia {
  return {
    id,
    albumId: "00000000-0000-4000-8000-000000000010",
    kind: "photo",
    width,
    height,
    durationMs: null,
    takenAt: "2026-01-01T00:00:00.000Z",
    metadata: null,
    position: 0,
    isFavorite: false,
    status: "ready",
    caption: null,
  };
}

export function video(id: string, width = 1920, height = 1080): VideoMedia {
  return {
    ...photo(id, width, height),
    kind: "video",
    durationMs: 65_000,
  };
}

export function album(): AlbumSummary {
  const cover = photo("00000000-0000-4000-8000-000000000020");
  return {
    id: cover.albumId,
    title: "Été",
    coverMedia: cover,
    mediaCount: 1,
    isVirtual: false,
    sortOrder: "oldest-first",
    note: null,
    createdAt: "2026-01-01T00:00:00.000Z",
  };
}

export function albumDetail(media: Media[]): AlbumDetail {
  return {
    ...album(),
    coverMedia: media[0] ?? null,
    mediaCount: media.length,
    media,
  };
}
