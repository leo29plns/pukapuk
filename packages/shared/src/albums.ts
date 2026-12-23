import { z } from "zod";

import { mediaSchema } from "./media.js";
import { idSchema, isoDateTimeSchema, slugSchema } from "./primitives.js";

export const createAlbumInputSchema = z.object({
  title: z.string().trim().min(1).max(200),
});

export const updateAlbumInputSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    coverMediaId: idSchema.nullable().optional(),
  })
  .refine(
    (input) => input.title !== undefined || input.coverMediaId !== undefined,
    {
      message: "At least one album field must be provided",
    },
  );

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
export type CreateAlbumInput = z.infer<typeof createAlbumInputSchema>;
export type UpdateAlbumInput = z.infer<typeof updateAlbumInputSchema>;
