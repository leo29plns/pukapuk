import { z } from "zod";

import { mediaSchema } from "./media.js";
import { idSchema, isoDateTimeSchema, slugSchema } from "./primitives.js";

export const albumSummarySchema = z.object({
  id: idSchema,
  title: z.string().trim().min(1).max(200),
  slug: slugSchema,
  coverMedia: mediaSchema.nullable(),
  mediaCount: z.number().int().nonnegative(),
  isVirtual: z.boolean(),
  createdAt: isoDateTimeSchema,
});

export const albumDetailSchema = albumSummarySchema.extend({
  media: z.array(mediaSchema),
});

export type AlbumSummary = z.infer<typeof albumSummarySchema>;
export type AlbumDetail = z.infer<typeof albumDetailSchema>;
