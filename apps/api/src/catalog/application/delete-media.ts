import { Injectable, NotFoundException } from "@nestjs/common";

import { MediaRepository } from "../domain/ports/media-repository.js";
import { MediaFileManager } from "./media-file-manager.js";

@Injectable()
export class DeleteMedia {
  constructor(
    private readonly media: MediaRepository,
    private readonly files: MediaFileManager,
  ) {}

  async execute(id: string): Promise<void> {
    const media = this.media.findMediaById(id);
    if (media === null) {
      throw new NotFoundException("Media not found");
    }
    const moves = await this.files.moveMediaToTrash(media);
    try {
      this.media.delete(id);
    } catch (error) {
      await this.files.restoreFromTrash(moves);
      throw error;
    }
  }
}
