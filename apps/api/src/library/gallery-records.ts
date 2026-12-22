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

export interface NewAlbumRecord {
  id: string;
  title: string;
  slug: string;
  sourceDir: string;
  createdAt: string;
}

export interface NewMediaRecord {
  id: string;
  albumId: string;
  kind: "photo" | "video";
  contentHash: string;
  sourcePath: string;
  width: number;
  height: number;
  durationMs: number | null;
  takenAt: string;
  position: number;
  createdAt: string;
}
