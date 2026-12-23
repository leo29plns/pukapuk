import { z } from "zod";

/** Validates an RFC 4122 UUID. */
export const idSchema = z.uuid();
/** Validates a stable URL slug. */
export const slugSchema = z
  .string()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
/** Validates an ISO date-time with an explicit offset. */
export const isoDateTimeSchema = z.iso.datetime({ offset: true });
/** Validates a display username. */
export const usernameSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .regex(/^[\p{L}\p{N}._-]+$/u);
