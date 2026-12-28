import type { Media } from "@pukapuk/contract/catalog";

export interface Point {
  x: number;
  y: number;
}

/** A medium with the ones around it; there is none past either end. */
export interface MediaPosition {
  index: number;
  media: Media;
  previous: Media | undefined;
  next: Media | undefined;
}

export function locateMedia(
  media: readonly Media[],
  mediaId: string,
): MediaPosition | null {
  const index = media.findIndex((item) => item.id === mediaId);
  const current = media[index];
  return current === undefined
    ? null
    : {
        index,
        media: current,
        previous: media[index - 1],
        next: media[index + 1],
      };
}

/** Returns at most `size` consecutive items, centered on `index` if possible. */
export function windowAround<T>(
  items: readonly T[],
  index: number,
  size: number,
): T[] {
  const lastStart = Math.max(0, items.length - size);
  const start = Math.min(lastStart, Math.max(0, index - Math.floor(size / 2)));
  return items.slice(start, start + size);
}

export type Direction = "previous" | "next";

/** Returns the direction of a mostly horizontal swipe, or null for a tap. */
export function swipeDirection(
  start: Point,
  end: Point,
  threshold = 50,
): Direction | null {
  const deltaX = end.x - start.x;
  if (
    Math.abs(deltaX) < threshold ||
    Math.abs(deltaX) < Math.abs(end.y - start.y)
  ) {
    return null;
  }
  return deltaX > 0 ? "previous" : "next";
}

/** Tells whether the browser history leads back to the collection or its map. */
export function cameFromCollection(
  collectionPath: string,
  referrer: string,
  origin: string,
): boolean {
  if (!URL.canParse(referrer)) {
    return false;
  }
  const url = new URL(referrer);
  return (
    url.origin === origin &&
    [collectionPath, `${collectionPath}/carte`].includes(url.pathname)
  );
}
