import {
  type AlbumDetail,
  albumDetailSchema,
  apiAlbumDetailPath,
  slugSchema,
  type User,
} from "@pukapuk/shared";

import { ApiRequestError, apiData, currentUser } from "./api";

export type AlbumPageLoad =
  | { status: "ok"; user: User; album: AlbumDetail }
  | { status: "unauthenticated"; user: null }
  | { status: "not-found" | "error"; user: User | null };

export async function loadAlbumPage(
  request: Request,
  slug: string,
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
  if (!slugSchema.safeParse(slug).success) {
    return { status: "not-found", user };
  }

  try {
    const album = await apiData(
      request,
      apiAlbumDetailPath(slug),
      albumDetailSchema,
    );
    return { status: "ok", user, album };
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) {
      return { status: "not-found", user };
    }
    return { status: "error", user };
  }
}
