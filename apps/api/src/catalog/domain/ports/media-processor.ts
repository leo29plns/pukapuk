import type { ProcessedMedia, ProcessingPaths } from "../entities/gallery.js";

/** Media transformation port; implementations perform asynchronous work before transactions. */
export abstract class MediaProcessor {
  abstract process(
    sourcePath: string,
    paths: ProcessingPaths,
  ): Promise<ProcessedMedia>;
}

/** Photo transformation token. */
export abstract class PhotoMediaProcessor extends MediaProcessor {}

/** Video transformation token. */
export abstract class VideoMediaProcessor extends MediaProcessor {}
