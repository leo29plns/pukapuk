import { Injectable, NotFoundException } from "@nestjs/common";
import type { Media } from "@pukapuk/shared";

import { toMedia } from "../domain/entities/media.js";
import { MediaRepository } from "../domain/ports/media-repository.js";

/** Gets one catalog medium with its per-user favorite flag. */
@Injectable()
export class GetMedia {
  constructor(private readonly media: MediaRepository) {}

  execute(id: string, favoriteIds: Set<string>): Media {
    const media = this.media.findMediaById(id);
    if (media === null) {
      throw new NotFoundException("Media not found");
    }
    return toMedia(media, favoriteIds.has(id));
  }
}
