import { randomUUID } from "node:crypto";

import { Injectable, Logger } from "@nestjs/common";

import { errorMessage } from "../../../kernel/error-message.js";
import { mediaKind } from "../../domain/media-kind.js";
import { AlbumRepository } from "../../domain/ports/album-repository.js";
import { LibraryStorage } from "../../domain/ports/library-storage.js";
import { MediaRepository } from "../../domain/ports/media-repository.js";
import { WorkFiles } from "../../domain/ports/work-files.js";
import { RegisterMedia } from "../media/register-media.js";
import { MediaProcessingQueue } from "../processing/media-processing-queue.js";
import { ProcessMedia } from "../processing/process-media.js";

interface ImportReport {
  imported: number;
  skipped: number;
  failed: number;
}

const inOrder = (names: readonly string[]): string[] =>
  [...names].sort((left, right) => left.localeCompare(right));

/** Turns every library folder into an album, without touching what already exists. */
@Injectable()
export class ImportLibrary {
  private readonly logger = new Logger(ImportLibrary.name);

  constructor(
    private readonly albums: AlbumRepository,
    private readonly media: MediaRepository,
    private readonly library: LibraryStorage,
    private readonly workFiles: WorkFiles,
    private readonly processMedia: ProcessMedia,
    private readonly queue: MediaProcessingQueue,
    private readonly registerMedia: RegisterMedia,
  ) {}

  async execute(): Promise<ImportReport> {
    const report: ImportReport = { imported: 0, skipped: 0, failed: 0 };
    for (const directory of inOrder(await this.library.listAlbums())) {
      await this.importDirectory(directory, report);
    }
    return report;
  }

  private async importDirectory(
    directory: string,
    report: ImportReport,
  ): Promise<void> {
    const album = this.albums.findAlbumBySourceDir(directory);
    // Originals never change, so a known path avoids hashing the whole library
    // at every startup.
    const known = new Set(
      album === null
        ? []
        : this.media.listMediaByAlbum(album.id).map((item) => item.sourcePath),
    );
    for (const name of inOrder(await this.library.listFiles(directory))) {
      if (this.queue.stopped) {
        return;
      }
      if (mediaKind(name) === null) {
        continue;
      }
      const sourcePath = `${directory}/${name}`;
      if (known.has(sourcePath)) {
        report.skipped += 1;
        continue;
      }
      try {
        const created = await this.queue.run((signal) =>
          this.library.useOriginal(
            sourcePath,
            (path) => this.importFile(directory, sourcePath, path, signal),
            signal,
          ),
        );
        report[created ? "imported" : "skipped"] += 1;
      } catch (error) {
        if (this.queue.stopped) {
          return;
        }
        report.failed += 1;
        this.logger.error(
          `Could not import ${sourcePath}: ${errorMessage(error)}`,
        );
      }
    }
  }

  private async importFile(
    directory: string,
    sourcePath: string,
    path: string,
    signal: AbortSignal,
  ): Promise<boolean> {
    const { kind } = await this.workFiles.inspect(path);
    const contentHash = await this.workFiles.hash(path);
    const album = this.albums.findAlbumBySourceDir(directory);
    if (
      album !== null &&
      this.media.findMediaByHash(album.id, contentHash) !== null
    ) {
      return false;
    }

    const input = { id: randomUUID(), kind, sourcePath };
    const processed = await this.processMedia.convert(input, path, signal);
    let created = false;
    try {
      ({ created } = await this.registerMedia.execute(directory, {
        ...input,
        ...processed,
        contentHash,
        createdAt: new Date().toISOString(),
      }));
    } finally {
      if (!created) {
        await this.processMedia.cleanup(input);
      }
    }
    return created;
  }
}
