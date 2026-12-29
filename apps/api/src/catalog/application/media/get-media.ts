import { Injectable } from "@nestjs/common";

import type { MediaRecord } from "../../domain/entities/gallery.js";
import { MediaNotFoundError } from "../../domain/errors.js";
import { MediaRepository } from "../../domain/ports/media-repository.js";

/** Gets one catalog medium. */
@Injectable()
export class GetMedia {
  constructor(private readonly media: MediaRepository) {}

  execute(id: string): MediaRecord {
    const media = this.media.findMediaById(id);
    if (media === null) {
      throw new MediaNotFoundError();
    }
    return media;
  }
}
