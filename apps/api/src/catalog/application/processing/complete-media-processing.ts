import { Injectable } from "@nestjs/common";
import { Transactional } from "@nestjs-cls/transactional";

import type { ProcessedMedia } from "../../domain/entities/gallery.js";
import { AlbumRepository } from "../../domain/ports/album-repository.js";
import { MediaRepository } from "../../domain/ports/media-repository.js";

/** Publishes a converted medium. */
@Injectable()
export class CompleteMediaProcessing {
  constructor(
    private readonly albums: AlbumRepository,
    private readonly media: MediaRepository,
  ) {}

  /** Resolves to false when the medium no longer exists. */
  @Transactional()
  execute(id: string, processed: ProcessedMedia): Promise<boolean> {
    const media = this.media.findMediaById(id);
    if (media === null) {
      return Promise.resolve(false);
    }
    this.media.markReady(id, processed);
    this.albums.setCoverMediaIfMissing(media.albumId, id);
    return Promise.resolve(true);
  }
}
