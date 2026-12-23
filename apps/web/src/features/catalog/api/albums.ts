import {
  type AlbumDetail,
  type AlbumSummary,
  albumDetailSchema,
  albumSummarySchema,
  apiAlbumDetailPath,
  apiAlbumsPath,
  apiMediaDetailPath,
  type CreateAlbumInput,
  type UpdateAlbumInput,
} from "@pukapuk/shared";

import { apiData, apiRequest } from "../../../shared/api/server-client";

export function listAlbums(request: Request): Promise<AlbumSummary[]> {
  return apiData(request, apiAlbumsPath(), albumSummarySchema.array());
}

export function getAlbum(request: Request, slug: string): Promise<AlbumDetail> {
  return apiData(request, apiAlbumDetailPath(slug), albumDetailSchema);
}

export function createAlbum(
  request: Request,
  input: CreateAlbumInput,
): Promise<AlbumSummary> {
  return apiData(request, apiAlbumsPath(), albumSummarySchema, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
}

export function updateAlbum(
  request: Request,
  slug: string,
  input: UpdateAlbumInput,
): Promise<AlbumDetail> {
  return apiData(request, apiAlbumDetailPath(slug), albumDetailSchema, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
}

export function deleteAlbum(request: Request, slug: string): Promise<Response> {
  return apiRequest(request, apiAlbumDetailPath(slug), { method: "DELETE" });
}

export function deleteMedia(
  request: Request,
  mediaId: string,
): Promise<Response> {
  return apiRequest(request, apiMediaDetailPath(mediaId), { method: "DELETE" });
}
