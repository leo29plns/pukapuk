import { type AlbumDetail, albumDetailSchema } from "@pukapuk/contract/catalog";
import { apiFavoritesPath } from "@pukapuk/contract/favorites";

import { apiData } from "../../../shared/api/server-client";

export function getFavorites(request: Request): Promise<AlbumDetail> {
  return apiData(request, apiFavoritesPath(), albumDetailSchema);
}
