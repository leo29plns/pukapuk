import { createHash, randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, readdir, rename, rm } from "node:fs/promises";
import { join } from "node:path";

import { Inject, Injectable, Logger } from "@nestjs/common";
import { GALLERY_STORE, type GalleryStore } from "./gallery.store.js";
import type { AlbumRecord } from "./gallery-records.js";
import { LibraryPaths } from "./library-paths.js";
import {
  type MediaProcessor,
  PHOTO_MEDIA_PROCESSOR,
  VIDEO_MEDIA_PROCESSOR,
} from "./media-processor.js";
import { mediaKind } from "./media-types.js";
import { uniqueSlug } from "./slug.js";

export interface ImportReport {
  imported: number;
  skipped: number;
  failed: number;
}

@Injectable()
export class LibraryService {
  private readonly logger = new Logger(LibraryService.name);

  constructor(
    @Inject(GALLERY_STORE) private readonly store: GalleryStore,
    private readonly paths: LibraryPaths,
    @Inject(PHOTO_MEDIA_PROCESSOR)
    private readonly photoProcessor: MediaProcessor,
    @Inject(VIDEO_MEDIA_PROCESSOR)
    private readonly videoProcessor: MediaProcessor,
  ) {}

  async importLibrary(): Promise<ImportReport> {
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
      const album = this.albumForDirectory(entry.name);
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
          const result = await this.importFile(album, entry.name, file.name);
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

  private albumForDirectory(directory: string): AlbumRecord {
    const existing = this.store.findAlbumBySourceDir(directory);
    if (existing !== null) {
      return existing;
    }

    const album: AlbumRecord = {
      id: randomUUID(),
      title: directory.trim().slice(0, 200) || "album",
      slug: uniqueSlug(
        directory,
        this.store.listAlbums().map((item) => item.slug),
      ),
      sourceDir: directory,
      coverMediaId: null,
      createdAt: new Date().toISOString(),
    };
    this.store.createAlbum(album);
    return album;
  }

  private async importFile(
    album: AlbumRecord,
    directory: string,
    filename: string,
  ): Promise<"imported" | "skipped"> {
    const kind = mediaKind(filename);
    if (kind === null) {
      throw new Error("Unsupported media type");
    }
    const sourcePath = join(this.paths.libraryDir, directory, filename);
    const contentHash = await this.hashFile(sourcePath);
    if (this.store.findMediaByHash(album.id, contentHash) !== null) {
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
      const paths = {
        displayPath: temporaryDisplay,
        thumbnailPath: temporaryThumbnail,
        workDir,
      };
      const processor =
        kind === "photo" ? this.photoProcessor : this.videoProcessor;
      const processed = await processor.process(sourcePath, paths);
      await Promise.all([
        rename(temporaryDisplay, displayPath),
        rename(temporaryThumbnail, thumbnailPath),
      ]);
      published = true;
      this.store.createMedia({
        id,
        albumId: album.id,
        kind,
        contentHash,
        sourcePath: `${directory}/${filename}`,
        width: processed.width,
        height: processed.height,
        durationMs: processed.durationMs,
        takenAt: processed.takenAt,
        position: this.store.nextPosition(album.id),
        createdAt: new Date().toISOString(),
      });
      this.store.setCoverMediaIfMissing(album.id, id);
      return "imported";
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
