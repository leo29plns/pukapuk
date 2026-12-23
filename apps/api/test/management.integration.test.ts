import { randomUUID } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  type AddMediaResponse,
  type AlbumDetail,
  type AlbumSummary,
  addMediaResponseSchema,
  albumDetailSchema,
  albumSummarySchema,
} from "@pukapuk/shared";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { ImportLibrary } from "../src/catalog/application/import-library.js";
import { AlbumRepository } from "../src/catalog/domain/ports/album-repository.js";
import { MediaRepository } from "../src/catalog/domain/ports/media-repository.js";
import {
  createTestApplication,
  type TestApplication,
} from "./helpers/test-application.js";

const password = "correct-horse";
const maxUploadBytes = 256 * 1024;

interface UploadFixture {
  bytes: Buffer;
  filename: string;
  type?: string;
}

async function photo(color: { r: number; g: number; b: number }) {
  return sharp({
    create: {
      width: 64,
      height: 32,
      channels: 3,
      background: color,
    },
  })
    .png()
    .toBuffer();
}

async function login(application: TestApplication): Promise<string> {
  const response = await fetch(`${application.baseUrl}/api/auth/login`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: application.baseUrl,
    },
    body: JSON.stringify({ username: "alice", password }),
  });
  expect(response.status).toBe(200);
  const cookie = response.headers.get("set-cookie")?.split(";")[0];
  if (cookie === undefined) {
    throw new Error("The login response did not set a session cookie");
  }
  return cookie;
}

async function createAlbum(
  application: TestApplication,
  cookie: string,
  title: string,
): Promise<AlbumSummary> {
  const response = await fetch(`${application.baseUrl}/api/albums`, {
    method: "POST",
    headers: {
      cookie,
      origin: application.baseUrl,
      "content-type": "application/json",
    },
    body: JSON.stringify({ title }),
  });
  expect(response.status).toBe(201);
  return albumSummarySchema.parse(await response.json());
}

async function upload(
  application: TestApplication,
  cookie: string,
  slug: string,
  files: UploadFixture[],
  origin: string | null = application.baseUrl,
  options: {
    accept?: string;
    next?: string;
    redirect?: "manual";
  } = {},
) {
  const form = new FormData();
  if (options.next !== undefined) {
    form.append("next", options.next);
  }
  for (const file of files) {
    form.append(
      "file",
      new Blob([Uint8Array.from(file.bytes)], {
        type: file.type ?? "image/png",
      }),
      file.filename,
    );
  }
  return fetch(`${application.baseUrl}/api/albums/${slug}/media`, {
    method: "POST",
    headers: {
      cookie,
      ...(origin === null ? {} : { origin }),
      ...(options.accept === undefined ? {} : { accept: options.accept }),
    },
    body: form,
    ...(options.redirect === undefined ? {} : { redirect: options.redirect }),
  });
}

function uploadedMedia(response: AddMediaResponse, index = 0) {
  const result = Array.isArray(response) ? response[index] : response;
  if (result === undefined) {
    throw new Error("The upload result is missing");
  }
  return result;
}

async function albumDetail(
  application: TestApplication,
  cookie: string,
  slug: string,
): Promise<AlbumDetail> {
  const response = await fetch(`${application.baseUrl}/api/albums/${slug}`, {
    headers: { cookie },
  });
  expect(response.status).toBe(200);
  return albumDetailSchema.parse(await response.json());
}

