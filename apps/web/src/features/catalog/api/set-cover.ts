import {
  albumSummarySchema,
  apiAlbumDetailPath,
  type UpdateAlbumInput,
} from "@pukapuk/contract/catalog";

import { apiData } from "../../../shared/api/client";

export async function setCover(
  albumId: string,
  coverMediaId: string,
): Promise<void> {
  const input: UpdateAlbumInput = { coverMediaId };
  await apiData(undefined, apiAlbumDetailPath(albumId), albumSummarySchema, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
}
