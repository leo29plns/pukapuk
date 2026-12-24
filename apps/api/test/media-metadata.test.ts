import { mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { photoTakenAt } from "../src/catalog/infrastructure/media-metadata.js";

async function jpegWithExifDate(): Promise<Buffer> {
  const jpeg = await sharp({
    create: {
      width: 16,
      height: 16,
      channels: 3,
      background: "navy",
    },
  })
    .jpeg()
    .toBuffer();
  const tiff = Buffer.alloc(64);
  tiff.write("II", 0, "ascii");
  tiff.writeUInt16LE(42, 2);
  tiff.writeUInt32LE(8, 4);
  tiff.writeUInt16LE(1, 8);
  tiff.writeUInt16LE(0x8769, 10);
  tiff.writeUInt16LE(4, 12);
  tiff.writeUInt32LE(1, 14);
  tiff.writeUInt32LE(26, 18);
  tiff.writeUInt32LE(0, 22);
  tiff.writeUInt16LE(1, 26);
  tiff.writeUInt16LE(0x9003, 28);
  tiff.writeUInt16LE(2, 30);
  tiff.writeUInt32LE(20, 32);
  tiff.writeUInt32LE(44, 36);
  tiff.writeUInt32LE(0, 40);
  tiff.write("2011:03:01 10:53:40\0", 44, "binary");
  const payload = Buffer.concat([Buffer.from("Exif\0\0", "binary"), tiff]);
  const app1 = Buffer.alloc(4);
  app1.writeUInt16BE(0xffe1, 0);
  app1.writeUInt16BE(payload.length + 2, 2);
  return Buffer.concat([jpeg.subarray(0, 2), app1, payload, jpeg.subarray(2)]);
}

describe("photo metadata", () => {
  it("reads and normalizes the EXIF capture date", async () => {
    const directory = await mkdtemp(join(tmpdir(), "pukapuk-exif-"));
    try {
      const source = join(directory, "source.jpg");
      await writeFile(source, await jpegWithExifDate());
      await expect(photoTakenAt(source)).resolves.toBe(
        new Date("2011-03-01T10:53:40").toISOString(),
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
