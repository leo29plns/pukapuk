import { Injectable, Logger } from "@nestjs/common";

import { errorMessage } from "../../../kernel/error-message.js";
import { MediaRepository } from "../../domain/ports/media-repository.js";
import { CompleteMediaProcessing } from "./complete-media-processing.js";
import { MediaProcessingQueue } from "./media-processing-queue.js";
import { ProcessMedia } from "./process-media.js";

/** Converts uploaded media in the background and records the outcome. */
@Injectable()
export class ProcessPendingMedia {
  private readonly logger = new Logger(ProcessPendingMedia.name);
  private current: { id: string; controller: AbortController } | undefined;

  constructor(
    private readonly media: MediaRepository,
    private readonly processMedia: ProcessMedia,
    private readonly complete: CompleteMediaProcessing,
    private readonly queue: MediaProcessingQueue,
  ) {}

  /** Schedules conversions interrupted by the previous shutdown. */
  resume(): void {
    for (const media of this.media.listMediaByStatus("processing")) {
      this.schedule(media.id);
    }
  }

  /** Marks a medium as processing, then converts it in the background. */
  submit(id: string): void {
    this.media.markProcessing(id);
    this.schedule(id);
  }

  /** Interrupts the conversion of a medium that was just deleted. */
  cancel(id: string): void {
    if (this.current?.id === id) {
      this.current.controller.abort();
    }
  }

  private schedule(id: string): void {
    this.queue
      .run((signal) => this.process(id, signal))
      .catch((error: unknown) => {
        // An interrupted medium stays "processing" and resumes at next startup.
        if (!this.queue.stopped) {
          this.logger.error(`Could not record the outcome of ${id}`, error);
        }
      });
  }

  private async process(id: string, signal: AbortSignal): Promise<void> {
    const media = this.media.findMediaById(id);
    if (media?.status !== "processing") {
      return;
    }
    const controller = new AbortController();
    this.current = { id, controller };
    try {
      const processed = await this.processMedia.execute(
        media,
        AbortSignal.any([signal, controller.signal]),
      );
      if (!(await this.complete.execute(id, processed))) {
        // The medium was deleted while it was being converted.
        await this.processMedia.cleanup(media);
      }
    } catch (error) {
      if (signal.aborted) {
        throw error;
      }
      if (controller.signal.aborted) {
        await this.processMedia.cleanup(media);
        return;
      }
      const message = errorMessage(error);
      this.media.markFailed(id, message);
      this.logger.error(`Could not process media ${id}: ${message}`);
    } finally {
      this.current = undefined;
    }
  }
}
