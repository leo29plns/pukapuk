import type { ByteRange } from "../range.js";

export interface AlbumRecord {
  id: string;
  title: string;
  slug: string;
  sourceDir: string;
  coverMediaId: string | null;
  createdAt: string;
}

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
}

export type NewAlbumRecord = Omit<AlbumRecord, "coverMediaId">;
export type NewMediaRecord = Omit<MediaRecord, "takenAt"> & {
  takenAt: string;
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
