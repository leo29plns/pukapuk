import { createReadStream } from "node:fs";
import { readdir, rm, rmdir, stat } from "node:fs/promises";
import { join, relative, sep } from "node:path";

import type { StorageDisk, StorageListEntry } from "@nestjs/storage";

import { errorMessage } from "../../../kernel/error-message.js";
import {
  LibraryMigration,
  type MigrationOptions,
  type MigrationReport,
} from "../../domain/ports/library-migration.js";

/** The converted files come first: the gallery needs nothing else to show. */
const FOLDERS = ["derived", "library", "trash"];
const PARALLEL_COPIES = 4;
const PROGRESS_INTERVAL_MS = 5000;

/** Where the disk of the converted files keeps its own notes. */
const DISK_FOLDER = ".nest-storage";

interface LocalFile {
  path: string;
  key: string;
  size: number;
  modified: Date;
}

/**
 * Copies the data volume under the same names, which the database refers to.
 * It can be interrupted and started again: what is in the bucket stays there.
 */
export class BucketLibraryMigration extends LibraryMigration {
  constructor(
    private readonly bucket: StorageDisk | null,
    private readonly dataDir: string,
  ) {
    super();
  }

  async migrate({
    removeLocal,
    onMessage,
  }: MigrationOptions): Promise<MigrationReport> {
    const { bucket } = this;
    if (bucket === null) {
      throw new Error("S3_BUCKET is not set: there is no bucket to migrate to");
    }
    const report = { copied: 0, kept: 0, removed: 0, failed: 0 };
    const files = await this.localFiles();
    const before = await this.remoteFiles(bucket);
    const waiting = files.filter((file) => needsCopy(file, before));
    report.kept = files.length - waiting.length;

    const failed = new Set<LocalFile>();
    let announced = Date.now();
    onMessage(`${waiting.length} files to copy, ${report.kept} already there`);
    await inParallel(waiting, async (file) => {
      try {
        await bucket.put(file.key, createReadStream(file.path), {
          contentLength: file.size,
        });
        report.copied += 1;
      } catch (error) {
        failed.add(file);
        onMessage(`Could not copy ${file.key}: ${errorMessage(error)}`);
      }
      if (Date.now() - announced > PROGRESS_INTERVAL_MS) {
        announced = Date.now();
        onMessage(`${report.copied} of ${waiting.length} files copied`);
      }
    });

    // The bucket has the last word on what it holds.
    const after = await this.remoteFiles(bucket);
    for (const file of files) {
      if (!failed.has(file) && !isSafe(file, after)) {
        failed.add(file);
        onMessage(`The bucket has a different ${file.key}: nothing replaced`);
      }
    }
    report.failed = failed.size;
    if (removeLocal && failed.size === 0) {
      await inParallel(files, async ({ path }) => {
        await rm(path, { force: true });
        report.removed += 1;
      });
      await this.removeEmptyFolders();
    }
    return report;
  }

  private async localFiles(): Promise<LocalFile[]> {
    const files: LocalFile[] = [];
    for (const entry of await this.entries()) {
      if (entry.isFile()) {
        const path = join(entry.parentPath, entry.name);
        const { size, mtime } = await stat(path);
        const key = relative(this.dataDir, path).split(sep).join("/");
        files.push({ path, key, size, modified: mtime });
      }
    }
    return files;
  }

  private async entries() {
    const folders = await Promise.all(
      FOLDERS.map(async (folder) => {
        try {
          return await readdir(join(this.dataDir, folder), {
            recursive: true,
            withFileTypes: true,
          });
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code === "ENOENT") {
            return [];
          }
          throw error;
        }
      }),
    );
    return folders
      .flat()
      .filter(
        ({ parentPath, name }) =>
          !join(parentPath, name).split(sep).includes(DISK_FOLDER),
      );
  }

  private async remoteFiles(
    bucket: StorageDisk,
  ): Promise<Map<string, StorageListEntry>> {
    const files = new Map<string, StorageListEntry>();
    for (const folder of FOLDERS) {
      for await (const entry of bucket.listAll({ prefix: `${folder}/` })) {
        files.set(entry.key, entry);
      }
    }
    return files;
  }

  private async removeEmptyFolders(): Promise<void> {
    const folders = (await this.entries())
      .filter((entry) => entry.isDirectory())
      .map(({ parentPath, name }) => join(parentPath, name))
      .sort((one, other) => other.length - one.length);
    for (const folder of folders) {
      // A file added since then keeps its folder.
      await rmdir(folder).catch(() => undefined);
    }
  }
}

/** Only a converted file changes: it is replaced when it was made again. */
function isConverted({ key }: LocalFile): boolean {
  return key.startsWith("derived/");
}

function needsCopy(
  file: LocalFile,
  remote: ReadonlyMap<string, StorageListEntry>,
): boolean {
  const entry = remote.get(file.key);
  return (
    entry === undefined ||
    (isConverted(file) && file.modified > entry.lastModified)
  );
}

/** Tells whether the bucket has the same file, or a newer conversion. */
function isSafe(
  file: LocalFile,
  remote: ReadonlyMap<string, StorageListEntry>,
): boolean {
  const entry = remote.get(file.key);
  return entry !== undefined && (entry.size === file.size || isConverted(file));
}

async function inParallel<T>(
  items: readonly T[],
  work: (item: T) => Promise<void>,
): Promise<void> {
  const waiting = items.values();
  await Promise.all(
    Array.from({ length: PARALLEL_COPIES }, async () => {
      for (const item of waiting) {
        await work(item);
      }
    }),
  );
}
