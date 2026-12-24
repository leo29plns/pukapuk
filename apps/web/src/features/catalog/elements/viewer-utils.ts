import type { Media } from "@pukapuk/shared";

export interface Point {
  x: number;
  y: number;
}

export function mediaNeighbors(media: Media[], mediaId: string) {
  const index = media.findIndex((item) => item.id === mediaId);
  if (index < 0 || media.length === 0) {
    throw new Error("Media not found in album");
  }
  const previous = media[(index - 1 + media.length) % media.length];
  const next = media[(index + 1) % media.length];
  if (previous === undefined || next === undefined) {
    throw new Error("Media not found in album");
  }
  return { index, previous, next };
}

export function swipeDirection(
  start: Point,
  end: Point,
  threshold = 50,
): "previous" | "next" | null {
  const deltaX = end.x - start.x;
  const deltaY = end.y - start.y;
  if (Math.abs(deltaX) < threshold || Math.abs(deltaX) < Math.abs(deltaY)) {
    return null;
  }
  return deltaX > 0 ? "previous" : "next";
}

export function adjacentIndex(
  current: number,
  length: number,
  delta: number,
): number {
  if (length <= 0) {
    throw new Error("The slide count must be positive");
  }
  return Math.min(length - 1, Math.max(0, current + delta));
}

export function sameOriginReferrerPath(
  referrer: string,
  origin: string,
): string | null {
  if (referrer === "") {
    return null;
  }
  try {
    const url = new URL(referrer);
    return url.origin === origin ? url.pathname : null;
  } catch {
    return null;
  }
}

export function viewerComesFromAlbum(
  albumPath: string,
  referrerPath: string | null,
  storedAlbumPath: string | null,
): boolean {
  if (referrerPath === albumPath) {
    return true;
  }
  return (
    storedAlbumPath === albumPath &&
    (referrerPath === null || referrerPath.startsWith(`${albumPath}/`))
  );
}

export function isWithinVideoControls(
  videoBottom: number,
  clientY: number,
  controlsHeight = 48,
): boolean {
  return clientY >= videoBottom - controlsHeight;
}

export function formatMediaDate(takenAt: string | null): string {
  if (takenAt === null) {
    return "";
  }
  const date = new Date(takenAt);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(date);
}
