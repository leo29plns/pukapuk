import { Injectable } from "@nestjs/common";
import { Transactional } from "@nestjs-cls/transactional";

import type { ProcessedMedia } from "../domain/entities/gallery.js";
import { MediaRepository } from "../domain/ports/media-repository.js";

@Injectable()
export class CompleteMediaProcessing {
  constructor(private readonly media: MediaRepository) {}

  @Transactional()
  execute(id: string, processed: ProcessedMedia): void {
    this.media.markReady(id, processed);
  }
}
