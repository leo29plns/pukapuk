import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  albumDetailSchema,
  albumSummarySchema,
  mediaSchema,
} from "@pukapuk/contract/catalog";
import { favoriteStateSchema } from "@pukapuk/contract/favorites";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { ImportLibrary } from "../../src/catalog/application/library/import-library.js";
import { AlbumRepository } from "../../src/catalog/domain/ports/album-repository.js";
import {
  createTestApplication,
  type TestApplication,
} from "../helpers/test-application.js";

const password = "correct-horse";

const login = async (
  application: TestApplication,
  username: string,
): Promise<string> => {
  const response = await fetch(`${application.baseUrl}/api/auth/login`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: application.baseUrl,
    },
    body: JSON.stringify({ username, password }),
  });
  expect(response.status).toBe(200);
  const cookie = response.headers.get("set-cookie")?.split(";")[0];
  if (cookie === undefined) {
    throw new Error("The login response did not set a session cookie");
  }
  return cookie;
};

const createPhoto = (path: string): Promise<unknown> =>
  sharp({
    create: {
      width: 64,
      height: 32,
      channels: 3,
      background: { r: 20, g: 40, b: 60 },
    },
  })
    .png()
    .toFile(path);

describe("gallery HTTP integration", () => {
  let application: TestApplication;
  let directory: string;

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), "pukapuk-gallery-"));
    application = await createTestApplication(
      join(directory, "db", "gallery.sqlite"),
      directory,
    );
    await application.users.createUser("alice", password);
    await application.users.createUser("bob", password);
  });

  afterEach(async () => {
    await application?.app.close();
    await rm(directory, { recursive: true, force: true });
  });

  const importLibrary = () => application.app.get(ImportLibrary).execute();

  const addPhoto = async (album: string, filename = "photo.png") => {
    const albumDirectory = join(directory, "library", album);
    await mkdir(albumDirectory, { recursive: true });
    const path = join(albumDirectory, filename);
    await createPhoto(path);
    return path;
  };

  it("imports real photos idempotently and serves thumbnails and ranges", async () => {
    const originalPath = await addPhoto("Été");
    const original = await readFile(originalPath);
    await writeFile(join(directory, "library", "Été", "broken.jpg"), "bad");
    await writeFile(join(directory, "library", "Été", "notes.txt"), "ignore");

    expect(await importLibrary()).toEqual({
      imported: 1,
      skipped: 0,
      failed: 1,
    });
    expect(await importLibrary()).toEqual({
      imported: 0,
      skipped: 1,
      failed: 1,
    });
    expect(await readFile(originalPath)).toEqual(original);

    const cookie = await login(application, "alice");
    const headers = { cookie };
    const albumsResponse = await fetch(`${application.baseUrl}/api/albums`, {
      headers,
    });
    expect(albumsResponse.status).toBe(200);
    const albums = albumSummarySchema
      .array()
      .parse(await albumsResponse.json());
    const album = albums.find((item) => item.title === "Été");
    expect(album).toMatchObject({
      title: "Été",
      mediaCount: 1,
      isVirtual: false,
    });
    expect(album?.coverMedia).toMatchObject({
      kind: "photo",
      durationMs: null,
    });

    const detailResponse = await fetch(
      `${application.baseUrl}/api/albums/${album?.id}`,
      { headers },
    );
    const detail = albumDetailSchema.parse(await detailResponse.json());
    expect(detail.media).toHaveLength(1);
    expect(detail.media[0]).not.toHaveProperty("sourcePath");
    expect(detail.media[0]).not.toHaveProperty("contentHash");
    const media = detail.media[0];
    if (media === undefined) {
      throw new Error("The imported media is missing");
    }

    const mediaResponse = await fetch(
      `${application.baseUrl}/api/media/${media.id}`,
      { headers },
    );
    expect(mediaResponse.status).toBe(200);
    expect(mediaSchema.parse(await mediaResponse.json())).toEqual(media);

    const thumbnail = await fetch(
      `${application.baseUrl}/api/media/${media.id}/thumbnail`,
      { headers },
    );
    expect(thumbnail.status).toBe(200);
    expect(thumbnail.headers.get("content-type")).toBe("image/webp");
    const thumbnailMetadata = await sharp(
      Buffer.from(await thumbnail.arrayBuffer()),
    ).metadata();
    expect(thumbnailMetadata.format).toBe("webp");
    expect(thumbnailMetadata.width).toBeLessThanOrEqual(768);

    const file = await fetch(
      `${application.baseUrl}/api/media/${media.id}/file`,
      {
        headers,
      },
    );
    expect(file.status).toBe(200);
    expect(file.headers.get("accept-ranges")).toBe("bytes");
    const fileBytes = Buffer.from(await file.arrayBuffer());
    expect(fileBytes.length).toBeGreaterThan(10);

    const etag = file.headers.get("etag");
    expect(etag).toMatch(/^".+"$/);
    const unchanged = await fetch(
      `${application.baseUrl}/api/media/${media.id}/file`,
      { headers: { ...headers, "if-none-match": etag ?? "" } },
    );
    expect(unchanged.status).toBe(304);
    expect(await unchanged.text()).toBe("");
    const changedMeanwhile = await fetch(
      `${application.baseUrl}/api/media/${media.id}/file`,
      { headers: { ...headers, range: "bytes=0-9", "if-range": '"older"' } },
    );
    expect(changedMeanwhile.status).toBe(200);
    expect((await changedMeanwhile.arrayBuffer()).byteLength).toBe(
      fileBytes.length,
    );

    const partial = await fetch(
      `${application.baseUrl}/api/media/${media.id}/file`,
      { headers: { ...headers, range: "bytes=0-9" } },
    );
    expect(partial.status).toBe(206);
    expect(partial.headers.get("content-range")).toBe(
      `bytes 0-9/${fileBytes.length}`,
    );
    expect(Buffer.from(await partial.arrayBuffer())).toEqual(
      fileBytes.subarray(0, 10),
    );

    const suffix = await fetch(
      `${application.baseUrl}/api/media/${media.id}/file`,
      { headers: { ...headers, range: "bytes=-5" } },
    );
    expect(suffix.status).toBe(206);
    expect(Buffer.from(await suffix.arrayBuffer())).toEqual(
      fileBytes.subarray(-5),
    );

    const invalid = await fetch(
      `${application.baseUrl}/api/media/${media.id}/file`,
      { headers: { ...headers, range: "bytes=999999-" } },
    );
    expect(invalid.status).toBe(416);
    expect(invalid.headers.get("content-range")).toBe(
      `bytes */${fileBytes.length}`,
    );

    const missing = await fetch(
      `${application.baseUrl}/api/media/00000000-0000-4000-8000-000000000099`,
      { headers },
    );
    expect(missing.status).toBe(404);
    const malformed = await fetch(
      `${application.baseUrl}/api/media/not-a-uuid/file`,
      { headers },
    );
    expect(malformed.status).toBe(400);
  });

  it("serves 150 thumbnails without throttling gallery reads", async () => {
    const albumDirectory = join(directory, "library", "Grand album");
    await mkdir(albumDirectory, { recursive: true });
    for (let index = 0; index < 150; index += 1) {
      await sharp({
        create: {
          width: 8,
          height: 8,
          channels: 3,
          background: { r: index, g: 255 - index, b: index % 256 },
        },
      })
        .png()
        .toFile(join(albumDirectory, `${String(index).padStart(3, "0")}.png`));
    }
    expect(await importLibrary()).toMatchObject({ imported: 150, failed: 0 });

    const cookie = await login(application, "alice");
    const detailResponse = await fetch(
      `${application.baseUrl}/api/albums/${(await application.app.get(AlbumRepository).findAlbumBySourceDir("Grand album"))?.id}`,
      { headers: { cookie } },
    );
    const detail = albumDetailSchema.parse(await detailResponse.json());
    expect(detail.media).toHaveLength(150);

    const statuses = await Promise.all(
      detail.media.map(async (media) => {
        const response = await fetch(
          `${application.baseUrl}/api/media/${media.id}/thumbnail`,
          { headers: { cookie } },
        );
        await response.arrayBuffer();
        return response.status;
      }),
    );
    expect(new Set(statuses)).toEqual(new Set([200]));
  });

  it("applies EXIF orientation to dimensions, display and thumbnail", async () => {
    const albumDirectory = join(directory, "library", "Orientation");
    await mkdir(albumDirectory, { recursive: true });
    await sharp({
      create: {
        width: 64,
        height: 32,
        channels: 3,
        background: { r: 80, g: 30, b: 10 },
      },
    })
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toFile(join(albumDirectory, "oriented.jpg"));
    expect(await importLibrary()).toMatchObject({ imported: 1, failed: 0 });
    const cookie = await login(application, "alice");
    const detailResponse = await fetch(
      `${application.baseUrl}/api/albums/${(await application.app.get(AlbumRepository).findAlbumBySourceDir("Orientation"))?.id}`,
      { headers: { cookie } },
    );
    const detail = albumDetailSchema.parse(await detailResponse.json());
    expect(detail.media[0]).toMatchObject({ width: 32, height: 64 });
    const media = detail.media[0];
    if (media === undefined) {
      throw new Error("The imported media is missing");
    }

    for (const variant of ["file", "thumbnail"]) {
      const response = await fetch(
        `${application.baseUrl}/api/media/${media.id}/${variant}`,
        { headers: { cookie } },
      );
      const metadata = await sharp(
        Buffer.from(await response.arrayBuffer()),
      ).metadata();
      expect(metadata).toMatchObject({ width: 32, height: 64 });
    }
  });

  it("keeps favorites idempotent and isolated per user", async () => {
    await addPhoto("Voyage");
    expect(await importLibrary()).toMatchObject({ imported: 1, failed: 0 });
    const aliceCookie = await login(application, "alice");
    const bobCookie = await login(application, "bob");
    const detailResponse = await fetch(
      `${application.baseUrl}/api/albums/${(await application.app.get(AlbumRepository).findAlbumBySourceDir("Voyage"))?.id}`,
      { headers: { cookie: aliceCookie } },
    );
    const detail = albumDetailSchema.parse(await detailResponse.json());
    const media = detail.media[0];
    if (media === undefined) {
      throw new Error("The imported media is missing");
    }
    const favoriteUrl = `${application.baseUrl}/api/favorites/${media.id}`;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const response = await fetch(favoriteUrl, {
        method: "PUT",
        headers: { cookie: aliceCookie, origin: application.baseUrl },
      });
      expect(response.status).toBe(200);
      expect(favoriteStateSchema.parse(await response.json())).toEqual({
        mediaId: media.id,
        isFavorite: true,
      });
    }

    const unknown = await fetch(
      `${application.baseUrl}/api/favorites/00000000-0000-4000-8000-000000000099`,
      {
        method: "PUT",
        headers: { cookie: aliceCookie, origin: application.baseUrl },
      },
    );
    expect(unknown.status).toBe(404);

    const bobMedia = await fetch(
      `${application.baseUrl}/api/media/${media.id}`,
      {
        headers: { cookie: bobCookie },
      },
    );
    expect(mediaSchema.parse(await bobMedia.json()).isFavorite).toBe(false);

    const forbidden = await fetch(favoriteUrl, {
      method: "PUT",
      headers: {
        cookie: aliceCookie,
        origin: "https://attacker.example",
      },
    });
    expect(forbidden.status).toBe(403);

    await fetch(favoriteUrl, {
      method: "PUT",
      headers: { cookie: bobCookie, origin: application.baseUrl },
    });
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const response = await fetch(favoriteUrl, {
        method: "DELETE",
        headers: { cookie: aliceCookie, origin: application.baseUrl },
      });
      expect(favoriteStateSchema.parse(await response.json()).isFavorite).toBe(
        false,
      );
    }

    const aliceFavorites = await fetch(`${application.baseUrl}/api/favorites`, {
      headers: { cookie: aliceCookie },
    });
    const bobFavorites = await fetch(`${application.baseUrl}/api/favorites`, {
      headers: { cookie: bobCookie },
    });
    expect(
      albumDetailSchema.parse(await aliceFavorites.json()).media,
    ).toHaveLength(0);
    expect(
      albumDetailSchema.parse(await bobFavorites.json()).media,
    ).toHaveLength(1);
  });

  it("keeps album identifiers stable across repeated imports", async () => {
    for (const album of ["Été", "Ete", "!!!", "favoris"]) {
      await addPhoto(album);
    }
    expect(await importLibrary()).toMatchObject({ imported: 4, failed: 0 });
    const cookie = await login(application, "alice");
    const readAlbums = async () => {
      const response = await fetch(`${application.baseUrl}/api/albums`, {
        headers: { cookie },
      });
      return albumSummarySchema.array().parse(await response.json());
    };
    const first = await readAlbums();
    expect(new Set(first.map((album) => album.id)).size).toBe(4);
    expect(first.every((album) => album.id.length === 36)).toBe(true);
    expect(await importLibrary()).toMatchObject({ imported: 0, skipped: 4 });
    expect(await readAlbums()).toEqual(first);
  });
});
