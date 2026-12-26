import { z } from "zod";

/** Validates an RFC 4122 UUID. */
export const idSchema = z.uuid();
/** Validates an ISO date-time with an explicit offset. */
export const isoDateTimeSchema = z.iso.datetime({ offset: true });
/** Validates a display username. */
export const usernameSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .regex(/^[\p{L}\p{N}._-]+$/u);

export const NOTE_MAX_LENGTH = 500;

/** Free text written about an album or a medium; an empty one is removed. */
export const noteInputSchema = z
  .string()
  // Forms send the line breaks of Windows.
  .transform((text) => text.replaceAll("\r\n", "\n").trim())
  .pipe(z.string().max(NOTE_MAX_LENGTH))
  .transform((text) => (text === "" ? null : text))
  .nullable();
