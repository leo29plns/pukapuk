import { createHash, randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, readdir, rename, rm } from "node:fs/promises";
import { join } from "node:path";

import { Injectable, Logger } from "@nestjs/common";
import { mediaKind } from "../domain/media-kind.js";
import { AlbumRepository } from "../domain/ports/album-repository.js";
import { LibraryPaths } from "../domain/ports/library-paths.js";
import {
  PhotoMediaProcessor,
  VideoMediaProcessor,
} from "../domain/ports/media-processor.js";
import { MediaRepository } from "../domain/ports/media-repository.js";
import { ImportMedia, type ImportMediaResult } from "./import-media.js";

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
    private readonly photoProcessor: PhotoMediaProcessor,
    private readonly videoProcessor: VideoMediaProcessor,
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
          const result = await this.importFile(
            entry.name,
            file.name,
            existingAlbum?.id,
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
    const kind = mediaKind(filename);
    if (kind === null) {
      throw new Error("Unsupported media type");
    }
    const sourcePath = join(this.paths.libraryDir, directory, filename);
    const contentHash = await this.hashFile(sourcePath);
    if (
      existingAlbumId !== undefined &&
      this.media.findMediaByHash(existingAlbumId, contentHash) !== null
    ) {
      return "skipped";
    }

    const id = randomUUID();
    const displayPath = this.paths.displayFilename(id, kind);
    const thumbnailPath = this.paths.thumbnailFilename(id);
    const workDir = join(this.paths.derivedDir, `.${id}.tmp`);
    const temporaryDisplay = join(
      workDir,
      kind === "photo" ? "display.webp" : "display.mp4",
    );
    const temporaryThumbnail = join(workDir, "thumbnail.webp");
    let published = false;
    try {
      const processor =
        kind === "photo" ? this.photoProcessor : this.videoProcessor;
      const processed = await processor.process(sourcePath, {
        displayPath: temporaryDisplay,
        thumbnailPath: temporaryThumbnail,
        workDir,
      });
      await Promise.all([
        rename(temporaryDisplay, displayPath),
        rename(temporaryThumbnail, thumbnailPath),
      ]);
      published = true;
      const result = await (this.importMedia.execute(directory, {
        id,
        kind,
        contentHash,
        sourcePath: `${directory}/${filename}`,
        width: processed.width,
        height: processed.height,
        durationMs: processed.durationMs,
        takenAt: processed.takenAt,
        createdAt: new Date().toISOString(),
      }) as unknown as Promise<ImportMediaResult>);
      if (result === "skipped") {
        await Promise.all([
          rm(displayPath, { force: true }),
          rm(thumbnailPath, { force: true }),
        ]);
      }
      return result;
    } catch (error) {
      if (published) {
        await Promise.all([
          rm(displayPath, { force: true }),
          rm(thumbnailPath, { force: true }),
        ]);
      }
      throw error;
    } finally {
      await rm(workDir, { recursive: true, force: true });
    }
  }

  private async hashFile(path: string): Promise<string> {
    const hash = createHash("sha256");
    for await (const chunk of createReadStream(path)) {
      hash.update(chunk as Buffer);
    }
    return hash.digest("hex");
  }
}
