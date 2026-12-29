import {
  type AlbumDetail,
  type AlbumSummary,
  albumDetailSchema,
  albumSummarySchema,
  apiAlbumDetailPath,
  apiAlbumsPath,
  apiMediaDetailPath,
  apiMediaRetryPath,
  type CreateAlbumInput,
  type Media,
  mediaSchema,
  type UpdateAlbumInput,
  type UpdateMediaInput,
} from "@pukapuk/contract/catalog";

import { apiCommand, apiData } from "../../../shared/api/server-client";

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

export function getMedia(request: Request, mediaId: string): Promise<Media> {
  return apiData(request, apiMediaDetailPath(mediaId), mediaSchema);
}

export function captionMedia(
  request: Request,
  mediaId: string,
  input: UpdateMediaInput,
): Promise<Media> {
  return apiData(request, apiMediaDetailPath(mediaId), mediaSchema, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
}

export function deleteAlbum(request: Request, albumId: string): Promise<void> {
  return apiCommand(request, apiAlbumDetailPath(albumId), { method: "DELETE" });
}

export function deleteMedia(request: Request, mediaId: string): Promise<void> {
  return apiCommand(request, apiMediaDetailPath(mediaId), { method: "DELETE" });
}

export function retryMedia(request: Request, mediaId: string): Promise<void> {
  return apiCommand(request, apiMediaRetryPath(mediaId), { method: "POST" });
}
