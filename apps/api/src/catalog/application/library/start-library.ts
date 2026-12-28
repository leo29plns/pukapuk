import { Injectable, Logger } from "@nestjs/common";

import { WorkFiles } from "../../domain/ports/work-files.js";
import { CompleteMetadata } from "../processing/complete-metadata.js";
import { ProcessPendingMedia } from "../processing/process-pending-media.js";
import { ImportLibrary } from "./import-library.js";

const STALE_UPLOAD_MS = 24 * 60 * 60 * 1000;

/**
 * Background work of the server. It is started explicitly rather than by a
 * lifecycle hook, so that a CLI command never converts the same media as the
 * running server.
 */
@Injectable()
export class StartLibrary {
  private readonly logger = new Logger(StartLibrary.name);

  constructor(
    private readonly workFiles: WorkFiles,
    private readonly pending: ProcessPendingMedia,
    private readonly importLibrary: ImportLibrary,
    private readonly completeMetadata: CompleteMetadata,
  ) {}

  async execute(): Promise<void> {
    await this.workFiles.removeStaleUploads(STALE_UPLOAD_MS);
    this.pending.resume();
    const report = await this.importLibrary.execute();
    this.logger.log(
      `Library ready: ${report.imported} imported, ${report.skipped} known, ${report.failed} failed`,
    );
    await this.completeMetadata.execute();
  }
}
