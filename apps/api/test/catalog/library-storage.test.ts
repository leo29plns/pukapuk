import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";

import type { ConfigType } from "@nestjs/config";
import { InMemoryDisk } from "@nestjs/storage";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type {
  AlbumRecord,
  MediaRecord,
} from "../../src/catalog/domain/entities/gallery.js";
import type { LibraryStorage } from "../../src/catalog/domain/ports/library-storage.js";
import { BucketLibraryStorage } from "../../src/catalog/infrastructure/storage/bucket-library.storage.js";
import { LibraryPaths } from "../../src/catalog/infrastructure/storage/library-paths.js";
import { LocalLibraryStorage } from "../../src/catalog/infrastructure/storage/local-library.storage.js";
import type { storageConfig } from "../../src/config/storage.config.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const album = { sourceDir: "Été" } as AlbumRecord;
const photo = {
  id: "one",
  kind: "photo",
  sourcePath: "Été/plage 1.jpg",
} as MediaRecord;
const video = {
  id: "two",
  kind: "video",
  sourcePath: "Été/mer.mov",
} as MediaRecord;
const FILES = [
  "derived/one-thumbnail.webp",
  "derived/one.webp",
  "derived/two-thumbnail.webp",
  "derived/two.mp4",
  "library/Hiver/neige.jpg",
  "library/Été/mer.mov",
  "library/Été/plage 1.jpg",
];

interface Fixture {
  storage: LibraryStorage;
  /** Paths of the stored files, whatever keeps them. */
  files(): Promise<string[]>;
  /** Makes the next move of the given file fail. */
  break(path: string): Promise<void>;
}

class FragileDisk extends InMemoryDisk {
  broken: string | undefined;

  protected override moveObject(from: string, to: string) {
    return from === this.broken
      ? Promise.reject(new Error("unavailable"))
      : super.moveObject(from, to);
  }
}

const fixtures: Record<string, (paths: LibraryPaths, root: string) => Fixture> =
  {
    "on the disk": (paths, root) => ({
      storage: new LocalLibraryStorage(paths),
      files: async () => {
        const entries = await readdir(root, {
          recursive: true,
          withFileTypes: true,
        });
        return entries
          .filter((entry) => entry.isFile())
          .map((entry) =>
            join(entry.parentPath, entry.name).slice(root.length + 1),
          )
          .filter((path) => !/^(uploads|work)\//.test(path))
          .sort();
      },
      // A directory cannot be replaced by a path that goes through a file.
      break: async () => {
        await rm(paths.trashDir, { recursive: true, force: true });
        await writeFile(paths.trashDir, "");
      },
    }),
    "in a bucket": (paths) => {
      const disk = new FragileDisk();
      return {
        storage: new BucketLibraryStorage(disk, paths),
        files: () => Promise.resolve(disk.keys().sort()),
        break: (path) => {
          disk.broken = path;
          return Promise.resolve();
        },
      };
    },
  };

describe.each(Object.entries(fixtures))("library %s", (_name, create) => {
  let root: string;
  let paths: LibraryPaths;
  let fixture: Fixture;
  let storage: LibraryStorage;

  const temporary = async (content: string): Promise<string> => {
    const directory = await mkdtemp(join(root, "work", "file-"));
    const path = join(directory, "file");
    await writeFile(path, content);
    return path;
  };

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "pukapuk-library-"));
    paths = new LibraryPaths({ dataDir: root } as ConfigType<
      typeof storageConfig
    >);
    await mkdir(join(root, "work"));
    await mkdir(paths.derivedDir);
    fixture = create(paths, root);
    storage = fixture.storage;
    for (const media of [photo, video]) {
      await storage.store(await temporary(media.id), media.sourcePath);
      await storage.publish(media, {
        workDir: "",
        displayPath: await temporary("display"),
        thumbnailPath: await temporary("thumbnail"),
      });
    }
    await storage.store(await temporary("snow"), "Hiver/neige.jpg");
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it("stores and lists the files under readable names", async () => {
    expect(await fixture.files()).toEqual(FILES);
    expect((await storage.listAlbums()).sort()).toEqual(["Hiver", "Été"]);
    expect((await storage.listFiles("Été")).sort()).toEqual([
      "mer.mov",
      "plage 1.jpg",
    ]);
  });

  it("gives an original as a local file with its extension", async () => {
    const read = await storage.useOriginal(photo.sourcePath, async (path) => [
      extname(path),
      await readFile(path, "utf8"),
    ]);
    expect(read).toEqual([".jpg", "one"]);
    const uploads = await readdir(paths.uploadDir).catch(() => []);
    expect(uploads).toEqual([]);
  });

  it("removes the converted files only", async () => {
    await storage.unpublish(photo);
    await storage.unpublish(photo);
    expect(await fixture.files()).toEqual(
      FILES.filter((path) => !path.startsWith("derived/one")),
    );
  });

  it("trashes and restores a medium", async () => {
    const moves = await storage.trashMedia(photo);
    expect(moves).toHaveLength(3);
    const files = await fixture.files();
    expect(files).not.toContain("library/Été/plage 1.jpg");
    expect(files.filter((path) => path.startsWith("trash/"))).toHaveLength(3);
    await storage.restore(moves);
    expect(await fixture.files()).toEqual(FILES);
  });

  it("trashes and restores an album, even with missing files", async () => {
    await storage.unpublish(video);
    const before = await fixture.files();
    const moves = await storage.trashAlbum(album, [photo, video]);
    expect(await storage.listAlbums()).not.toContain("Été");
    expect(await fixture.files()).toEqual(
      expect.arrayContaining([
        "library/Hiver/neige.jpg",
        expect.stringMatching(/^trash\/[^/]+-Été\/mer\.mov$/),
        expect.stringMatching(/^trash\/[^/]+-Été\/plage 1\.jpg$/),
      ]),
    );
    await storage.restore(moves);
    expect(await fixture.files()).toEqual(before);
  });

  it("leaves everything in place when one file cannot be moved", async () => {
    await fixture.break("derived/one-thumbnail.webp");
    await expect(storage.trashAlbum(album, [photo, video])).rejects.toThrow();
    const files = await fixture.files();
    expect(files.filter((path) => !path.startsWith("trash"))).toEqual(FILES);
  });

  it("purges by the date of the deletion", async () => {
    await storage.trashAlbum(album, []);
    await storage.trashMedia({ ...photo, sourcePath: "Hiver/neige.jpg" });
    expect(await storage.purgeTrash(new Date(Date.now() - DAY_MS))).toBe(0);
    expect(await storage.purgeTrash(new Date(Date.now() + DAY_MS))).toBe(4);
    expect(await fixture.files()).toEqual([
      "derived/two-thumbnail.webp",
      "derived/two.mp4",
    ]);
  });
});
