import { readFile, stat } from "node:fs/promises";

// The default import is deliberate: the namespace of this CommonJS package has no
// `load` in native ESM, which is what the built server runs.
import {
  type MediaMetadata,
  mediaMetadataSchema,
} from "@pukapuk/contract/catalog";
import ExifReader, { type ExpandedTags } from "exifreader";
import { type ZodType, z } from "zod";

const EXIF_DATE = /^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}:\d{2}:\d{2})/;
const EXIF_OFFSET = /^[+-]\d{2}:\d{2}$/;

/** Parses a container date and rejects what a camera without a clock writes. */
export function validDate(value: string | undefined): Date | null {
  if (value === undefined) {
    return null;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) || date.getUTCFullYear() < 1971
    ? null
    : date;
}

/** Without an offset, the date is read in the time zone of the server. */
function exifDate(value?: string, offset?: string): Date | null {
  const match = EXIF_DATE.exec(value ?? "");
  if (match === null) {
    return null;
  }
  const [, year, month, day, time] = match;
  const zone = offset !== undefined && EXIF_OFFSET.test(offset) ? offset : "";
  return validDate(`${year}-${month}-${day}T${time}${zone}`);
}

function valid<T>(schema: ZodType<T>, value: unknown): T | null {
  const result = schema.safeParse(value);
  return result.success ? result.data : null;
}

/** Drops the place a camera writes while it is looking for satellites. */
export function validLocation(
  latitude: number | undefined,
  longitude: number | undefined,
): MediaMetadata["location"] {
  return latitude === 0 && longitude === 0
    ? null
    : valid(mediaMetadataSchema.shape.location, { latitude, longitude });
}

/** Names a camera once: many models already start with their brand. */
export function cameraName(make = "", model = ""): string | null {
  const [brand, name] = [make.trim(), model.trim()];
  const full = name.toLowerCase().startsWith(brand.toLowerCase())
    ? name
    : `${brand} ${name}`;
  return full.trim() || null;
}

const rational = z
  .tuple([z.number(), z.number().positive()])
  .transform(([value, divisor]) => value / divisor)
  .pipe(z.number().positive());

/** Writes `1/120`, or seconds from a third of a second on. */
function exposureTime(value: unknown): string | null {
  const seconds = valid(rational, value);
  if (seconds === null) {
    return null;
  }
  return seconds < 0.3
    ? `1/${Math.round(1 / seconds)}`
    : String(Number(seconds.toFixed(1)));
}

const round = (value: number | null): number | null =>
  value && Number(value.toFixed(2)) ? Number(value.toFixed(2)) : null;

export interface PhotoDescription {
  takenAt: string;
  metadata: MediaMetadata;
}

/**
 * Reads what the camera wrote. The capture date falls back to the modification
 * date of the file.
 */
export async function describePhoto(
  sourcePath: string,
): Promise<PhotoDescription> {
  const [bytes, file] = await Promise.all([
    readFile(sourcePath),
    stat(sourcePath),
  ]);
  const { exif = {}, gps = {} } = readTags(bytes);
  const takenAt =
    exifDate(
      exif.DateTimeOriginal?.description,
      exif.OffsetTimeOriginal?.description,
    ) ??
    exifDate(
      exif.DateTimeDigitized?.description,
      exif.OffsetTimeDigitized?.description,
    ) ??
    file.mtime;
  return {
    takenAt: takenAt.toISOString(),
    metadata: {
      fileSize: file.size,
      camera: cameraName(exif.Make?.description, exif.Model?.description),
      lens: exif.LensModel?.description.trim() || null,
      exposureTime: exposureTime(exif.ExposureTime?.value),
      aperture: round(valid(rational, exif.FNumber?.value)),
      iso: valid(
        z.number().positive(),
        [exif.ISOSpeedRatings?.value].flat()[0],
      ),
      focalLength: round(valid(rational, exif.FocalLength?.value)),
      location: validLocation(gps.Latitude, gps.Longitude),
    },
  };
}

function readTags(bytes: Buffer): ExpandedTags {
  try {
    return ExifReader.load(bytes, { expanded: true });
  } catch {
    // No readable metadata: many shared pictures have none.
    return {};
  }
}
