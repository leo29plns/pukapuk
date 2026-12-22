import { stat } from "node:fs/promises";

import { Inject, Injectable, NotFoundException } from "@nestjs/common";

import { GALLERY_STORE, type GalleryStore } from "../library/gallery.store.js";
import { LibraryPaths } from "../library/library-paths.js";
import { type ByteRange, resolveRange } from "./range.js";

export type MediaFileVariant = "file" | "thumbnail";

export interface MediaFile {
  path: string;
  contentType: string;
  size: number;
  range: ByteRange | null;
}

@Injectable()
export class MediaFilesService {
  constructor(
    @Inject(GALLERY_STORE) private readonly store: GalleryStore,
    private readonly paths: LibraryPaths,
  ) {}

  async getFile(
    mediaId: string,
    variant: MediaFileVariant,
    rangeHeader: string | undefined,
  ): Promise<MediaFile> {
    const media = this.store.findMediaById(mediaId);
    if (media === null) {
      throw new NotFoundException("Media not found");
    }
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
