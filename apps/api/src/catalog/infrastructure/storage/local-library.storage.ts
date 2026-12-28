import { randomUUID } from "node:crypto";
import type { Dirent } from "node:fs";
import { mkdir, readdir, rename, rm, stat } from "node:fs/promises";
import { basename, dirname, join } from "node:path";

import { Injectable } from "@nestjs/common";

import {
  type AlbumRecord,
  type MediaRecord,
  mediaFilenames,
  type ProcessingPaths,
} from "../../domain/entities/gallery.js";
import {
  LibraryStorage,
  type TrashMove,
} from "../../domain/ports/library-storage.js";
import { LibraryPaths } from "./library-paths.js";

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

/** Keeps the library in the data volume, where moving a file is a rename. */
@Injectable()
export class LocalLibraryStorage extends LibraryStorage {
  constructor(private readonly paths: LibraryPaths) {
    super();
  }

  async listAlbums(): Promise<string[]> {
    await mkdir(this.paths.libraryDir, { recursive: true });
    return this.list(this.paths.libraryDir, (entry) => entry.isDirectory());
  }

  listFiles(sourceDir: string): Promise<string[]> {
    return this.list(join(this.paths.libraryDir, sourceDir), (entry) =>
      entry.isFile(),
    );
  }

  async store(path: string, sourcePath: string): Promise<void> {
    const destination = join(this.paths.libraryDir, sourcePath);
    await mkdir(dirname(destination), { recursive: true });
    await rename(path, destination);
  }

  useOriginal<T>(
    sourcePath: string,
    use: (path: string) => Promise<T>,
  ): Promise<T> {
    return use(join(this.paths.libraryDir, sourcePath));
  }

  async publish(
    media: Pick<MediaRecord, "id" | "kind">,
    files: ProcessingPaths,
  ): Promise<void> {
    const names = mediaFilenames(media);
    await rename(files.displayPath, join(this.paths.derivedDir, names.file));
    await rename(
      files.thumbnailPath,
      join(this.paths.derivedDir, names.thumbnail),
    );
  }

  async unpublish(media: Pick<MediaRecord, "id" | "kind">): Promise<void> {
    await Promise.all(
      this.derivedFiles(media).map((path) => rm(path, { force: true })),
    );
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

  async purgeTrash(threshold: Date): Promise<number> {
    await mkdir(this.paths.trashDir, { recursive: true });
    let purged = 0;
    for (const name of await readdir(this.paths.trashDir)) {
      const path = join(this.paths.trashDir, name);
      // Moving a file updates its change time but keeps its modification time,
      // which may be years older than the deletion.
      const { ctime } = await stat(path);
      if (ctime > threshold) {
        continue;
      }
      await rm(path, { recursive: true, force: true });
      purged += 1;
    }
    return purged;
  }

  private async list(
    directory: string,
    keep: (entry: Dirent) => boolean,
  ): Promise<string[]> {
    const entries = await readdir(directory, { withFileTypes: true });
    return entries.filter(keep).map((entry) => entry.name);
  }

  private derivedFiles(media: Pick<MediaRecord, "id" | "kind">): string[] {
    return Object.values(mediaFilenames(media)).map((name) =>
      join(this.paths.derivedDir, name),
    );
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
