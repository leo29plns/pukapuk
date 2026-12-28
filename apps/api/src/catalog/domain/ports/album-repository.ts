import type { SortOrder } from "@pukapuk/contract/catalog";

import type {
  AlbumOverview,
  AlbumRecord,
  NewAlbumRecord,
} from "../entities/gallery.js";

/** Persistence port for physical albums. */
export abstract class AlbumRepository {
  abstract listOverviews(): AlbumOverview[];
  abstract findAlbumById(albumId: string): AlbumRecord | null;
  abstract findAlbumBySourceDir(sourceDir: string): AlbumRecord | null;
  abstract create(album: NewAlbumRecord): void;
  abstract rename(albumId: string, title: string): void;
  abstract setSortOrder(albumId: string, sortOrder: SortOrder): void;
  abstract setNote(albumId: string, note: string | null): void;
  abstract setCoverMedia(albumId: string, mediaId: string | null): void;
  abstract setCoverMediaIfMissing(albumId: string, mediaId: string): void;
  abstract delete(albumId: string): void;
}
