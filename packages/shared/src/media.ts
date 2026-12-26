import { z } from "zod";

import { idSchema, isoDateTimeSchema, noteInputSchema } from "./primitives.js";

export const mediaStatusSchema = z.enum(["processing", "ready", "failed"]);

/** What the camera wrote in a file. Everything but the size may be missing. */
export const mediaMetadataSchema = z.object({
  /** Size of the original, in bytes. */
  fileSize: z.number().int().nonnegative(),
  camera: z.string().nullable(),
  lens: z.string().nullable(),
  /** Such as `1/120`, in seconds. */
  exposureTime: z.string().nullable(),
  /** The f-number. */
  aperture: z.number().positive().nullable(),
  iso: z.number().positive().nullable(),
  /** In millimeters. */
  focalLength: z.number().positive().nullable(),
  location: z
    .object({
      latitude: z.number().min(-90).max(90),
      longitude: z.number().min(-180).max(180),
    })
    .nullable(),
});

const mediaBaseSchema = z.object({
  id: idSchema,
  albumId: idSchema,
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  takenAt: isoDateTimeSchema.nullable(),
  /** Null until the original has been read. */
  metadata: mediaMetadataSchema.nullable(),
  position: z.number().int().nonnegative(),
  isFavorite: z.boolean(),
  status: mediaStatusSchema.default("ready"),
  caption: z.string().nullable(),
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

export const updateMediaInputSchema = z.object({ caption: noteInputSchema });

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
export type UpdateMediaInput = z.infer<typeof updateMediaInputSchema>;
export type AddMediaResult = z.infer<typeof addMediaResultSchema>;
export type AddMediaResponse = z.infer<typeof addMediaResponseSchema>;
export type MediaMetadata = z.infer<typeof mediaMetadataSchema>;
/** Favorite state of one media item. */
export type FavoriteState = z.infer<typeof favoriteStateSchema>;
/** Processing state of one media item. */
export type MediaStatus = z.infer<typeof mediaStatusSchema>;
