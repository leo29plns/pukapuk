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

export function getAlbum(
  request: Request,
  albumId: string,
): Promise<AlbumDetail> {
  return apiData(request, apiAlbumDetailPath(albumId), albumDetailSchema);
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
  albumId: string,
  input: UpdateAlbumInput,
): Promise<AlbumDetail> {
  return apiData(request, apiAlbumDetailPath(albumId), albumDetailSchema, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
}

export function deleteAlbum(
  request: Request,
  albumId: string,
): Promise<Response> {
  return apiRequest(request, apiAlbumDetailPath(albumId), { method: "DELETE" });
}

export function deleteMedia(
  request: Request,
  mediaId: string,
): Promise<Response> {
  return apiRequest(request, apiMediaDetailPath(mediaId), { method: "DELETE" });
}
