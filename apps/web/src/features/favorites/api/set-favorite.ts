import {
  apiFavoritePath,
  favoriteStateSchema,
} from "@pukapuk/contract/favorites";

import { apiData } from "../../../shared/api/client";

export async function setFavorite(
  mediaId: string,
  favorite: boolean,
): Promise<boolean> {
  const { isFavorite } = await apiData(
    apiFavoritePath(mediaId),
    favoriteStateSchema,
    { method: favorite ? "PUT" : "DELETE" },
  );
  return isFavorite;
}
