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

export function getBrowserAlbum(slug: string): Promise<AlbumDetail> {
  return apiData(undefined, apiAlbumDetailPath(slug), albumDetailSchema);
}

export function addMedia(
  slug: string,
  file: File,
  onProgress?: (loaded: number, total: number) => void,
): ApiUploadTask<AddMediaResponse> {
  return apiUpload(
    apiAlbumMediaPath(slug),
    file,
    addMediaResponseSchema,
    onProgress,
  );
}
