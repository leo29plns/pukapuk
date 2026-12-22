import { z } from "zod";

import { idSchema, isoDateTimeSchema } from "./primitives.js";

const mediaBaseSchema = z.object({
  id: idSchema,
  albumId: idSchema,
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  takenAt: isoDateTimeSchema.nullable(),
  position: z.number().int().nonnegative(),
  isFavorite: z.boolean(),
});

export const photoMediaSchema = mediaBaseSchema.extend({
  kind: z.literal("photo"),
  durationMs: z.null(),
});

export const videoMediaSchema = mediaBaseSchema.extend({
  kind: z.literal("video"),
  durationMs: z.number().int().nonnegative(),
});

export const mediaSchema = z.discriminatedUnion("kind", [
  photoMediaSchema,
  videoMediaSchema,
]);

export const favoriteStateSchema = z.object({
  mediaId: idSchema,
  isFavorite: z.boolean(),
});

export type PhotoMedia = z.infer<typeof photoMediaSchema>;
export type VideoMedia = z.infer<typeof videoMediaSchema>;
export type Media = z.infer<typeof mediaSchema>;
export type FavoriteState = z.infer<typeof favoriteStateSchema>;
