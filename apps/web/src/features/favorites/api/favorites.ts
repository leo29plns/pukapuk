import {
  type AlbumDetail,
  albumDetailSchema,
  apiFavoritesPath,
} from "@pukapuk/shared";

import { apiData } from "../../../shared/api/server-client";

export function getFavorites(request: Request): Promise<AlbumDetail> {
  return apiData(request, apiFavoritesPath(), albumDetailSchema);
}
