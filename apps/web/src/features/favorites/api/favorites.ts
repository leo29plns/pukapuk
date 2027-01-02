import { type AlbumDetail, albumDetailSchema } from "@pukapuk/contract/catalog";
import { apiFavoritesPath } from "@pukapuk/contract/favorites";

import { apiData } from "../../../shared/api/server-client";
import { favoritesMessages } from "../messages";

/** Returns the favorites as an album, named in the language of the page. */
export async function getFavorites(
  request: Request,
  locale: string,
): Promise<AlbumDetail> {
  const album = await apiData(request, apiFavoritesPath(), albumDetailSchema);
  return { ...album, title: favoritesMessages(locale).title };
}
