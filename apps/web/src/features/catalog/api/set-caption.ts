import {
  apiMediaDetailPath,
  mediaSchema,
  type UpdateMediaInput,
} from "@pukapuk/contract/catalog";

import { apiData, jsonBody } from "../../../shared/api/client";

/** Returns the caption as the server keeps it. */
export async function setCaption(
  mediaId: string,
  input: UpdateMediaInput,
): Promise<string | null> {
  const media = await apiData(apiMediaDetailPath(mediaId), mediaSchema, {
    ...jsonBody("PATCH", input),
    // The text may be sent while the page closes.
    keepalive: true,
  });
  return media.caption;
}
