import { randomUUID } from "node:crypto";
import type { Dirent } from "node:fs";
import { mkdir, readdir } from "node:fs/promises";
import { join } from "node:path";

import { Injectable, Logger } from "@nestjs/common";

import { mediaKind } from "../domain/media-kind.js";
import { AlbumRepository } from "../domain/ports/album-repository.js";
import { LibraryPaths } from "../domain/ports/library-paths.js";
import { MediaRepository } from "../domain/ports/media-repository.js";
import { OriginalStorage } from "../domain/ports/original-storage.js";
import { MediaProcessingQueue } from "./media-processing-queue.js";
import { ProcessMedia } from "./process-media.js";
import { RegisterMedia } from "./register-media.js";

export interface ImportReport {
  imported: number;
  skipped: number;
  failed: number;
}

/** Turns every library folder into an album, without touching what already exists. */
@Injectable()
export class ImportLibrary {
  private readonly logger = new Logger(ImportLibrary.name);

  constructor(
    private readonly albums: AlbumRepository,
    private readonly media: MediaRepository,
    private readonly paths: LibraryPaths,
    private readonly originals: OriginalStorage,
    private readonly processMedia: ProcessMedia,
    private readonly queue: MediaProcessingQueue,
    private readonly registerMedia: RegisterMedia,
  ) {}

  async execute(): Promise<ImportReport> {
    const report: ImportReport = { imported: 0, skipped: 0, failed: 0 };
    await mkdir(this.paths.libraryDir, { recursive: true });
    for (const entry of await this.list(this.paths.libraryDir)) {
      if (entry.isDirectory()) {
        await this.importDirectory(entry.name, report);
      }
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
    for (const file of await this.list(
      join(this.paths.libraryDir, directory),
    )) {
      if (this.queue.stopped) {
        return;
      }
      if (!file.isFile() || mediaKind(file.name) === null) {
        continue;
      }
      const sourcePath = `${directory}/${file.name}`;
      if (known.has(sourcePath)) {
        report.skipped += 1;
        continue;
      }
      try {
        const created = await this.queue.run((signal) =>
          this.importFile(directory, sourcePath, signal),
        );
        report[created ? "imported" : "skipped"] += 1;
      } catch (error) {
        if (this.queue.stopped) {
          return;
        }
        report.failed += 1;
        this.logger.error(
          `Could not import ${sourcePath}: ${error instanceof Error ? error.message : "Unknown error"}`,
        );
      }
    }
  }

  private async importFile(
    directory: string,
    sourcePath: string,
    signal: AbortSignal,
  ): Promise<boolean> {
    const path = join(this.paths.libraryDir, sourcePath);
    const { kind } = await this.originals.inspect(path);
    const contentHash = await this.originals.hash(path);
    const album = this.albums.findAlbumBySourceDir(directory);
    if (
      album !== null &&
      this.media.findMediaByHash(album.id, contentHash) !== null
    ) {
      return false;
    }

    const input = { id: randomUUID(), kind, sourcePath };
    const processed = await this.processMedia.execute(input, signal);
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

  private async list(directory: string): Promise<Dirent[]> {
    const entries = await readdir(directory, { withFileTypes: true });
    return entries.sort((left, right) => left.name.localeCompare(right.name));
  }
}
