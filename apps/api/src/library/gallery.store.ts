import type {
  AlbumRecord,
  MediaRecord,
  NewAlbumRecord,
  NewMediaRecord,
} from "./gallery-records.js";

export const GALLERY_STORE = Symbol("GALLERY_STORE");

export interface GalleryStore {
  listAlbums(): AlbumRecord[];
  findAlbumBySlug(slug: string): AlbumRecord | null;
  findAlbumBySourceDir(sourceDir: string): AlbumRecord | null;
  createAlbum(album: NewAlbumRecord): void;
  setCoverMediaIfMissing(albumId: string, mediaId: string): void;
  listMedia(): MediaRecord[];
  listMediaByAlbum(albumId: string): MediaRecord[];
  listFavoriteMedia(userId: string): MediaRecord[];
  findMediaById(id: string): MediaRecord | null;
  findMediaByHash(albumId: string, contentHash: string): MediaRecord | null;
  createMedia(media: NewMediaRecord): void;
  nextPosition(albumId: string): number;
  listFavoriteIds(userId: string): Set<string>;
  setFavorite(userId: string, mediaId: string, favorite: boolean): void;
}
