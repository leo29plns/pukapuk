import { stat } from "node:fs/promises";

import { Injectable, NotFoundException } from "@nestjs/common";

import type {
  MediaFile,
  MediaFileVariant,
  MediaRecord,
} from "../domain/entities/gallery.js";
import { LibraryPaths } from "../domain/ports/library-paths.js";
import { MediaFileStorage } from "../domain/ports/media-file-storage.js";
import { resolveRange } from "../domain/range.js";

@Injectable()
export class LocalMediaFileStorage extends MediaFileStorage {
  constructor(private readonly paths: LibraryPaths) {
    super();
  }

  async getFile(
    media: MediaRecord,
    variant: MediaFileVariant,
    rangeHeader: string | undefined,
  ): Promise<MediaFile> {
    const path =
      variant === "thumbnail"
        ? this.paths.thumbnailFilename(media.id)
        : this.paths.displayFilename(media.id, media.kind);
    let size: number;
    try {
      const details = await stat(path);
      if (!details.isFile()) {
        throw new NotFoundException("Media file not found");
      }
      size = details.size;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new NotFoundException("Media file not found", { cause: error });
    }

    return {
      path,
      contentType:
        variant === "thumbnail" || media.kind === "photo"
          ? "image/webp"
          : "video/mp4",
      size,
      range: resolveRange(rangeHeader, size),
    };
  }
}
