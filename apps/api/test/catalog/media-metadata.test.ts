import { mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import sharp from "sharp";
import { describe, expect, it } from "vitest";

import {
  cameraName,
  describePhoto,
  validLocation,
} from "../../src/catalog/infrastructure/processing/media-metadata.js";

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
      await expect(describePhoto(source)).resolves.toHaveProperty(
        "takenAt",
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
      await expect(describePhoto(source)).resolves.toHaveProperty(
        "takenAt",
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
      await expect(describePhoto(source)).resolves.toHaveProperty(
        "takenAt",
        expected,
      );
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it("reads the camera, its settings and the place", async () => {
    const directory = await mkdtemp(join(tmpdir(), "pukapuk-exif-"));
    try {
      const source = join(directory, "source.jpg");
      await sourcePhoto()
        .withExif({
          IFD0: { Make: "Apple", Model: "iPhone 12 mini" },
          IFD2: {
            ExposureTime: "1/120",
            FNumber: "16/10",
            FocalLength: "42/10",
            ISOSpeedRatings: "64",
          },
          IFD3: {
            GPSLatitudeRef: "S",
            GPSLatitude: "33/1 51/1 2448/100",
            GPSLongitudeRef: "E",
            GPSLongitude: "151/1 12/1 5472/100",
          },
        })
        .toFile(source);
      const { metadata } = await describePhoto(source);
      expect(metadata).toMatchObject({
        fileSize: (await stat(source)).size,
        camera: "Apple iPhone 12 mini",
        lens: null,
        exposureTime: "1/120",
        aperture: 1.6,
        focalLength: 4.2,
        iso: 64,
      });
      expect(metadata.location?.latitude).toBeCloseTo(-33.8568, 4);
      expect(metadata.location?.longitude).toBeCloseTo(151.2152, 4);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it("ignores a place that cannot be one", () => {
    expect(validLocation(0, 0)).toBeNull();
    expect(validLocation(91, 2)).toBeNull();
    expect(validLocation(undefined, undefined)).toBeNull();
    expect(validLocation(0, 2)).toEqual({ latitude: 0, longitude: 2 });
  });

  it("names a camera once", () => {
    expect(cameraName("Canon", "Canon EOS R6")).toBe("Canon EOS R6");
    expect(cameraName("NIKON", "Z 6")).toBe("NIKON Z 6");
    expect(cameraName()).toBeNull();
  });
});
