import {
  albumSummarySchema,
  apiAlbumDetailPath,
  type UpdateAlbumInput,
} from "@pukapuk/contract/catalog";

import { apiData, jsonBody } from "../../../shared/api/client";

export async function setCover(
  albumId: string,
  coverMediaId: string,
): Promise<void> {
  const input: UpdateAlbumInput = { coverMediaId };
  await apiData(
    apiAlbumDetailPath(albumId),
    albumSummarySchema,
    jsonBody("PATCH", input),
  );
}
