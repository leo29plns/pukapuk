import { extname, join } from "node:path";

import { Injectable } from "@nestjs/common";
import type { MediaMetadata } from "@pukapuk/contract/catalog";

import {
  type MediaKind,
  type MediaRecord,
  mediaFilenames,
  type ProcessedMedia,
} from "../../domain/entities/gallery.js";
import { LibraryStorage } from "../../domain/ports/library-storage.js";
import {
  type MediaProcessor,
  PhotoMediaProcessor,
  VideoMediaProcessor,
} from "../../domain/ports/media-processor.js";
import { WorkFiles } from "../../domain/ports/work-files.js";

export type ProcessMediaInput = Pick<MediaRecord, "id" | "kind">;

/** Generates the web versions of an original, published only once complete. */
@Injectable()
export class ProcessMedia {
  constructor(
    private readonly library: LibraryStorage,
    private readonly workFiles: WorkFiles,
    private readonly photoProcessor: PhotoMediaProcessor,
    private readonly videoProcessor: VideoMediaProcessor,
  ) {}

  execute(
    input: ProcessMediaInput & Pick<MediaRecord, "sourcePath">,
    signal?: AbortSignal,
  ): Promise<ProcessedMedia> {
    return this.library.useOriginal(
      input.sourcePath,
      (path) => this.convert(input, path, signal),
      signal,
    );
  }

  readMetadata(
    { kind, sourcePath }: Pick<MediaRecord, "kind" | "sourcePath">,
    signal?: AbortSignal,
  ): Promise<MediaMetadata> {
    return this.library.useOriginal(
      sourcePath,
      (path) => this.processorOf(kind).readMetadata(path, signal),
      signal,
    );
  }

  /** @param path local file of the original. */
  convert(
    input: ProcessMediaInput,
    path: string,
    signal?: AbortSignal,
  ): Promise<ProcessedMedia> {
    return this.workFiles.useDirectory(input.id, async (workDir) => {
      const names = mediaFilenames(input);
      const files = {
        workDir,
        displayPath: join(workDir, `display${extname(names.file)}`),
        thumbnailPath: join(workDir, "thumbnail.webp"),
      };
      const processed = await this.processorOf(input.kind).process(
        path,
        files,
        signal,
      );
      await this.library.publish(input, files);
      return processed;
    });
  }

  async cleanup(input: ProcessMediaInput): Promise<void> {
    await this.library.unpublish(input);
  }

  private processorOf(kind: MediaKind): MediaProcessor {
    return kind === "photo" ? this.photoProcessor : this.videoProcessor;
  }
}
