import {
  mkdir,
  mkdtemp,
  readdir,
  rm,
  utimes,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { InMemoryDisk, type StorageBody } from "@nestjs/storage";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { BucketLibraryMigration } from "../../src/catalog/infrastructure/storage/bucket-library.migration.js";

const HOUR_MS = 60 * 60 * 1000;
const FILES = [
  "derived/one-thumbnail.webp",
  "derived/one.webp",
  "library/Été/plage 1.jpg",
  "trash/uuid-Hiver/neige.jpg",
];

class FragileDisk extends InMemoryDisk {
  broken: string | undefined;

  override put(key: string, body: StorageBody, options?: object) {
    return key === this.broken
      ? Promise.reject(new Error("unavailable"))
      : super.put(key, body, options);
  }
}

describe("migration to a bucket", () => {
  let root: string;
  let bucket: FragileDisk;
  let messages: string[];

  const write = async (key: string, content: string, age = HOUR_MS) => {
    const path = join(root, key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, content);
    const date = new Date(Date.now() - age);
    await utimes(path, date, date);
  };
  const migrate = (removeLocal = false) =>
    new BucketLibraryMigration(bucket, root).migrate({
      removeLocal,
      onMessage: (message) => messages.push(message),
    });
  const localFiles = async () =>
    (await readdir(root, { recursive: true, withFileTypes: true }))
      .filter((entry) => entry.isFile())
      .map((entry) => join(entry.parentPath, entry.name).slice(root.length + 1))
      .sort();
  const content = async (key: string) =>
    Buffer.concat(await (await bucket.get(key)).body.toArray()).toString();

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "pukapuk-migration-"));
    bucket = new FragileDisk();
    messages = [];
    for (const key of FILES) {
      await write(key, key);
    }
    await write("db/gallery.sqlite", "database");
    await write("uploads/pending", "pending");
    await write("derived/.nest-storage/notes", "notes");
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it("copies the library but not the database, and only once", async () => {
    const before = await localFiles();
    expect(await migrate()).toEqual({
      copied: 4,
      kept: 0,
      removed: 0,
      failed: 0,
    });
    expect(bucket.keys().sort()).toEqual(FILES);
    expect(await content("library/Été/plage 1.jpg")).toBe(
      "library/Été/plage 1.jpg",
    );
    expect(await localFiles()).toEqual(before);
    expect(await migrate()).toMatchObject({ copied: 0, kept: 4 });
  });

  it("frees the volume, except for what the bucket does not hold", async () => {
    await migrate(true);
    expect(await localFiles()).toEqual([
      "db/gallery.sqlite",
      "derived/.nest-storage/notes",
      "uploads/pending",
    ]);
    expect(await readdir(join(root, "library"))).toEqual([]);
    expect(bucket.keys().sort()).toEqual(FILES);
  });

  it("removes nothing when one copy fails, then resumes", async () => {
    const before = await localFiles();
    bucket.broken = "library/Été/plage 1.jpg";
    expect(await migrate(true)).toEqual({
      copied: 3,
      kept: 0,
      removed: 0,
      failed: 1,
    });
    expect(messages).toContain(
      "Could not copy library/Été/plage 1.jpg: unavailable",
    );
    expect(await localFiles()).toEqual(before);
    bucket.broken = undefined;
    expect(await migrate(true)).toMatchObject({ copied: 1, removed: 4 });
  });

  it("never replaces an original by another one", async () => {
    const key = "library/Été/plage 1.jpg";
    await bucket.put(key, "another photo");
    expect(await migrate(true)).toMatchObject({ removed: 0, failed: 1 });
    expect(await content(key)).toBe("another photo");
    expect(await localFiles()).toContain(key);
  });

  it("keeps the latest conversion", async () => {
    await bucket.put("derived/one.webp", "newer in the bucket");
    await bucket.put("derived/one-thumbnail.webp", "older");
    await write("derived/one-thumbnail.webp", "newer here", -HOUR_MS);
    expect(await migrate()).toMatchObject({ failed: 0 });
    expect(await content("derived/one.webp")).toBe("newer in the bucket");
    expect(await content("derived/one-thumbnail.webp")).toBe("newer here");
  });

  it("asks for a bucket", async () => {
    await expect(
      new BucketLibraryMigration(null, root).migrate({
        removeLocal: true,
        onMessage: () => undefined,
      }),
    ).rejects.toThrow("S3_BUCKET is not set");
  });
});
