import type { MediaRecord, NewMediaRecord } from "../entities/gallery.js";

/** Persistence port for catalog media. */
export abstract class MediaRepository {
  abstract listMedia(): MediaRecord[];
  abstract listMediaByAlbum(albumId: string): MediaRecord[];
  abstract findMediaById(id: string): MediaRecord | null;
  abstract findMediaByHash(
    albumId: string,
    contentHash: string,
  ): MediaRecord | null;
  abstract create(media: NewMediaRecord): void;
  abstract nextPosition(albumId: string): number;
}
