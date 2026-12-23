import type { ByteRange } from "../range.js";

export interface AlbumRecord {
  id: string;
  title: string;
  slug: string;
  sourceDir: string;
  coverMediaId: string | null;
  createdAt: string;
}

export type MediaStatus = "processing" | "ready" | "failed";

export interface MediaRecord {
  id: string;
  albumId: string;
  kind: "photo" | "video";
  contentHash: string;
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

export interface MediaFile {
  path: string;
  contentType: string;
  size: number;
  range: ByteRange | null;
}
