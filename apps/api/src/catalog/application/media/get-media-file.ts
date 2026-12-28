import { Injectable } from "@nestjs/common";

import {
  type MediaFileVariant,
  mediaFilenames,
} from "../../domain/entities/gallery.js";
import { MediaNotReadyError } from "../../domain/errors.js";
import { GetMedia } from "./get-media.js";

/** Names a derived media file after checking its catalog record. */
@Injectable()
export class GetMediaFile {
  constructor(private readonly getMedia: GetMedia) {}

  execute(mediaId: string, variant: MediaFileVariant): string {
    const media = this.getMedia.execute(mediaId);
    if (media.status !== "ready") {
      throw new MediaNotReadyError();
    }
    return mediaFilenames(media)[variant];
  }
}
