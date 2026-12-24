import { readFile, stat } from "node:fs/promises";

import * as ExifReader from "exifreader";
import { z } from "zod";

export const validDate = (value: unknown): Date | null => {
  if (!(value instanceof Date) && typeof value !== "string") {
    return null;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const exifDate = (value: unknown): string | null => {
  if (
    typeof value !== "object" ||
    value === null ||
    !("description" in value)
  ) {
    return null;
  }
  const description = value.description;
  if (typeof description !== "string") {
    return null;
  }
  const normalized = description.replace(
    /^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/,
    "$1-$2-$3T$4:$5:$6",
  );
  const date = validDate(normalized);
  return date?.toISOString() ?? null;
};

export async function photoTakenAt(sourcePath: string): Promise<string> {
  let tags: unknown;
  try {
    const bytes = new Uint8Array(await readFile(sourcePath));
    tags = ExifReader.load(bytes, {
      includeTags: { exif: ["DateTimeOriginal", "CreateDate"] },
    });
  } catch {
    tags = undefined;
  }
  const parsed = z
    .object({
      DateTimeOriginal: z.unknown().optional(),
      CreateDate: z.unknown().optional(),
    })
    .passthrough()
    .safeParse(tags ?? {});
  const parsedTags = parsed.success ? parsed.data : {};
  const takenAt =
    validDate(exifDate(parsedTags.DateTimeOriginal)) ??
    validDate(exifDate(parsedTags.CreateDate)) ??
    (await stat(sourcePath)).mtime;
  return takenAt.toISOString();
}
