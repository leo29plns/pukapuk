import { z } from "zod";

import { idSchema } from "../common/index.js";

/** Validates a favorite state change. */
export const favoriteStateSchema = z.object({
  mediaId: idSchema,
  isFavorite: z.boolean(),
});

/** Favorite state of one media item. */
export type FavoriteState = z.infer<typeof favoriteStateSchema>;
