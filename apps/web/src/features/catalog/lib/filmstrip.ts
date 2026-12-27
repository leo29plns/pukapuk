/** Space on each side of the current thumbnail, as a part of a thumbnail. */
export const CURRENT_GAP = 0.18;

/** Thumbnails kept ready on each side of the visible ones. */
const MARGIN = 12;

export interface FilmstripView {
  /** Scroll position; at 0, the first thumbnail is in the middle. */
  scrollLeft: number;
  width: number;
  /** Distance between two thumbnails. */
  pitch: number;
}

/** Returns the thumbnails to draw: from `first` up to `last`, not included. */
export function visibleRange(
  { scrollLeft, width, pitch }: FilmstripView,
  count: number,
): { first: number; last: number } {
  const middle = scrollLeft / pitch;
  const half = width / pitch / 2 + MARGIN;
  const last = Math.min(count, Math.max(0, Math.ceil(middle + half) + 1));
  return {
    first: Math.min(last, Math.max(0, Math.floor(middle - half))),
    last,
  };
}

/** How far a thumbnail moves aside for the current one. */
export function gapBefore(position: number, current: number): number {
  return Math.sign(position - current) * CURRENT_GAP + CURRENT_GAP;
}
