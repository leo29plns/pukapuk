import { posix } from "node:path";
import { PassThrough, type Readable } from "node:stream";

import { StreamableFile } from "@nestjs/common";
import type { StorageDisk } from "@nestjs/storage";
import { ZipFile } from "yazl";

import {
  type MediaRecord,
  originalKey,
} from "../../domain/entities/gallery.js";

/** Larger files need the 64-bit format, which some old tools cannot open. */
const MAX_CLASSIC_SIZE = 0xffffffff;

/**
 * Packs originals while they are sent, one at a time, so that nothing is kept
 * in memory or on the disk. They are not compressed: photos and videos already
 * are.
 */
export function archiveOriginals(
  disk: StorageDisk,
  title: string,
  media: readonly MediaRecord[],
): StreamableFile {
  const output = new PassThrough();
  const archive = new ZipFile();
  let current: Readable | undefined;
  const open = async (item: MediaRecord): Promise<Readable> => {
    const { body } = await disk.get(originalKey(item));
    current = body;
    if (output.destroyed) {
      body.destroy();
    }
    return body;
  };

  for (const item of media) {
    const size = item.metadata?.fileSize ?? Number.POSITIVE_INFINITY;
    archive.addReadStreamLazy(
      posix.basename(item.sourcePath),
      {
        compress: false,
        mtime: new Date(item.takenAt ?? item.createdAt),
        forceZip64Format: size >= MAX_CLASSIC_SIZE,
      },
      (done) => {
        if (output.destroyed) {
          return;
        }
        open(item).then(
          (body) => done(null, body),
          (error: unknown) => output.destroy(error as Error),
        );
      },
    );
  }
  archive.on("error", (error: Error) => output.destroy(error));
  // Someone who cancels the download must not leave a file open.
  output.on("close", () => current?.destroy());
  archive.outputStream.pipe(output);
  archive.end();

  const filename = encodeURIComponent(`${title}.zip`).replace(
    /['()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16)}`,
  );
  return new StreamableFile(output, {
    type: "application/zip",
    disposition: `attachment; filename*=UTF-8''${filename}`,
  });
}
