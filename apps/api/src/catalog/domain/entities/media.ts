import { type Media, mediaSchema } from "@pukapuk/shared";

import type { MediaRecord } from "./gallery.js";

export function toMedia(media: MediaRecord, isFavorite: boolean): Media {
  return mediaSchema.parse({
    id: media.id,
    albumId: media.albumId,
    kind: media.kind,
    width: media.width,
    height: media.height,
    durationMs: media.kind === "photo" ? null : media.durationMs,
    takenAt: media.takenAt,
    position: media.position,
    isFavorite,
    status: media.status,
  });
}
