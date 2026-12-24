export interface AlbumRecord {
  id: string;
  title: string;
  /** Folder name under the library; it never changes, even after a rename. */
  sourceDir: string;
  coverMediaId: string | null;
  createdAt: string;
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
  position: number;
  createdAt: string;
  status: MediaStatus;
  processingError: string | null;
}

/** Album with the data needed to render its card. */
export interface AlbumOverview {
  album: AlbumRecord;
  cover: MediaRecord | null;
  mediaCount: number;
}

export type NewAlbumRecord = Omit<AlbumRecord, "coverMediaId">;
export type NewMediaRecord = Omit<
  MediaRecord,
  "takenAt" | "status" | "processingError"
> & {
  takenAt: string;
  status?: MediaStatus;
  processingError?: string | null;
};

export interface ProcessingPaths {
  displayPath: string;
  thumbnailPath: string;
  workDir: string;
}

export interface ProcessedMedia {
  width: number;
  height: number;
  durationMs: number | null;
  takenAt: string;
}

export type MediaFileVariant = "file" | "thumbnail";

/** Name of a converted file, whose extension also gives its type. */
export function mediaFilename(
  { id, kind }: Pick<MediaRecord, "id" | "kind">,
  variant: MediaFileVariant,
): string {
  if (variant === "thumbnail") {
    return `${id}-thumbnail.webp`;
  }
  return `${id}.${kind === "photo" ? "webp" : "mp4"}`;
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
