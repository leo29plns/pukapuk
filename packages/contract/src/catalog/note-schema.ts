import { z } from "zod";

export const NOTE_MAX_LENGTH = 500;

/** Free text written about an album or a medium; an empty one is removed. */
export const noteInputSchema = z
  .string()
  // Forms send the line breaks of Windows.
  .transform((text) => text.replaceAll("\r\n", "\n").trim())
  .pipe(z.string().max(NOTE_MAX_LENGTH))
  .transform((text) => (text === "" ? null : text))
  .nullable();