describe("album management HTTP integration", () => {
  let application: TestApplication;
  let directory: string;
  let cookie: string;

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), "pukapuk-management-"));
    application = await createTestApplication(
      join(directory, "db", "gallery.sqlite"),
      directory,
      undefined,
      maxUploadBytes,
    );
    await application.users.createUser("alice", password);
    cookie = await login(application);
  });

  afterEach(async () => {
    await application.app.close();
    await rm(directory, { recursive: true, force: true });
  });

  it("creates, renames, uploads, deduplicates, sets a cover and deletes without reimport", async () => {
    const anonymous = await fetch(`${application.baseUrl}/api/albums`, {
      method: "POST",
      headers: {
        origin: application.baseUrl,
        "content-type": "application/json",
      },
      body: JSON.stringify({ title: "Été" }),
    });
    expect(anonymous.status).toBe(401);

    const album = await createAlbum(application, cookie, "Été");
    expect(album).toMatchObject({ slug: "ete", mediaCount: 0 });
    const collision = await createAlbum(application, cookie, "Ete");
    expect(collision.slug).toBe("ete-2");

    const renamed = await fetch(`${application.baseUrl}/api/albums/ete`, {
      method: "PATCH",
      headers: {
        cookie,
        origin: application.baseUrl,
        "content-type": "application/json",
      },
      body: JSON.stringify({ title: "Vacances" }),
    });
    expect(renamed.status).toBe(200);
    expect(albumDetailSchema.parse(await renamed.json())).toMatchObject({
      title: "Vacances",
      slug: "ete",
    });

    const bytes = await photo({ r: 20, g: 40, b: 60 });
    const response = await upload(application, cookie, "ete", [
      { bytes, filename: "client-name.mp4", type: "video/mp4" },
    ]);
    expect(response.status).toBe(202);
    const accepted = uploadedMedia(
      addMediaResponseSchema.parse(await response.json()),
    );
    expect(accepted).toMatchObject({
      duplicate: false,
      media: { kind: "photo", status: "processing" },
    });
    const mediaId = accepted.media.id;

    await expect
      .poll(
        async () =>
          (await albumDetail(application, cookie, "ete")).media[0]?.status,
        { timeout: 5000 },
      )
      .toBe("ready");
    const detail = await albumDetail(application, cookie, "ete");
    expect(detail.media).toHaveLength(1);
    expect(detail.media[0]).toMatchObject({
      id: mediaId,
      width: 64,
      height: 32,
      status: "ready",
    });
    const originalPath = join(directory, "library", "ete", `${mediaId}.png`);
    expect(await readFile(originalPath)).toEqual(bytes);

    const duplicateResponse = await upload(application, cookie, "ete", [
      { bytes, filename: "duplicate.png" },
    ]);
    const duplicate = uploadedMedia(
      addMediaResponseSchema.parse(await duplicateResponse.json()),
    );
    expect(duplicate).toMatchObject({
      duplicate: true,
      media: { id: mediaId, status: "ready" },
    });
    expect((await albumDetail(application, cookie, "ete")).media).toHaveLength(
      1,
    );

    const cover = await fetch(`${application.baseUrl}/api/albums/ete`, {
      method: "PATCH",
      headers: {
        cookie,
        origin: application.baseUrl,
        "content-type": "application/json",
      },
      body: JSON.stringify({ coverMediaId: mediaId }),
    });
    expect(cover.status).toBe(200);
    expect(albumDetailSchema.parse(await cover.json()).coverMedia?.id).toBe(
      mediaId,
    );

    const removed = await fetch(`${application.baseUrl}/api/media/${mediaId}`, {
      method: "DELETE",
      headers: { cookie, origin: application.baseUrl },
    });
    expect(removed.status).toBe(204);
    expect((await albumDetail(application, cookie, "ete")).media).toHaveLength(
      0,
    );
    expect(
      (await readdir(join(directory, "trash"))).some((name) =>
        name.includes(mediaId),
      ),
    ).toBe(true);
    expect(await application.app.get(ImportLibrary).execute()).toEqual({
      imported: 0,
      skipped: 0,
      failed: 0,
    });

    const deleted = await fetch(`${application.baseUrl}/api/albums/ete`, {
      method: "DELETE",
      headers: { cookie, origin: application.baseUrl },
    });
    expect(deleted.status).toBe(204);
    expect(await application.app.get(ImportLibrary).execute()).toEqual({
      imported: 0,
      skipped: 0,
      failed: 0,
    });
    const missing = await fetch(`${application.baseUrl}/api/albums/ete`, {
      headers: { cookie },
    });
    expect(missing.status).toBe(404);
  });

  it("accepts native multiple uploads and rejects false content, oversize files and cross-origin requests", async () => {
    await createAlbum(application, cookie, "Multiple");
    const first = await photo({ r: 1, g: 2, b: 3 });
    const second = await photo({ r: 4, g: 5, b: 6 });
    const multiple = await upload(application, cookie, "multiple", [
      { bytes: first, filename: "first.png" },
      { bytes: second, filename: "second.png" },
    ]);
    expect(multiple.status).toBe(202);
    const results = addMediaResponseSchema.parse(await multiple.json());
    expect(Array.isArray(results)).toBe(true);
    expect(results).toHaveLength(2);
    await expect
      .poll(
        async () =>
          (await albumDetail(application, cookie, "multiple")).media.filter(
            (media) => media.status === "ready",
          ).length,
        { timeout: 5000 },
      )
      .toBe(2);

    const redirect = await upload(
      application,
      cookie,
      "multiple",
      [{ bytes: first, filename: "redirect.png" }],
      application.baseUrl,
      {
        accept: "text/html",
        next: "/albums/multiple/edit?upload=done",
        redirect: "manual",
      },
    );
    expect(redirect.status).toBe(303);
    expect(redirect.headers.get("location")).toBe(
      "/albums/multiple/edit?upload=done",
    );

    const external = await upload(
      application,
      cookie,
      "multiple",
      [{ bytes: first, filename: "external.png" }],
      application.baseUrl,
      {
        accept: "text/html",
        next: "https://attacker.example/after-upload",
        redirect: "manual",
      },
    );
    expect(external.status).toBe(202);
    expect(external.headers.get("location")).toBeNull();
    addMediaResponseSchema.parse(await external.json());

    const falseType = await upload(application, cookie, "multiple", [
      {
        bytes: Buffer.from("not an image"),
        filename: "fake.png",
        type: "image/png",
      },
    ]);
    expect(falseType.status).toBe(415);

    const oversize = await upload(application, cookie, "multiple", [
      {
        bytes: Buffer.alloc(maxUploadBytes + 1),
        filename: "large.png",
      },
    ]);
    expect(oversize.status).toBe(413);

    const crossOrigin = await upload(
      application,
      cookie,
      "multiple",
      [{ bytes: first, filename: "cross.png" }],
      "https://attacker.example",
    );
    expect(crossOrigin.status).toBe(403);
    expect(
      (await albumDetail(application, cookie, "multiple")).media,
    ).toHaveLength(2);
  });

  it("marks failed conversions and accepts a retry of the same content", async () => {
    await createAlbum(application, cookie, "Retry");
    const bytes = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.from("invalid png body"),
    ]);
    const response = await upload(application, cookie, "retry", [
      { bytes, filename: "broken.png" },
    ]);
    expect(response.status).toBe(202);
    const accepted = uploadedMedia(
      addMediaResponseSchema.parse(await response.json()),
    );
    await expect
      .poll(
        async () =>
          (await albumDetail(application, cookie, "retry")).media[0]?.status,
        { timeout: 5000 },
      )
      .toBe("failed");

    const retryResponse = await upload(application, cookie, "retry", [
      { bytes, filename: "retry.png" },
    ]);
    expect(retryResponse.status).toBe(202);
    const retry = uploadedMedia(
      addMediaResponseSchema.parse(await retryResponse.json()),
    );
    expect(retry).toMatchObject({
      duplicate: false,
      media: { id: accepted.media.id, status: "processing" },
    });
    await expect
      .poll(
        async () =>
          (await albumDetail(application, cookie, "retry")).media[0]?.status,
        { timeout: 5000 },
      )
      .toBe("failed");
  });

  it("resumes an interrupted processing record after restart", async () => {
    const album = await createAlbum(application, cookie, "Resume");
    const id = randomUUID();
    const now = new Date().toISOString();
    const original = join(directory, "library", "resume", `${id}.png`);
    await mkdir(join(directory, "library", "resume"), {
      recursive: true,
    });
    await writeFile(original, await photo({ r: 10, g: 20, b: 30 }));
    application.app.get(MediaRepository).create({
      id,
      albumId: album.id,
      kind: "photo",
      contentHash:
        randomUUID().replaceAll("-", "") + randomUUID().replaceAll("-", ""),
      sourcePath: `resume/${id}.png`,
      width: 1,
      height: 1,
      durationMs: null,
      takenAt: now,
      position: 0,
      createdAt: now,
      status: "processing",
      processingError: null,
    });

    await application.app.close();
    application = await createTestApplication(
      join(directory, "db", "gallery.sqlite"),
      directory,
      undefined,
      maxUploadBytes,
    );
    await expect
      .poll(
        () => application.app.get(MediaRepository).findMediaById(id)?.status,
        { timeout: 5000 },
      )
      .toBe("ready");
    expect(
      application.app.get(MediaRepository).findMediaById(id),
    ).toMatchObject({ width: 64, height: 32, status: "ready" });
    expect(
      application.app.get(AlbumRepository).findAlbumBySlug("resume"),
    ).toMatchObject({
      slug: "resume",
      coverMediaId: id,
    });
  });

  it("keeps the virtual favorites album read-only", async () => {
    for (const method of ["PATCH", "DELETE"] as const) {
      const response = await fetch(
        `${application.baseUrl}/api/albums/favoris`,
        {
          method,
          headers: {
            cookie,
            origin: application.baseUrl,
            "content-type": "application/json",
          },
          ...(method === "PATCH"
            ? { body: JSON.stringify({ title: "No" }) }
            : {}),
        },
      );
      expect(response.status).toBe(400);
    }
    const response = await upload(application, cookie, "favoris", [
      {
        bytes: await photo({ r: 1, g: 1, b: 1 }),
        filename: "favorite.png",
      },
    ]);
    expect(response.status).toBe(400);
  });
});
