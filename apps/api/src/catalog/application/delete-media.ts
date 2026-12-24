import { Injectable } from "@nestjs/common";

import { MediaNotFoundError } from "../domain/errors.js";
import { MediaRepository } from "../domain/ports/media-repository.js";
import { OriginalStorage } from "../domain/ports/original-storage.js";

/** Moves a medium to the trash; its files return if the record cannot be deleted. */
@Injectable()
export class DeleteMedia {
  constructor(
    private readonly media: MediaRepository,
    private readonly originals: OriginalStorage,
  ) {}

  async execute(id: string): Promise<void> {
    const media = this.media.findMediaById(id);
    if (media === null) {
      throw new MediaNotFoundError();
    }
    const moves = await this.originals.trashMedia(media);
    try {
      this.media.delete(id);
    } catch (error) {
      await this.originals.restore(moves);
      throw error;
    }
  }
}
