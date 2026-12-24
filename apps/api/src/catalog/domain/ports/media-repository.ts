import type {
  MediaRecord,
  MediaStatus,
  NewMediaRecord,
  ProcessedMedia,
} from "../entities/gallery.js";

/** Persistence port for catalog media. */
export abstract class MediaRepository {
  abstract listMediaByAlbum(albumId: string): MediaRecord[];
  abstract listMediaByStatus(status: MediaStatus): MediaRecord[];
  /** Keeps the order of the given identifiers and ignores unknown ones. */
  abstract listMediaByIds(ids: readonly string[]): MediaRecord[];
  abstract findMediaById(id: string): MediaRecord | null;
  abstract findMediaByHash(
    albumId: string,
    contentHash: string,
  ): MediaRecord | null;
  abstract create(media: NewMediaRecord): void;
  abstract nextPosition(albumId: string): number;
  abstract markProcessing(id: string): void;
  abstract markReady(id: string, processed: ProcessedMedia): void;
  abstract markFailed(id: string, error: string): void;
  abstract delete(id: string): void;
}
