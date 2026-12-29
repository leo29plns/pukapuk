import {
  albumPath,
  mediaPath,
  type VideoMedia,
} from "@pukapuk/contract/catalog";
import { idSchema } from "@pukapuk/contract/common";

import { getMedia } from "../../features/catalog/api/albums";
import {
  locateMedia,
  type MediaPosition,
} from "../../features/catalog/lib/navigation";
import { type Collection, orNull, readyOnly } from "./collection";

export interface ViewerPage {
  collection: Collection;
  position: MediaPosition;
}

export interface ReelsPage {
  collection: Collection;
  videos: VideoMedia[];
}

/** Finds a displayable medium of a collection, or null. */
export function viewerPage(
  source: Collection | null,
  mediaId = "",
): ViewerPage | null {
  const collection = source === null ? null : readyOnly(source);
  const position = locateMedia(collection?.album.media ?? [], mediaId);
  return collection === null || position === null
    ? null
    : { collection, position };
}

/** Finds the videos of a collection, or null if `mediaId` is not one of them. */
export function reelsPage(
  source: Collection | null,
  mediaId = "",
): ReelsPage | null {
  if (source === null) {
    return null;
  }
  const collection = readyOnly(source);
  const videos = collection.album.media.filter((item) => item.kind === "video");
  return videos.some(({ id }) => id === mediaId)
    ? { collection, videos }
    : null;
}

/** Where a medium still lives once it is no longer a favorite, or null. */
export async function albumPathOfMedia(
  request: Request,
  mediaId = "",
): Promise<string | null> {
  if (!idSchema.safeParse(mediaId).success) {
    return null;
  }
  const media = await orNull(getMedia(request, mediaId));
  return media === null ? null : mediaPath(albumPath(media.albumId), media);
}
