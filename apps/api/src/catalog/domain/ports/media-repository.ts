import type { MediaMetadata, SortOrder } from "@pukapuk/contract/catalog";

import type {
  MediaRecord,
  MediaStatus,
  NewMediaRecord,
  ProcessedMedia,
} from "../entities/gallery.js";

/** Persistence port for catalog media. */
export abstract class MediaRepository {
  /** @param sortOrder the oldest media come first by default. */
  abstract listMediaByAlbum(
    albumId: string,
    sortOrder?: SortOrder,
  ): MediaRecord[];
  /** Ready media whose original has never been read for its metadata. */
  abstract listMediaWithoutMetadata(): MediaRecord[];
  abstract setMetadata(id: string, metadata: MediaMetadata): void;
  abstract setCaption(id: string, caption: string | null): void;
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
