import {
  mkdir,
  mkdtemp,
  readdir,
  rename,
  rm,
  utimes,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { ConfigType } from "@nestjs/config";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { PurgeTrash } from "../../src/catalog/application/library/purge-trash.js";
import { LibraryPaths } from "../../src/catalog/infrastructure/storage/library-paths.js";
import { LocalLibraryStorage } from "../../src/catalog/infrastructure/storage/local-library.storage.js";
import type { storageConfig } from "../../src/config/storage.config.js";

const DAY_MS = 24 * 60 * 60 * 1000;

describe("PurgeTrash", () => {
  let dataDir: string;
  let paths: LibraryPaths;
  let purge: PurgeTrash;

  beforeEach(async () => {
    dataDir = await mkdtemp(join(tmpdir(), "pukapuk-purge-"));
    paths = new LibraryPaths({
      dataDir,
      databaseFilename: join(dataDir, "db", "gallery.sqlite"),
      maxUploadBytes: 1024 ** 3,
    } as ConfigType<typeof storageConfig>);
    purge = new PurgeTrash(new LocalLibraryStorage(paths));
    await mkdir(paths.trashDir, { recursive: true });
  });

  afterEach(async () => {
    await rm(dataDir, { recursive: true, force: true });
  });

  const inDays = (days: number): number => Date.now() + days * DAY_MS;

  it("counts the age from the deletion, not from the age of the file", async () => {
    const source = join(dataDir, "photo.jpg");
    await writeFile(source, "taken years ago, deleted today");
    const old = new Date("2015-01-01");
    await utimes(source, old, old);
    await rename(source, join(paths.trashDir, "photo.jpg"));

    expect(await purge.execute(30 * DAY_MS)).toEqual({ purged: 0 });
    expect(await purge.execute(30 * DAY_MS, inDays(29))).toEqual({ purged: 0 });
    expect(await purge.execute(30 * DAY_MS, inDays(31))).toEqual({ purged: 1 });
    expect(await readdir(paths.trashDir)).toEqual([]);
  });

  it("removes old directories recursively", async () => {
    const directory = join(paths.trashDir, "album");
    await mkdir(directory);
    await writeFile(join(directory, "photo.jpg"), "photo");

    expect(await purge.execute(30 * DAY_MS, inDays(31))).toEqual({ purged: 1 });
    expect(await readdir(paths.trashDir)).toEqual([]);
  });

  it("does nothing when the trash does not exist", async () => {
    await rm(paths.trashDir, { recursive: true, force: true });
    expect(await purge.execute(30 * DAY_MS)).toEqual({ purged: 0 });
  });
});
