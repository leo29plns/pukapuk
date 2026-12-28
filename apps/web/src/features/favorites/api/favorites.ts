import { type AlbumDetail, albumDetailSchema } from "@pukapuk/shared/catalog";
import { apiFavoritesPath } from "@pukapuk/shared/favorites";

import { apiData } from "../../../shared/api/server-client";

export function getFavorites(request: Request): Promise<AlbumDetail> {
  return apiData(request, apiFavoritesPath(), albumDetailSchema);
}
