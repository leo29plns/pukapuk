import type { ProcessedMedia, ProcessingPaths } from "../entities/gallery.js";

/** Media transformation port; implementations perform asynchronous work before transactions. */
export abstract class MediaProcessor {
  /** @param signal aborts the running conversion when the server stops. */
  abstract process(
    sourcePath: string,
    paths: ProcessingPaths,
    signal?: AbortSignal,
  ): Promise<ProcessedMedia>;
}

/** Photo transformation token. */
export abstract class PhotoMediaProcessor extends MediaProcessor {}

/** Video transformation token. */
export abstract class VideoMediaProcessor extends MediaProcessor {}
