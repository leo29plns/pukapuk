import { mkdir, rename, rm } from "node:fs/promises";
import { join } from "node:path";

import { Injectable } from "@nestjs/common";

import type {
  MediaRecord,
  ProcessedMedia,
} from "../domain/entities/gallery.js";
import { LibraryPaths } from "../domain/ports/library-paths.js";
import {
  PhotoMediaProcessor,
  VideoMediaProcessor,
} from "../domain/ports/media-processor.js";

interface ProcessMediaInput {
  id: string;
  kind: MediaRecord["kind"];
  sourcePath: string;
}

@Injectable()
export class ProcessMedia {
  constructor(
    private readonly paths: LibraryPaths,
    private readonly photoProcessor: PhotoMediaProcessor,
    private readonly videoProcessor: VideoMediaProcessor,
  ) {}

  async execute(input: ProcessMediaInput): Promise<ProcessedMedia> {
    const workDir = join(this.paths.derivedDir, `.${input.id}.tmp`);
    const temporaryDisplay = join(
      workDir,
      input.kind === "photo" ? "display.webp" : "display.mp4",
    );
    const temporaryThumbnail = join(workDir, "thumbnail.webp");
    const displayPath = this.paths.displayFilename(input.id, input.kind);
    const thumbnailPath = this.paths.thumbnailFilename(input.id);
    try {
      await mkdir(workDir, { recursive: true });
      const processor =
        input.kind === "photo" ? this.photoProcessor : this.videoProcessor;
      const processed = await processor.process(input.sourcePath, {
        displayPath: temporaryDisplay,
        thumbnailPath: temporaryThumbnail,
        workDir,
      });
      await mkdir(this.paths.derivedDir, { recursive: true });
      await Promise.all([
        rename(temporaryDisplay, displayPath),
        rename(temporaryThumbnail, thumbnailPath),
      ]);
      return processed;
    } catch (error) {
      await this.cleanup(input);
      throw error;
    } finally {
      await rm(workDir, { recursive: true, force: true });
    }
  }

  async cleanup(input: ProcessMediaInput): Promise<void> {
    await Promise.all([
      rm(this.paths.displayFilename(input.id, input.kind), { force: true }),
      rm(this.paths.thumbnailFilename(input.id), { force: true }),
      rm(join(this.paths.derivedDir, `.${input.id}.tmp`), {
        recursive: true,
        force: true,
      }),
    ]);
  }
}
