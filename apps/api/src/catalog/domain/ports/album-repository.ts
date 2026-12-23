import type { AlbumRecord, NewAlbumRecord } from "../entities/gallery.js";

/** Persistence port for physical albums. */
export abstract class AlbumRepository {
  abstract listAlbums(): AlbumRecord[];
  abstract findAlbumBySlug(slug: string): AlbumRecord | null;
  abstract findAlbumBySourceDir(sourceDir: string): AlbumRecord | null;
  abstract create(album: NewAlbumRecord): void;
  abstract setCoverMediaIfMissing(albumId: string, mediaId: string): void;
}
