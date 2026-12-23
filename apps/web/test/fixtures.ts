import type {
  AlbumDetail,
  AlbumSummary,
  Media,
  PhotoMedia,
  User,
  VideoMedia,
} from "@pukapuk/shared";

export const user: User = {
  id: "00000000-0000-4000-8000-000000000001",
  username: "alice",
  createdAt: "2026-01-01T00:00:00.000Z",
};

export function photo(id: string, width = 1200, height = 800): PhotoMedia {
  return {
    id,
    albumId: "00000000-0000-4000-8000-000000000010",
    kind: "photo",
    width,
    height,
    durationMs: null,
    takenAt: "2026-01-01T00:00:00.000Z",
    position: 0,
    isFavorite: false,
    status: "ready",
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
    slug: "ete",
    coverMedia: cover,
    mediaCount: 1,
    isVirtual: false,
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
