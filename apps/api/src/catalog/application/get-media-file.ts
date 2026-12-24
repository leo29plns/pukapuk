import { Injectable } from "@nestjs/common";

import type {
  MediaFile,
  MediaFileVariant,
} from "../domain/entities/gallery.js";
import { MediaNotReadyError } from "../domain/errors.js";
import { MediaFileStorage } from "../domain/ports/media-file-storage.js";
import { GetMedia } from "./get-media.js";

/** Resolves a derived media file after checking its catalog record. */
@Injectable()
export class GetMediaFile {
  constructor(
    private readonly getMedia: GetMedia,
    private readonly storage: MediaFileStorage,
  ) {}

  async execute(
    mediaId: string,
    variant: MediaFileVariant,
  ): Promise<MediaFile> {
    const media = this.getMedia.execute(mediaId);
    if (media.status !== "ready") {
      throw new MediaNotReadyError();
    }
    return this.storage.getFile(media, variant);
  }
}
