import {
  addMediaResponseSchema,
  apiAlbumMediaPath,
} from "@pukapuk/contract/catalog";

import { ApiRequestError, apiUpload } from "../../../shared/api/client";
import type { UploadFailure, UploadTask } from "../lib/upload-queue.svelte";

export function uploadMedia(
  albumId: string,
  file: File,
  onProgress: (progress: number) => void,
): UploadTask {
  const { promise, cancel } = apiUpload(
    apiAlbumMediaPath(albumId),
    file,
    addMediaResponseSchema,
    (loaded, total) => onProgress(loaded / total),
  );
  return {
    cancel,
    result: promise.then((response) => ({
      duplicate: [response].flat().every((item) => item.duplicate),
    })),
  };
}

export function uploadFailure(error: unknown): UploadFailure {
  if (error instanceof ApiRequestError && error.status === 415) {
    return "unsupported";
  }
  if (error instanceof ApiRequestError && error.status === 413) {
    return "too-large";
  }
  return "unavailable";
}
