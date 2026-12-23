import { readFile, stat } from "node:fs/promises";

import exifr from "exifr";
import { z } from "zod";

export const validDate = (value: unknown): Date | null => {
  if (!(value instanceof Date) && typeof value !== "string") {
    return null;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

export async function photoTakenAt(sourcePath: string): Promise<string> {
  let excerpt: unknown;
  try {
    excerpt = await exifr.parse(await readFile(sourcePath), [
      "DateTimeOriginal",
      "CreateDate",
    ]);
  } catch {
    excerpt = undefined;
  }
  const parsed = z
    .object({
      DateTimeOriginal: z.unknown().optional(),
      CreateDate: z.unknown().optional(),
    })
    .passthrough()
    .safeParse(excerpt ?? {});
  const tags = parsed.success ? parsed.data : {};
  const takenAt =
    validDate(tags.DateTimeOriginal) ??
    validDate(tags.CreateDate) ??
    (await stat(sourcePath)).mtime;
  return takenAt.toISOString();
}
