import type {
  MediaFile,
  MediaFileVariant,
  MediaRecord,
} from "../entities/gallery.js";

/** Storage port for derived media files. */
export abstract class MediaFileStorage {
  abstract getFile(
    media: MediaRecord,
    variant: MediaFileVariant,
  ): Promise<MediaFile>;
}
