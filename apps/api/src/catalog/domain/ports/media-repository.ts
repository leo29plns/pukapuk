import type {
  MediaRecord,
  NewMediaRecord,
  ProcessedMedia,
} from "../entities/gallery.js";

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
  abstract listProcessing(): MediaRecord[];
  abstract markProcessing(id: string): void;
  abstract markReady(id: string, processed: ProcessedMedia): void;
  abstract markFailed(id: string, error: string): void;
  abstract delete(id: string): void;
}
