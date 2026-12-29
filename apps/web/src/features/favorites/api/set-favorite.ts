import {
  apiFavoritePath,
  favoriteStateSchema,
} from "@pukapuk/contract/favorites";

import { ApiRequestError, apiRequest } from "../../../shared/api/client";

export async function setFavorite(
  mediaId: string,
  favorite: boolean,
): Promise<boolean> {
  const path = apiFavoritePath(mediaId);
  const response = await apiRequest(undefined, path, {
    method: favorite ? "PUT" : "DELETE",
  });
  if (!response.ok) {
    throw new ApiRequestError(response.status, path);
  }
  return favoriteStateSchema.parse(await response.json()).isFavorite;
}
