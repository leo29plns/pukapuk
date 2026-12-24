import { createHash, randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, open, readdir, rename, rm, stat } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { pipeline } from "node:stream/promises";

import { Injectable } from "@nestjs/common";

import type { AlbumRecord, MediaRecord } from "../domain/entities/gallery.js";
import { UnsupportedMediaError } from "../domain/errors.js";
import { LibraryPaths } from "../domain/ports/library-paths.js";
import {
  type DetectedMedia,
  OriginalStorage,
  type TrashMove,
} from "../domain/ports/original-storage.js";
import { detectMedia, SIGNATURE_LENGTH } from "./media-signature.js";

/** Renames a file and returns false when it does not exist. */
async function renameIfPresent(from: string, to: string): Promise<boolean> {
  try {
    await mkdir(dirname(to), { recursive: true });
    await rename(from, to);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return false;
    }
    throw error;
  }
}

@Injectable()
export class LocalOriginalStorage extends OriginalStorage {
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

  async store(path: string, sourcePath: string): Promise<void> {
    const destination = join(this.paths.libraryDir, sourcePath);
    await mkdir(dirname(destination), { recursive: true });
    await rename(path, destination);
  }

  trashMedia(media: MediaRecord): Promise<TrashMove[]> {
    return this.moveToTrash([
      join(this.paths.libraryDir, media.sourcePath),
      ...this.derivedFiles(media),
    ]);
  }

  trashAlbum(
    album: AlbumRecord,
    media: readonly MediaRecord[],
  ): Promise<TrashMove[]> {
    return this.moveToTrash([
      join(this.paths.libraryDir, album.sourceDir),
      ...media.flatMap((item) => this.derivedFiles(item)),
    ]);
  }

  async restore(moves: readonly TrashMove[]): Promise<void> {
    for (const { from, to } of [...moves].reverse()) {
      await renameIfPresent(to, from);
    }
  }

  async remove(path: string): Promise<void> {
    await rm(path, { force: true });
  }

  async removeStaleUploads(olderThanMs: number): Promise<void> {
    const threshold = Date.now() - olderThanMs;
    await mkdir(this.paths.uploadDir, { recursive: true });
    for (const name of await readdir(this.paths.uploadDir)) {
      const path = join(this.paths.uploadDir, name);
      if ((await stat(path)).mtimeMs < threshold) {
        await this.remove(path);
      }
    }
  }

  private derivedFiles(media: MediaRecord): string[] {
    return [
      this.paths.displayFilename(media.id, media.kind),
      this.paths.thumbnailFilename(media.id),
    ];
  }

  private async moveToTrash(paths: readonly string[]): Promise<TrashMove[]> {
    const moves: TrashMove[] = [];
    try {
      for (const from of paths) {
        const to = join(
          this.paths.trashDir,
          `${randomUUID()}-${basename(from)}`,
        );
        if (await renameIfPresent(from, to)) {
          moves.push({ from, to });
        }
      }
    } catch (error) {
      await this.restore(moves);
      throw error;
    }
    return moves;
  }
}
