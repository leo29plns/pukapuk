import { z } from "zod";

/** Validates an RFC 4122 UUID. */
export const idSchema = z.uuid();
/** Validates an ISO date-time with an explicit offset. */
export const isoDateTimeSchema = z.iso.datetime({ offset: true });
