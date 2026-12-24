import { Injectable, Logger } from "@nestjs/common";

import { OriginalStorage } from "../domain/ports/original-storage.js";
import { ImportLibrary } from "./import-library.js";
import { ProcessPendingMedia } from "./process-pending-media.js";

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
    private readonly originals: OriginalStorage,
    private readonly pending: ProcessPendingMedia,
    private readonly importLibrary: ImportLibrary,
  ) {}

  async execute(): Promise<void> {
    await this.originals.removeStaleUploads(STALE_UPLOAD_MS);
    this.pending.resume();
    const report = await this.importLibrary.execute();
    this.logger.log(
      `Library ready: ${report.imported} imported, ${report.skipped} known, ${report.failed} failed`,
    );
  }
}
