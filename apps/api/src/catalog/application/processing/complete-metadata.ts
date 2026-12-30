import { Injectable, Logger } from "@nestjs/common";

import { errorMessage } from "../../../kernel/error-message.js";
import { MediaRepository } from "../../domain/ports/media-repository.js";
import { MediaProcessingQueue } from "./media-processing-queue.js";
import { ProcessMedia } from "./process-media.js";

/**
 * Reads the metadata of the media converted before they were recorded. Nothing
 * is converted again.
 */
@Injectable()
export class CompleteMetadata {
  private readonly logger = new Logger(CompleteMetadata.name);

  constructor(
    private readonly media: MediaRepository,
    private readonly processMedia: ProcessMedia,
    private readonly queue: MediaProcessingQueue,
  ) {}

  async execute(): Promise<void> {
    const pending = this.media.listMediaWithoutMetadata();
    let completed = 0;
    for (const media of pending) {
      try {
        await this.queue.run(async (signal) => {
          this.media.setMetadata(
            media.id,
            await this.processMedia.readMetadata(media, signal),
          );
        });
        completed += 1;
      } catch (error) {
        if (this.queue.stopped) {
          return;
        }
        this.logger.error(
          `Could not read the metadata of ${media.sourcePath}: ${errorMessage(error)}`,
        );
      }
    }
    if (pending.length > 0) {
      this.logger.log(`Metadata read: ${completed} of ${pending.length}`);
    }
  }
}
