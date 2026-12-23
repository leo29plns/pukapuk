import type {
  MediaFile,
  MediaFileVariant,
  MediaRecord,
} from "../entities/gallery.js";

/** Storage port for derived media files and byte ranges. */
export abstract class MediaFileStorage {
  abstract getFile(
    media: MediaRecord,
    variant: MediaFileVariant,
    rangeHeader: string | undefined,
  ): Promise<MediaFile>;
}
