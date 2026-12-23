import {
  type AlbumDetail,
  type AlbumSummary,
  albumDetailSchema,
  albumSummarySchema,
  apiAlbumDetailPath,
  apiAlbumsPath,
} from "@pukapuk/shared";

import { apiData } from "../../../shared/api/server-client";

export function listAlbums(request: Request): Promise<AlbumSummary[]> {
  return apiData(request, apiAlbumsPath(), albumSummarySchema.array());
}

export function getAlbum(request: Request, slug: string): Promise<AlbumDetail> {
  return apiData(request, apiAlbumDetailPath(slug), albumDetailSchema);
}
