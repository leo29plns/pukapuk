import type { Media } from "@pukapuk/contract/catalog";

export interface Place {
  latitude: number;
  longitude: number;
}

/** Returns where a displayable medium was taken, if its camera wrote it. */
export function placeOf(media: Media): Place | null {
  return media.status === "ready" ? (media.metadata?.location ?? null) : null;
}

/** Pairs the small map of a medium with the one of its album. */
export function mapTransitionKey(albumId: string): string {
  return `map-${albumId}`;
}

/** Page of OpenStreetMap with a mark on the place. */
export function openStreetMapUrl({ latitude, longitude }: Place): string {
  const url = new URL("https://www.openstreetmap.org/");
  url.searchParams.set("mlat", String(latitude));
  url.searchParams.set("mlon", String(longitude));
  url.hash = `map=16/${latitude}/${longitude}`;
  return url.href;
}

/**
 * Gathers the points closer to each other than `distance`, so that their
 * pictures do not overlap. Each group is placed on its first point.
 */
export function groupPoints<T extends { x: number; y: number }>(
  points: readonly T[],
  distance: number,
): T[][] {
  const groups: [T, ...T[]][] = [];
  for (const point of points) {
    const group = groups.find(
      ([{ x, y }]) => Math.hypot(x - point.x, y - point.y) < distance,
    );
    if (group === undefined) {
      groups.push([point]);
    } else {
      group.push(point);
    }
  }
  return groups;
}
