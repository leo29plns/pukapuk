import { type AlbumDetail, idSchema, type User } from "@pukapuk/shared";

import { getAlbum } from "../../features/catalog/api/albums";
import { currentUser } from "../../features/identity/api/session";
import { ApiRequestError } from "../../shared/api/client";

export type AlbumPageLoad =
  | { status: "ok"; user: User; album: AlbumDetail }
  | { status: "unauthenticated"; user: null }
  | { status: "not-found" | "error"; user: User | null };

export async function loadAlbumPage(
  request: Request,
  albumId: string,
): Promise<AlbumPageLoad> {
  let user: User | null;
  try {
    user = await currentUser(request);
  } catch {
    return { status: "error", user: null };
  }
  if (user === null) {
    return { status: "unauthenticated", user: null };
  }
  if (!idSchema.safeParse(albumId).success) {
    return { status: "not-found", user };
  }

  try {
    const album = await getAlbum(request, albumId);
    return { status: "ok", user, album };
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) {
      return { status: "not-found", user };
    }
    return { status: "error", user };
  }
}
