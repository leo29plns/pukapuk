import { mkdir, rename, rm } from "node:fs/promises";
import { extname, join } from "node:path";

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

export type ProcessMediaInput = Pick<MediaRecord, "id" | "kind" | "sourcePath">;

/** Generates the web versions of an original, published only once complete. */
@Injectable()
export class ProcessMedia {
  constructor(
    private readonly paths: LibraryPaths,
    private readonly photoProcessor: PhotoMediaProcessor,
    private readonly videoProcessor: VideoMediaProcessor,
  ) {}

  async execute(
    input: ProcessMediaInput,
    signal?: AbortSignal,
  ): Promise<ProcessedMedia> {
    const displayPath = this.paths.displayFilename(input.id, input.kind);
    const workDir = join(this.paths.derivedDir, `.${input.id}.tmp`);
    const work = {
      workDir,
      displayPath: join(workDir, `display${extname(displayPath)}`),
      thumbnailPath: join(workDir, "thumbnail.webp"),
    };
    const processor =
      input.kind === "photo" ? this.photoProcessor : this.videoProcessor;
    try {
      await mkdir(workDir, { recursive: true });
      const processed = await processor.process(
        join(this.paths.libraryDir, input.sourcePath),
        work,
        signal,
      );
      await rename(work.displayPath, displayPath);
      await rename(work.thumbnailPath, this.paths.thumbnailFilename(input.id));
      return processed;
    } finally {
      await rm(workDir, { recursive: true, force: true });
    }
  }

  async cleanup(input: ProcessMediaInput): Promise<void> {
    await Promise.all([
      rm(this.paths.displayFilename(input.id, input.kind), { force: true }),
      rm(this.paths.thumbnailFilename(input.id), { force: true }),
    ]);
  }
}
