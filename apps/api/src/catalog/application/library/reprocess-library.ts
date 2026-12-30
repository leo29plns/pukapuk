import { Injectable, Logger } from "@nestjs/common";

import { errorMessage } from "../../../kernel/error-message.js";
import { MediaRepository } from "../../domain/ports/media-repository.js";
import { CompleteMediaProcessing } from "../processing/complete-media-processing.js";
import { MediaProcessingQueue } from "../processing/media-processing-queue.js";
import { ProcessMedia } from "../processing/process-media.js";

interface ReprocessReport {
  processed: number;
  failed: number;
}

/**
 * Regenerates web versions, dimensions and capture dates from the originals.
 * Media stay readable meanwhile, and keep their previous version on failure.
 */
@Injectable()
export class ReprocessLibrary {
  private readonly logger = new Logger(ReprocessLibrary.name);

  constructor(
    private readonly media: MediaRepository,
    private readonly processMedia: ProcessMedia,
    private readonly complete: CompleteMediaProcessing,
    private readonly queue: MediaProcessingQueue,
  ) {}

  async execute(): Promise<ReprocessReport> {
    const report: ReprocessReport = { processed: 0, failed: 0 };
    for (const media of this.media.listMediaByStatus("ready")) {
      try {
        await this.queue.run(async (signal) => {
          const processed = await this.processMedia.execute(media, signal);
          await this.complete.execute(media.id, processed);
        });
        report.processed += 1;
      } catch (error) {
        report.failed += 1;
        this.logger.error(
          `Could not reprocess ${media.sourcePath}: ${errorMessage(error)}`,
        );
      }
    }
    return report;
  }
}
