import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import type {
  MediaFile,
  MediaFileVariant,
} from "../domain/entities/gallery.js";
import { MediaFileStorage } from "../domain/ports/media-file-storage.js";
import { MediaRepository } from "../domain/ports/media-repository.js";

/** Resolves a derived media file after checking its catalog record. */
@Injectable()
export class GetMediaFile {
  constructor(
    private readonly media: MediaRepository,
    private readonly storage: MediaFileStorage,
  ) {}

  execute(
    mediaId: string,
    variant: MediaFileVariant,
    rangeHeader: string | undefined,
  ): Promise<MediaFile> {
    const media = this.media.findMediaById(mediaId);
    if (media === null) {
      throw new NotFoundException("Media not found");
    }
    if (media.status !== "ready") {
      throw new ConflictException("Media is not ready");
    }
    return this.storage.getFile(media, variant, rangeHeader);
  }
}
