import { readFile, stat } from "node:fs/promises";

// The default import is deliberate: the namespace of this CommonJS package has no
// `load` in native ESM, which is what the built server runs.
import ExifReader from "exifreader";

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

async function exifTakenAt(sourcePath: string): Promise<Date | null> {
  const bytes = await readFile(sourcePath);
  try {
    const tags = ExifReader.load(bytes);
    return (
      exifDate(
        tags.DateTimeOriginal?.description,
        tags.OffsetTimeOriginal?.description,
      ) ??
      exifDate(
        tags.DateTimeDigitized?.description,
        tags.OffsetTimeDigitized?.description,
      )
    );
  } catch {
    // No readable metadata: many shared pictures have none.
    return null;
  }
}

/** Capture date of a photo, or the modification date of its file. */
export async function photoTakenAt(sourcePath: string): Promise<string> {
  const takenAt =
    (await exifTakenAt(sourcePath)) ?? (await stat(sourcePath)).mtime;
  return takenAt.toISOString();
}
