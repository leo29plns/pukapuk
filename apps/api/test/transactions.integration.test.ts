import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { ImportMedia } from "../src/catalog/application/import-media.js";
import { AlbumRepository } from "../src/catalog/domain/ports/album-repository.js";
import { MediaRepository } from "../src/catalog/domain/ports/media-repository.js";
import {
  createTestApplication,
  type TestApplication,
} from "./helpers/test-application.js";

describe("synchronous transactions", () => {
  let application: TestApplication;
  let directory: string;

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), "pukapuk-transactions-"));
    application = await createTestApplication(
      join(directory, "gallery.sqlite"),
      directory,
    );
  });

  afterEach(async () => {
    await application.app.close();
    await rm(directory, { recursive: true, force: true });
  });

  it("rolls back a new album when the media insert fails", async () => {
    const now = new Date().toISOString();
    const existingAlbumId = "00000000-0000-4000-8000-000000000010";
    const duplicateMediaId = "00000000-0000-4000-8000-000000000011";
    const albums = application.app.get(AlbumRepository);
    const media = application.app.get(MediaRepository);
    albums.create({
      id: existingAlbumId,
      title: "Existing",
      slug: "existing",
      sourceDir: "Existing",
      createdAt: now,
    });
    media.create({
      id: duplicateMediaId,
      albumId: existingAlbumId,
      kind: "photo",
      contentHash: "a".repeat(64),
      sourcePath: "Existing/photo.png",
      width: 10,
      height: 10,
      durationMs: null,
      takenAt: now,
      position: 0,
      createdAt: now,
    });

    const execution = application.app.get(ImportMedia).execute("New album", {
      id: duplicateMediaId,
      kind: "photo",
      contentHash: "b".repeat(64),
      sourcePath: "New album/photo.png",
      width: 20,
      height: 20,
      durationMs: null,
      takenAt: now,
      createdAt: now,
    }) as unknown as Promise<unknown>;

    await expect(execution).rejects.toMatchObject({
      cause: expect.objectContaining({
        message: expect.stringContaining("UNIQUE"),
      }),
    });
    expect(albums.findAlbumBySourceDir("New album")).toBeNull();
    expect(media.findMediaById(duplicateMediaId)).toMatchObject({
      albumId: existingAlbumId,
      contentHash: "a".repeat(64),
    });
  });
});
