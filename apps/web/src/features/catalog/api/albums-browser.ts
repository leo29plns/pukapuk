import {
  type AddMediaResponse,
  type AlbumDetail,
  addMediaResponseSchema,
  albumDetailSchema,
  apiAlbumDetailPath,
  apiAlbumMediaPath,
} from "@pukapuk/shared";

import {
  type ApiUploadTask,
  apiData,
  apiUpload,
} from "../../../shared/api/client";

export function getBrowserAlbum(albumId: string): Promise<AlbumDetail> {
  return apiData(undefined, apiAlbumDetailPath(albumId), albumDetailSchema);
}

export function addMedia(
  albumId: string,
  file: File,
  onProgress?: (loaded: number, total: number) => void,
): ApiUploadTask<AddMediaResponse> {
  return apiUpload(
    apiAlbumMediaPath(albumId),
    file,
    addMediaResponseSchema,
    onProgress,
  );
}
