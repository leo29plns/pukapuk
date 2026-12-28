import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, open, readdir, rm, stat } from "node:fs/promises";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";

import { Injectable } from "@nestjs/common";

import { UnsupportedMediaError } from "../../domain/errors.js";
import {
  type DetectedMedia,
  WorkFiles,
} from "../../domain/ports/work-files.js";
import {
  detectMedia,
  SIGNATURE_LENGTH,
} from "../processing/media-signature.js";
import { LibraryPaths } from "./library-paths.js";

@Injectable()
export class LocalWorkFiles extends WorkFiles {
  constructor(private readonly paths: LibraryPaths) {
    super();
  }

  async inspect(path: string): Promise<DetectedMedia> {
    await using file = await open(path);
    const { buffer, bytesRead } = await file.read({
      buffer: Buffer.alloc(SIGNATURE_LENGTH),
    });
    const detected = detectMedia(buffer.subarray(0, bytesRead));
    if (detected === null) {
      throw new UnsupportedMediaError();
    }
    return detected;
  }

  async hash(path: string): Promise<string> {
    const hash = createHash("sha256");
    await pipeline(createReadStream(path), hash);
    return hash.digest("hex");
  }

  async remove(path: string): Promise<void> {
    await rm(path, { force: true });
  }

  async removeStaleUploads(olderThanMs: number): Promise<void> {
    const threshold = Date.now() - olderThanMs;
    await mkdir(this.paths.uploadDir, { recursive: true });
    for (const name of await readdir(this.paths.uploadDir)) {
      const path = join(this.paths.uploadDir, name);
      // The modification time may be the one of the original.
      if ((await stat(path)).ctimeMs < threshold) {
        await this.remove(path);
      }
    }
  }

  /** Next to the converted files, so that publishing them is a rename. */
  async useDirectory<T>(
    id: string,
    use: (path: string) => Promise<T>,
  ): Promise<T> {
    const directory = join(this.paths.derivedDir, `.${id}.tmp`);
    try {
      await mkdir(directory, { recursive: true });
      return await use(directory);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  }
}
