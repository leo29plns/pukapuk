import { randomUUID } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, rm, stat, utimes } from "node:fs/promises";
import { basename, extname, join } from "node:path";
import { pipeline } from "node:stream/promises";

import { type StorageDisk, StorageFileNotFoundError } from "@nestjs/storage";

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
import type { LibraryPaths } from "./library-paths.js";

export const DERIVED_PREFIX = "derived/";
const LIBRARY_PREFIX = "library/";
const TRASH_PREFIX = "trash/";

/** S3 copies at most 5 GiB in one request; larger files go through the server. */
const MAX_COPY_BYTES = 5 * 1024 ** 3;
const PARALLEL_MOVES = 16;

/**
 * Keeps the library in a bucket, under the same names as the data volume. A
 * bucket has no folders and no renames: moving is a copy and a delete.
 */
export class BucketLibraryStorage extends LibraryStorage {
  constructor(
    private readonly bucket: StorageDisk,
    private readonly paths: LibraryPaths,
  ) {
    super();
  }

  async listAlbums(): Promise<string[]> {
    const albums = new Set<string>();
    for await (const { key } of this.bucket.listAll({
      prefix: LIBRARY_PREFIX,
    })) {
      const [album, file] = key.slice(LIBRARY_PREFIX.length).split("/");
      if (album !== undefined && file !== undefined) {
        albums.add(album);
      }
    }
    return [...albums];
  }

  async listFiles(sourceDir: string): Promise<string[]> {
    const prefix = `${LIBRARY_PREFIX}${sourceDir}/`;
    const keys = await this.keys(prefix);
    return keys
      .map((key) => key.slice(prefix.length))
      .filter((name) => name !== "" && !name.includes("/"));
  }

  async store(path: string, sourcePath: string): Promise<void> {
    await this.upload(path, `${LIBRARY_PREFIX}${sourcePath}`);
    await rm(path, { force: true });
  }

  async useOriginal<T>(
    sourcePath: string,
    use: (path: string) => Promise<T>,
    signal?: AbortSignal,
  ): Promise<T> {
    await mkdir(this.paths.uploadDir, { recursive: true });
    // The extension tells which decoder to use.
    const path = join(
      this.paths.uploadDir,
      `${randomUUID()}${extname(sourcePath)}`,
    );
    try {
      const { body, lastModified } = await this.bucket.get(
        `${LIBRARY_PREFIX}${sourcePath}`,
        signal === undefined ? {} : { signal },
      );
      await pipeline(body, createWriteStream(path), { signal });
      // A video without a capture date uses the date of its file.
      await utimes(path, lastModified, lastModified);
      return await use(path);
    } finally {
      await rm(path, { force: true });
    }
  }

  async publish(
    media: Pick<MediaRecord, "id" | "kind">,
    files: ProcessingPaths,
  ): Promise<void> {
    const names = mediaFilenames(media);
    await this.upload(files.displayPath, `${DERIVED_PREFIX}${names.file}`);
    await this.upload(
      files.thumbnailPath,
      `${DERIVED_PREFIX}${names.thumbnail}`,
    );
  }

  async unpublish(media: Pick<MediaRecord, "id" | "kind">): Promise<void> {
    await this.bucket.delete(this.derivedKeys(media));
  }

  trashMedia(media: MediaRecord): Promise<TrashMove[]> {
    return this.moveToTrash([
      `${LIBRARY_PREFIX}${media.sourcePath}`,
      ...this.derivedKeys(media),
    ]);
  }

  async trashAlbum(
    album: AlbumRecord,
    media: readonly MediaRecord[],
  ): Promise<TrashMove[]> {
    const prefix = `${LIBRARY_PREFIX}${album.sourceDir}/`;
    const trashed = `${TRASH_PREFIX}${randomUUID()}-${album.sourceDir}/`;
    const originals = (await this.keys(prefix)).map((from) => ({
      from,
      to: `${trashed}${from.slice(prefix.length)}`,
    }));
    return this.moveAll([
      ...originals,
      ...media
        .flatMap((item) => this.derivedKeys(item))
        .map((from) => this.trashMove(from)),
    ]);
  }

  async restore(moves: readonly TrashMove[]): Promise<void> {
    const { errors } = await this.tryMoves(
      moves.map(({ from, to }) => ({ from: to, to: from })),
    );
    if (errors.length > 0) {
      throw errors[0];
    }
  }

  async purgeTrash(threshold: Date): Promise<number> {
    const keys: string[] = [];
    const items = new Set<string | undefined>();
    // Moving an object gives it a new date, which is the one of the deletion.
    for await (const { key, lastModified } of this.bucket.listAll({
      prefix: TRASH_PREFIX,
    })) {
      if (lastModified <= threshold) {
        keys.push(key);
        items.add(key.split("/")[1]);
      }
    }
    await this.bucket.delete(keys);
    return items.size;
  }

  private async upload(path: string, key: string): Promise<void> {
    const { size } = await stat(path);
    await this.bucket.put(key, createReadStream(path), { contentLength: size });
  }

  private async keys(prefix: string): Promise<string[]> {
    const keys: string[] = [];
    for await (const { key } of this.bucket.listAll({ prefix })) {
      keys.push(key);
    }
    return keys;
  }

  private derivedKeys(media: Pick<MediaRecord, "id" | "kind">): string[] {
    return Object.values(mediaFilenames(media)).map(
      (name) => `${DERIVED_PREFIX}${name}`,
    );
  }

  private trashMove(from: string): TrashMove {
    return { from, to: `${TRASH_PREFIX}${randomUUID()}-${basename(from)}` };
  }

  private moveToTrash(keys: readonly string[]): Promise<TrashMove[]> {
    return this.moveAll(keys.map((from) => this.trashMove(from)));
  }

  private async moveAll(moves: readonly TrashMove[]): Promise<TrashMove[]> {
    const { done, errors } = await this.tryMoves(moves);
    if (errors.length > 0) {
      await this.restore(done);
      throw errors[0];
    }
    return done;
  }

  /** Stops at the first failure, and tells what was moved until then. */
  private async tryMoves(
    moves: readonly TrashMove[],
  ): Promise<{ done: TrashMove[]; errors: unknown[] }> {
    const waiting = [...moves];
    const done: TrashMove[] = [];
    const errors: unknown[] = [];
    const work = async (): Promise<void> => {
      for (
        let move = waiting.shift();
        move !== undefined && errors.length === 0;
        move = waiting.shift()
      ) {
        try {
          await this.move(move);
          done.push(move);
        } catch (error) {
          if (!(error instanceof StorageFileNotFoundError)) {
            errors.push(error);
          }
        }
      }
    };
    await Promise.all(Array.from({ length: PARALLEL_MOVES }, work));
    return { done, errors };
  }

  private async move({ from, to }: TrashMove): Promise<void> {
    const { size } = await this.bucket.stat(from);
    if (size <= MAX_COPY_BYTES) {
      await this.bucket.move(from, to);
      return;
    }
    const { body, contentType } = await this.bucket.get(from);
    await this.bucket.put(to, body, { contentType, contentLength: size });
    await this.bucket.delete(from);
  }
}
