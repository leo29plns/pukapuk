import { Injectable } from "@nestjs/common";

import { MediaNotFoundError } from "../../domain/errors.js";
import { LibraryStorage } from "../../domain/ports/library-storage.js";
import { MediaRepository } from "../../domain/ports/media-repository.js";
import { ProcessPendingMedia } from "../processing/process-pending-media.js";

/** Moves a medium to the trash; its files return if the record cannot be deleted. */
@Injectable()
export class DeleteMedia {
  constructor(
    private readonly media: MediaRepository,
    private readonly library: LibraryStorage,
    private readonly pending: ProcessPendingMedia,
  ) {}

  async execute(id: string): Promise<void> {
    const media = this.media.findMediaById(id);
    if (media === null) {
      throw new MediaNotFoundError();
    }
    const moves = await this.library.trashMedia(media);
    try {
      this.media.delete(id);
    } catch (error) {
      await this.library.restore(moves);
      throw error;
    }
    this.pending.cancel(id);
  }
}
