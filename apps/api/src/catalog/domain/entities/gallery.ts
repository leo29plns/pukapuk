import type { MediaMetadata, SortOrder } from "@pukapuk/contract/catalog";

export interface AlbumRecord {
  id: string;
  title: string;
  /** Folder name under the library; it never changes, even after a rename. */
  sourceDir: string;
  coverMediaId: string | null;
  createdAt: string;
  sortOrder: SortOrder;
  note: string | null;
}

export type MediaKind = "photo" | "video";
export type MediaStatus = "processing" | "ready" | "failed";

export interface MediaRecord {
  id: string;
  albumId: string;
  kind: MediaKind;
  contentHash: string;
  /** Path of the original, relative to the library root. */
  sourcePath: string;
  width: number;
  height: number;
  durationMs: number | null;
  takenAt: string | null;
  /** Null until the original has been read. */
  metadata: MediaMetadata | null;
  position: number;
  createdAt: string;
  status: MediaStatus;
  processingError: string | null;
  caption: string | null;
}

/** Album with the data needed to render its card. */
export interface AlbumOverview {
  album: AlbumRecord;
  cover: MediaRecord | null;
  mediaCount: number;
}

export type NewAlbumRecord = Omit<
  AlbumRecord,
  "coverMediaId" | "sortOrder" | "note"
>;
export type NewMediaRecord = Omit<
  MediaRecord,
  "takenAt" | "metadata" | "status" | "processingError" | "caption"
> & {
  takenAt: string;
  metadata?: MediaMetadata | null;
  status?: MediaStatus;
  processingError?: string | null;
};

export interface ProcessingPaths {
  displayPath: string;
  thumbnailPath: string;
  /** Free space for intermediate files. */
  workDir: string;
}

export interface ProcessedMedia {
  width: number;
  height: number;
  durationMs: number | null;
  takenAt: string;
  metadata: MediaMetadata;
}

export type MediaFileVariant = "file" | "thumbnail";

/** Names of the converted files, whose extensions also give their types. */
export function mediaFilenames({
  id,
  kind,
}: Pick<MediaRecord, "id" | "kind">): Record<MediaFileVariant, string> {
  return {
    file: `${id}.${kind === "photo" ? "webp" : "mp4"}`,
    thumbnail: `${id}-thumbnail.webp`,
  };
}

/** Where the originals are, in the data volume as in a bucket. */
export const LIBRARY_PREFIX = "library/";

export function originalKey({
  sourcePath,
}: Pick<MediaRecord, "sourcePath">): string {
  return `${LIBRARY_PREFIX}${sourcePath}`;
}

/** Uses the chosen cover, or the first ready medium when none is usable. */
export function selectCover(
  album: AlbumRecord,
  media: readonly MediaRecord[],
): MediaRecord | null {
  const ready = media.filter((item) => item.status === "ready");
  return (
    ready.find((item) => item.id === album.coverMediaId) ?? ready[0] ?? null
  );
}
