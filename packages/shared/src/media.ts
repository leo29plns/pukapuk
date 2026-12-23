import { z } from "zod";

import { idSchema, isoDateTimeSchema } from "./primitives.js";

export const mediaStatusSchema = z.enum(["processing", "ready", "failed"]);

const mediaBaseSchema = z.object({
  id: idSchema,
  albumId: idSchema,
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  takenAt: isoDateTimeSchema.nullable(),
  position: z.number().int().nonnegative(),
  isFavorite: z.boolean(),
  status: mediaStatusSchema.default("ready"),
});

/** Validates a photo and its absence of duration. */
export const photoMediaSchema = mediaBaseSchema.extend({
  kind: z.literal("photo"),
  durationMs: z.null(),
});

/** Validates a video and its duration in milliseconds. */
export const videoMediaSchema = mediaBaseSchema.extend({
  kind: z.literal("video"),
  durationMs: z.number().int().nonnegative(),
});

/** Validates any photo or video returned by the API. */
export const mediaSchema = z.discriminatedUnion("kind", [
  photoMediaSchema,
  videoMediaSchema,
]);

export const addMediaResultSchema = z.object({
  media: mediaSchema,
  duplicate: z.boolean(),
});

export const addMediaResponseSchema = z.union([
  addMediaResultSchema,
  z.array(addMediaResultSchema),
]);

/** Validates a favorite state change. */
export const favoriteStateSchema = z.object({
  mediaId: idSchema,
  isFavorite: z.boolean(),
});

/** Photo returned by the API. */
export type PhotoMedia = z.infer<typeof photoMediaSchema>;
/** Video returned by the API. */
export type VideoMedia = z.infer<typeof videoMediaSchema>;
/** Photo or video returned by the API. */
export type Media = z.infer<typeof mediaSchema>;
export type AddMediaResult = z.infer<typeof addMediaResultSchema>;
export type AddMediaResponse = z.infer<typeof addMediaResponseSchema>;
/** Favorite state of one media item. */
export type FavoriteState = z.infer<typeof favoriteStateSchema>;
/** Processing state of one media item. */
export type MediaStatus = z.infer<typeof mediaStatusSchema>;
