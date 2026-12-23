import { join } from "node:path";

import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from "@nestjs/common";

import type { MediaRecord } from "../domain/entities/gallery.js";
import { LibraryPaths } from "../domain/ports/library-paths.js";
import { MediaRepository } from "../domain/ports/media-repository.js";
import { CompleteMediaProcessing } from "./complete-media-processing.js";
import { MediaProcessingQueue } from "./media-processing-queue.js";
import { ProcessMedia } from "./process-media.js";

@Injectable()
export class ProcessUploadedMedia
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(ProcessUploadedMedia.name);

  constructor(
    private readonly media: MediaRepository,
    private readonly paths: LibraryPaths,
    private readonly processMedia: ProcessMedia,
    private readonly complete: CompleteMediaProcessing,
    private readonly queue: MediaProcessingQueue,
  ) {}

  onApplicationBootstrap(): void {
    for (const media of this.media.listProcessing()) {
      void this.execute(media.id);
    }
  }

  async onApplicationShutdown(): Promise<void> {
    await this.queue.idle();
  }

  async execute(id: string): Promise<void> {
    const media = this.media.findMediaById(id);
    if (media?.status !== "processing") {
      return;
    }
    await this.queue.run(() => this.process(media));
  }

  private async process(media: MediaRecord): Promise<void> {
    const current = this.media.findMediaById(media.id);
    if (current?.status !== "processing") {
      return;
    }
    const input = {
      id: current.id,
      kind: current.kind,
      sourcePath: join(this.paths.libraryDir, current.sourcePath),
    };
    try {
      const processed = await this.processMedia.execute(input);
      await (this.complete.execute(
        current.id,
        processed,
      ) as unknown as Promise<void>);
    } catch (error) {
      await this.processMedia.cleanup(input);
      const message = error instanceof Error ? error.message : "Unknown error";
      this.media.markFailed(current.id, message);
      this.logger.error(`Could not process media ${current.id}: ${message}`);
    }
  }
}
