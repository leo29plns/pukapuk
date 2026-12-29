import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Readable } from "node:stream";
import { setTimeout } from "node:timers/promises";

import { LocalDisk } from "@nestjs/storage";
import { albumDetailSchema, type Media } from "@pukapuk/contract/catalog";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { ImportLibrary } from "../../src/catalog/application/library/import-library.js";
import type { MediaRecord } from "../../src/catalog/domain/entities/gallery.js";
import { AlbumRepository } from "../../src/catalog/domain/ports/album-repository.js";
import { archiveOriginals } from "../../src/catalog/presentation/http/originals-archive.js";
import {
  createTestApplication,
  type TestApplication,
} from "../helpers/test-application.js";

const TITLE = "Été à l’île";
const NAMES = ["a.jpg", "b.jpg", "plage d’été.jpg"];

describe("downloads", () => {
  let application: TestApplication;
  let directory: string;
  let cookie: string;
  let albumId: string;
  let media: Media[];
  const originals = new Map<string, Buffer>();

  const archive = (ids: readonly string[], headers = {}) =>
    fetch(`${application.baseUrl}/api/albums/${albumId}/archive`, {
      method: "POST",
      headers: { cookie, origin: application.baseUrl, ...headers },
      body: new URLSearchParams(ids.map((id) => ["mediaId", id])),
    });

  beforeAll(async () => {
    directory = await mkdtemp(join(tmpdir(), "pukapuk-download-"));
    const folder = join(directory, "library", TITLE);
    await mkdir(folder, { recursive: true });
    for (const [index, name] of NAMES.entries()) {
      const bytes = await sharp({
        create: {
          width: 20,
          height: 20,
          channels: 3,
          background: { r: index * 90, g: 20, b: 20 },
        },
      })
        .jpeg()
        .toBuffer();
      originals.set(name, bytes);
      await writeFile(join(folder, name), bytes);
    }
    application = await createTestApplication(":memory:", directory);
    await application.users.createUser("alice", "correct horse");
    const login = await fetch(`${application.baseUrl}/api/auth/login`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: application.baseUrl,
      },
      body: JSON.stringify({ username: "alice", password: "correct horse" }),
    });
    cookie = login.headers.get("set-cookie")?.split(";")[0] ?? "";
    await application.app.get(ImportLibrary).execute();
    const album = await application.app
      .get(AlbumRepository)
      .findAlbumBySourceDir(TITLE);
    albumId = album?.id ?? "";
    const detail = await fetch(`${application.baseUrl}/api/albums/${albumId}`, {
      headers: { cookie },
    });
    media = albumDetailSchema.parse(await detail.json()).media;
  });

  afterAll(async () => {
    await application.app.close();
    await rm(directory, { recursive: true, force: true });
  });

  it("gives back every original untouched, under its own name", async () => {
    const received = new Map<string, Buffer>();
    for (const { id } of media) {
      const response = await fetch(
        `${application.baseUrl}/api/media/${id}/original`,
        { headers: { cookie } },
      );
      expect(response.headers.get("content-type")).toBe("image/jpeg");
      const disposition = response.headers.get("content-disposition") ?? "";
      expect(disposition).toMatch(/^attachment/);
      const name =
        /filename\*=UTF-8''(.*)$/.exec(disposition)?.[1] ??
        /filename="(.*)"/.exec(disposition)?.[1] ??
        "";
      received.set(
        decodeURIComponent(name),
        Buffer.from(await response.arrayBuffer()),
      );
    }
    expect(received).toEqual(originals);
  });

  it("requires a session", async () => {
    const original = await fetch(
      `${application.baseUrl}/api/media/${media[0]?.id}/original`,
    );
    expect(original.status).toBe(401);
    expect((await archive([media[0]?.id ?? ""], { cookie: "" })).status).toBe(
      401,
    );
  });

  it("packs several originals, and sends a single one as it is", async () => {
    const several = await archive(media.map(({ id }) => id));
    expect(several.status).toBe(200);
    expect(several.headers.get("content-type")).toBe("application/zip");
    expect(
      decodeURIComponent(several.headers.get("content-disposition") ?? ""),
    ).toContain(`${TITLE}.zip`);
    const zip = Buffer.from(await several.arrayBuffer());
    // Stored without compression, so the originals are in it as they are.
    for (const [name, bytes] of originals) {
      expect(zip.includes(Buffer.from(name)), name).toBe(true);
      expect(zip.includes(bytes), name).toBe(true);
    }

    const single = await archive([media[0]?.id ?? ""]);
    expect(single.headers.get("content-type")).toBe("image/jpeg");
  });

  it("accepts a very large selection, but only media of the album", async () => {
    const strangers = Array.from({ length: 5000 }, () => randomUUID());
    const mixed = await archive([...strangers, media[0]?.id ?? ""]);
    expect(mixed.status).toBe(200);
    expect(mixed.headers.get("content-type")).toBe("image/jpeg");
    expect((await archive(strangers.slice(0, 2))).status).toBe(400);
    expect((await archive([])).status).toBe(400);
  });

  it("breaks the download when an original is missing, instead of a short file", async () => {
    await rm(join(directory, "library", TITLE, "b.jpg"));
    await expect(
      archive(media.map(({ id }) => id)).then((response) =>
        response.arrayBuffer(),
      ),
    ).rejects.toThrow();
    await writeFile(
      join(directory, "library", TITLE, "b.jpg"),
      originals.get("b.jpg") ?? "",
    );
  });
});

describe("archive", () => {
  it("opens one original at a time, and none once the download stops", async () => {
    const root = await mkdtemp(join(tmpdir(), "pukapuk-archive-"));
    try {
      const disk = new LocalDisk({ root });
      const media = ["a", "b"].map(
        (name) =>
          ({
            sourcePath: `Été/${name}.jpg`,
            takenAt: null,
            createdAt: "2026-01-02T03:04:05.000Z",
            metadata: null,
          }) as MediaRecord,
      );
      for (const { sourcePath } of media) {
        await disk.put(`library/${sourcePath}`, Buffer.alloc(3_000_000));
      }
      const bodies: Readable[] = [];
      const get = disk.get.bind(disk);
      disk.get = async (key, options) => {
        const file = await get(key, options);
        bodies.push(file.body);
        return file;
      };

      const stream = archiveOriginals(disk, "Été", media).getStream();
      await once(stream, "readable");
      // Whoever downloads is slow: the second file waits.
      await setTimeout(100);
      expect(bodies).toHaveLength(1);
      stream.destroy();
      await setTimeout(100);
      expect(bodies.map(({ destroyed }) => destroyed)).toEqual([true]);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
