import { mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { photoTakenAt } from "../src/catalog/infrastructure/media-metadata.js";

const sourcePhoto = () =>
  sharp({
    create: { width: 16, height: 16, channels: 3, background: "navy" },
  }).jpeg();

describe("photo metadata", () => {
  it("reads and normalizes the EXIF capture date", async () => {
    const directory = await mkdtemp(join(tmpdir(), "pukapuk-exif-"));
    try {
      const source = join(directory, "source.jpg");
      await sourcePhoto()
        .withExif({ IFD2: { DateTimeOriginal: "2011:03:01 10:53:40" } })
        .toFile(source);
      await expect(photoTakenAt(source)).resolves.toBe(
        new Date("2011-03-01T10:53:40").toISOString(),
      );
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it("applies the time zone written by the phone", async () => {
    const directory = await mkdtemp(join(tmpdir(), "pukapuk-exif-"));
    try {
      const source = join(directory, "source.jpg");
      await sourcePhoto()
        .withExif({
          IFD2: {
            DateTimeOriginal: "2026:07:14 23:30:00",
            OffsetTimeOriginal: "+02:00",
          },
        })
        .toFile(source);
      await expect(photoTakenAt(source)).resolves.toBe(
        "2026-07-14T21:30:00.000Z",
      );
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it("uses the file modification date when metadata is unreadable", async () => {
    const directory = await mkdtemp(join(tmpdir(), "pukapuk-exif-"));
    try {
      const source = join(directory, "source.jpg");
      await writeFile(source, "not a JPEG");
      const expected = (await stat(source)).mtime.toISOString();
      await expect(photoTakenAt(source)).resolves.toBe(expected);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
});
