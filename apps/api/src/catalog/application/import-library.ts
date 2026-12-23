import { randomUUID } from "node:crypto";
import { mkdir, readdir } from "node:fs/promises";
import { join } from "node:path";

import { Injectable, Logger } from "@nestjs/common";
import { mediaKind } from "../domain/media-kind.js";
import { AlbumRepository } from "../domain/ports/album-repository.js";
import { LibraryPaths } from "../domain/ports/library-paths.js";
import { MediaRepository } from "../domain/ports/media-repository.js";
import { MediaUploadStorage } from "../domain/ports/media-upload-storage.js";
import { ImportMedia, type ImportMediaResult } from "./import-media.js";
import { MediaProcessingQueue } from "./media-processing-queue.js";
import { ProcessMedia } from "./process-media.js";

export interface ImportReport {
  imported: number;
  skipped: number;
  failed: number;
}

/** Processes files asynchronously before delegating each database commit. */
@Injectable()
export class ImportLibrary {
  private readonly logger = new Logger(ImportLibrary.name);

  constructor(
    private readonly albums: AlbumRepository,
    private readonly media: MediaRepository,
    private readonly paths: LibraryPaths,
    private readonly uploads: MediaUploadStorage,
    private readonly processMedia: ProcessMedia,
    private readonly queue: MediaProcessingQueue,
    private readonly importMedia: ImportMedia,
  ) {}

  async execute(): Promise<ImportReport> {
    const report: ImportReport = { imported: 0, skipped: 0, failed: 0 };
    await mkdir(this.paths.libraryDir, { recursive: true });
    await mkdir(this.paths.derivedDir, { recursive: true });
    const entries = await readdir(this.paths.libraryDir, {
      withFileTypes: true,
    });

    for (const entry of entries.sort((left, right) =>
      left.name.localeCompare(right.name),
    )) {
      if (!entry.isDirectory()) {
        continue;
      }
      const existingAlbum = this.albums.findAlbumBySourceDir(entry.name);
      const files = await readdir(join(this.paths.libraryDir, entry.name), {
        withFileTypes: true,
      });
      for (const file of files.sort((left, right) =>
        left.name.localeCompare(right.name),
      )) {
        if (!file.isFile() || mediaKind(file.name) === null) {
          continue;
        }
        try {
          const result = await this.queue.run(() =>
            this.importFile(entry.name, file.name, existingAlbum?.id),
          );
          report[result] += 1;
        } catch (error) {
          report.failed += 1;
          this.logger.error(
            `Could not import ${entry.name}/${file.name}: ${error instanceof Error ? error.message : "Unknown error"}`,
          );
        }
      }
    }
    return report;
  }

  private async importFile(
    directory: string,
    filename: string,
    existingAlbumId: string | undefined,
  ): Promise<ImportMediaResult> {
    const sourcePath = join(this.paths.libraryDir, directory, filename);
    const detected = await this.uploads.inspect(sourcePath);
    const contentHash = await this.uploads.hash(sourcePath);
    if (
      existingAlbumId !== undefined &&
      this.media.findMediaByHash(existingAlbumId, contentHash) !== null
    ) {
      return "skipped";
    }

    const id = randomUUID();
    const input = { id, kind: detected.kind, sourcePath };
    const processed = await this.processMedia.execute(input);
    try {
      const result = (await this.importMedia.execute(directory, {
        id,
        kind: detected.kind,
        contentHash,
        sourcePath: `${directory}/${filename}`,
        width: processed.width,
        height: processed.height,
        durationMs: processed.durationMs,
        takenAt: processed.takenAt,
        createdAt: new Date().toISOString(),
      })) as ImportMediaResult;
      if (result === "skipped") {
        await this.processMedia.cleanup(input);
      }
      return result;
    } catch (error) {
      await this.processMedia.cleanup(input);
      throw error;
    }
  }
}
