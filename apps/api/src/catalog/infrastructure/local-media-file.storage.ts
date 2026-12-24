import { stat } from "node:fs/promises";

import { Injectable } from "@nestjs/common";

import type {
  MediaFile,
  MediaFileVariant,
  MediaRecord,
} from "../domain/entities/gallery.js";
import { MediaNotFoundError } from "../domain/errors.js";
import { LibraryPaths } from "../domain/ports/library-paths.js";
import { MediaFileStorage } from "../domain/ports/media-file-storage.js";

@Injectable()
export class LocalMediaFileStorage extends MediaFileStorage {
  constructor(private readonly paths: LibraryPaths) {
    super();
  }

  async getFile(
    media: MediaRecord,
    variant: MediaFileVariant,
  ): Promise<MediaFile> {
    const isThumbnail = variant === "thumbnail";
    const path = isThumbnail
      ? this.paths.thumbnailFilename(media.id)
      : this.paths.displayFilename(media.id, media.kind);
    try {
      const { size, mtimeMs } = await stat(path);
      return {
        path,
        size,
        version: `${size.toString(36)}-${Math.trunc(mtimeMs).toString(36)}`,
        contentType:
          isThumbnail || media.kind === "photo" ? "image/webp" : "video/mp4",
      };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        throw new MediaNotFoundError();
      }
      throw error;
    }
  }
}
