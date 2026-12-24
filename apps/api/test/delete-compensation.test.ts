import {
  access,
  mkdir,
  mkdtemp,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { ConfigType } from "@nestjs/config";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DeleteAlbum } from "../src/catalog/application/delete-album.js";
import { DeleteMedia } from "../src/catalog/application/delete-media.js";
import type {
  AlbumRecord,
  MediaRecord,
} from "../src/catalog/domain/entities/gallery.js";
import { AlbumRepository } from "../src/catalog/domain/ports/album-repository.js";
import { MediaRepository } from "../src/catalog/domain/ports/media-repository.js";
import { LocalLibraryPaths } from "../src/catalog/infrastructure/local-library.paths.js";
import { LocalOriginalStorage } from "../src/catalog/infrastructure/local-original.storage.js";
import type { storageConfig } from "../src/config/storage.config.js";

const album: AlbumRecord = {
  id: "00000000-0000-4000-8000-000000000010",
  title: "Été",
  sourceDir: "Été",
  coverMediaId: null,
  createdAt: "2026-01-01T00:00:00.000Z",
};
const media: MediaRecord = {
  id: "00000000-0000-4000-8000-000000000011",
  albumId: album.id,
  kind: "photo",
  contentHash: "abc123",
  sourcePath: "Été/photo.jpg",
  width: 100,
  height: 80,
  durationMs: null,
  takenAt: null,
  position: 0,
  createdAt: "2026-01-01T00:00:00.000Z",
  status: "ready",
  processingError: null,
};

describe("delete compensation", () => {
  let dataDir: string;
  let paths: LocalLibraryPaths;
  let files: LocalOriginalStorage;

  beforeEach(async () => {
    dataDir = await mkdtemp(join(tmpdir(), "pukapuk-delete-"));
    paths = new LocalLibraryPaths({
      dataDir,
      databaseFilename: join(dataDir, "db", "gallery.sqlite"),
      maxUploadBytes: 1024 ** 3,
    } as ConfigType<typeof storageConfig>);
    files = new LocalOriginalStorage(paths);
    await mkdir(join(paths.libraryDir, album.sourceDir), { recursive: true });
    await mkdir(paths.derivedDir, { recursive: true });
    await writeFile(join(paths.libraryDir, media.sourcePath), "original");
    await writeFile(paths.displayFilename(media.id, media.kind), "display");
    await writeFile(paths.thumbnailFilename(media.id), "thumbnail");
  });

  afterEach(async () => {
    await rm(dataDir, { recursive: true, force: true });
  });

  async function expectFilesRestored(): Promise<void> {
    await expect(
      access(join(paths.libraryDir, media.sourcePath)),
    ).resolves.toBeUndefined();
    await expect(
      access(paths.displayFilename(media.id, media.kind)),
    ).resolves.toBeUndefined();
    await expect(
      access(paths.thumbnailFilename(media.id)),
    ).resolves.toBeUndefined();
    expect(await readdir(paths.trashDir)).toEqual([]);
  }

  it("restores the files when the album delete fails", async () => {
    const albums = {
      findAlbumById: () => album,
      delete: () => {
        throw new Error("database unavailable");
      },
    } as unknown as AlbumRepository;
    const mediaRepository = {
      listMediaByAlbum: () => [media],
    } as unknown as MediaRepository;
    const useCase = new DeleteAlbum(albums, mediaRepository, files);

    await expect(useCase.execute(album.id)).rejects.toThrow(
      "database unavailable",
    );
    await expectFilesRestored();
  });

  it("restores the files when the media delete fails", async () => {
    const mediaRepository = {
      findMediaById: () => media,
      delete: () => {
        throw new Error("database unavailable");
      },
    } as unknown as MediaRepository;
    const useCase = new DeleteMedia(mediaRepository, files);

    await expect(useCase.execute(media.id)).rejects.toThrow(
      "database unavailable",
    );
    await expectFilesRestored();
  });

  it("keeps the files in trash when the delete succeeds", async () => {
    const albums = {
      findAlbumById: () => album,
      delete: () => {},
    } as unknown as AlbumRepository;
    const mediaRepository = {
      listMediaByAlbum: () => [media],
    } as unknown as MediaRepository;
    const useCase = new DeleteAlbum(albums, mediaRepository, files);

    await useCase.execute(album.id);

    expect(await readdir(paths.trashDir)).not.toEqual([]);
    await expect(
      access(join(paths.libraryDir, media.sourcePath)),
    ).rejects.toThrow();
  });

  it("restores what was already moved when one file cannot be moved", async () => {
    const thumbnail = paths.thumbnailFilename(media.id);
    // A file where the trash name needs a directory makes the last move fail.
    class FailingPaths extends LocalLibraryPaths {
      override thumbnailFilename(): string {
        return `${thumbnail}/impossible`;
      }
    }
    const storage = new LocalOriginalStorage(
      new FailingPaths({
        dataDir,
        databaseFilename: "",
        maxUploadBytes: 1,
        trashRetentionDays: undefined,
      }),
    );

    await expect(storage.trashMedia(media)).rejects.toThrow("ENOTDIR");
    await expectFilesRestored();
  });
});
