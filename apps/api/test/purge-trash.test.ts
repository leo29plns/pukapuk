import {
  mkdir,
  mkdtemp,
  readdir,
  rm,
  utimes,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { ConfigType } from "@nestjs/config";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { PurgeTrash } from "../src/catalog/application/purge-trash.js";
import { LocalLibraryPaths } from "../src/catalog/infrastructure/local-library.paths.js";
import type { storageConfig } from "../src/config/storage.config.js";

const DAY_MS = 24 * 60 * 60 * 1000;

describe("PurgeTrash", () => {
  let dataDir: string;
  let paths: LocalLibraryPaths;
  let purge: PurgeTrash;

  beforeEach(async () => {
    dataDir = await mkdtemp(join(tmpdir(), "pukapuk-purge-"));
    paths = new LocalLibraryPaths({
      dataDir,
      databaseFilename: join(dataDir, "db", "gallery.sqlite"),
      maxUploadBytes: 1024 ** 3,
    } as ConfigType<typeof storageConfig>);
    purge = new PurgeTrash(paths);
    await mkdir(paths.trashDir, { recursive: true });
  });

  afterEach(async () => {
    await rm(dataDir, { recursive: true, force: true });
  });

  it("removes only entries older than the minimum age", async () => {
    const oldFile = join(paths.trashDir, "old-photo.jpg");
    const recentFile = join(paths.trashDir, "recent-photo.jpg");
    await writeFile(oldFile, "old");
    await writeFile(recentFile, "recent");
    const old = new Date(Date.now() - 40 * DAY_MS);
    await utimes(oldFile, old, old);

    expect(await purge.execute(30 * DAY_MS)).toEqual({ purged: 1 });
    expect(await readdir(paths.trashDir)).toEqual(["recent-photo.jpg"]);
  });

  it("removes old directories recursively", async () => {
    const oldDirectory = join(paths.trashDir, "old-album");
    await mkdir(oldDirectory);
    await writeFile(join(oldDirectory, "photo.jpg"), "old");
    const old = new Date(Date.now() - 40 * DAY_MS);
    await utimes(oldDirectory, old, old);

    expect(await purge.execute(30 * DAY_MS)).toEqual({ purged: 1 });
    expect(await readdir(paths.trashDir)).toEqual([]);
  });

  it("does nothing when the trash does not exist", async () => {
    await rm(paths.trashDir, { recursive: true, force: true });
    expect(await purge.execute(30 * DAY_MS)).toEqual({ purged: 0 });
  });
});
