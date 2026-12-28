import { albumDetailSchema, type Media } from "@pukapuk/contract/catalog";

import { apiData } from "../../../shared/api/client";

/** What the filmstrip shows of a medium. */
export type FilmstripItem = Pick<Media, "id" | "kind">;

/**
 * Returns every medium the viewer can show, in order.
 *
 * @param source API path of the album or of the favorites.
 */
export async function getFilmstrip(source: string): Promise<FilmstripItem[]> {
  const { media } = await apiData(undefined, source, albumDetailSchema);
  return media
    .filter(({ status }) => status === "ready")
    .map(({ id, kind }) => ({ id, kind }));
}
