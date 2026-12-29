import { z } from "zod";

import { idSchema, isoDateTimeSchema } from "../common/index.js";
import { mediaSchema } from "./media-schemas.js";
import { noteInputSchema } from "./note-schema.js";

/** Order of the capture dates in an album. */
export const sortOrderSchema = z.enum(["oldest-first", "newest-first"]);

export const createAlbumInputSchema = z.object({
  title: z.string().trim().min(1).max(200),
});

export const updateAlbumInputSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    coverMediaId: idSchema.nullable().optional(),
    sortOrder: sortOrderSchema.optional(),
    note: noteInputSchema.optional(),
  })
  .refine(
    (input) => Object.values(input).some((value) => value !== undefined),
    { message: "At least one album field must be provided" },
  );

/** Validates the media to download: a form sends one value or several. */
export const albumArchiveInputSchema = z.object({
  mediaId: z.union([idSchema.transform((id) => [id]), z.array(idSchema)]),
});

/** Validates the public summary of an album. */
export const albumSummarySchema = z.object({
  id: idSchema,
  title: z.string().trim().min(1).max(200),
  coverMedia: mediaSchema.nullable(),
  mediaCount: z.number().int().nonnegative(),
  isVirtual: z.boolean(),
  sortOrder: sortOrderSchema,
  /** A few words shown at the top of the album. */
  note: z.string().nullable(),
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
export type SortOrder = z.infer<typeof sortOrderSchema>;
export type CreateAlbumInput = z.infer<typeof createAlbumInputSchema>;
export type AlbumArchiveInput = z.infer<typeof albumArchiveInputSchema>;
export type UpdateAlbumInput = z.infer<typeof updateAlbumInputSchema>;
