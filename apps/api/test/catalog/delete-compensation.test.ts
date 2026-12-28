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

import { DeleteAlbum } from "../../src/catalog/application/albums/delete-album.js";
import { DeleteMedia } from "../../src/catalog/application/media/delete-media.js";
import type { ProcessPendingMedia } from "../../src/catalog/application/processing/process-pending-media.js";
import type {
  AlbumRecord,
  MediaRecord,
} from "../../src/catalog/domain/entities/gallery.js";
import { AlbumRepository } from "../../src/catalog/domain/ports/album-repository.js";
import { MediaRepository } from "../../src/catalog/domain/ports/media-repository.js";
import { LibraryPaths } from "../../src/catalog/infrastructure/storage/library-paths.js";
import { LocalLibraryStorage } from "../../src/catalog/infrastructure/storage/local-library.storage.js";
import type { storageConfig } from "../../src/config/storage.config.js";

const album: AlbumRecord = {
  id: "00000000-0000-4000-8000-000000000010",
  title: "Été",
  sourceDir: "Été",
  coverMediaId: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  sortOrder: "oldest-first",
  note: null,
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
  metadata: null,
  position: 0,
  createdAt: "2026-01-01T00:00:00.000Z",
  status: "ready",
  processingError: null,
  caption: null,
};

const pending = { cancel: () => undefined } as unknown as ProcessPendingMedia;

describe("delete compensation", () => {
  let dataDir: string;
  let paths: LibraryPaths;
  let files: LocalLibraryStorage;
  const display = () => join(paths.derivedDir, `${media.id}.webp`);
  const thumbnail = () => join(paths.derivedDir, `${media.id}-thumbnail.webp`);

  beforeEach(async () => {
    dataDir = await mkdtemp(join(tmpdir(), "pukapuk-delete-"));
    paths = new LibraryPaths({
      dataDir,
      databaseFilename: join(dataDir, "db", "gallery.sqlite"),
      maxUploadBytes: 1024 ** 3,
    } as ConfigType<typeof storageConfig>);
    files = new LocalLibraryStorage(paths);
    await mkdir(join(paths.libraryDir, album.sourceDir), { recursive: true });
    await mkdir(paths.derivedDir, { recursive: true });
    await writeFile(join(paths.libraryDir, media.sourcePath), "original");
    await writeFile(display(), "display");
    await writeFile(thumbnail(), "thumbnail");
  });

  afterEach(async () => {
    await rm(dataDir, { recursive: true, force: true });
  });

  async function expectFilesRestored(): Promise<void> {
    await expect(
      access(join(paths.libraryDir, media.sourcePath)),
    ).resolves.toBeUndefined();
    await expect(access(display())).resolves.toBeUndefined();
    await expect(access(thumbnail())).resolves.toBeUndefined();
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
    const useCase = new DeleteAlbum(albums, mediaRepository, files, pending);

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
    const useCase = new DeleteMedia(mediaRepository, files, pending);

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
    const useCase = new DeleteAlbum(albums, mediaRepository, files, pending);

    await useCase.execute(album.id);

    expect(await readdir(paths.trashDir)).not.toEqual([]);
    await expect(
      access(join(paths.libraryDir, media.sourcePath)),
    ).rejects.toThrow();
  });
});
