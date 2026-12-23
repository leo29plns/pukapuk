import { z } from "zod";

import { mediaSchema } from "./media.js";
import { idSchema, isoDateTimeSchema, slugSchema } from "./primitives.js";

/** Validates the public summary of an album. */
export const albumSummarySchema = z.object({
  id: idSchema,
  title: z.string().trim().min(1).max(200),
  slug: slugSchema,
  coverMedia: mediaSchema.nullable(),
  mediaCount: z.number().int().nonnegative(),
  isVirtual: z.boolean(),
  createdAt: isoDateTimeSchema,
});

/** Validates an album summary with its ordered media. */
export const albumDetailSchema = albumSummarySchema.extend({
  media: z.array(mediaSchema),
});

/** Public album summary returned by the API. */
export type AlbumSummary = z.infer<typeof albumSummarySchema>;
/** Album summary with its ordered media. */
export type AlbumDetail = z.infer<typeof albumDetailSchema>;
