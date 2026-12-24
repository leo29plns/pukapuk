import type { Media } from "@pukapuk/shared";

export interface TileSpan {
  columns: 1 | 2;
  rows: 1 | 2;
}

export interface PlannedTile extends TileSpan {
  media: Media;
}

const single: TileSpan = { columns: 1, rows: 1 };
const double: TileSpan = { columns: 2, rows: 2 };

const evenBlock: readonly TileSpan[] = [
  double,
  single,
  single,
  single,
  single,
  single,
];
const oddBlock: readonly TileSpan[] = [
  single,
  double,
  single,
  single,
  single,
  single,
];

export function mediaTileSpan(
  index: number,
  columnCount: number,
  mediaCount: number,
): TileSpan {
  if (!Number.isInteger(columnCount) || columnCount < 1) {
    throw new Error("The column count must be a positive integer");
  }
  if (columnCount === 1) {
    return single;
  }
  const blockStart = Math.floor(index / 6) * 6;
  if (mediaCount - blockStart < evenBlock.length) {
    return single;
  }
  const block = Math.floor(index / 6) % 2 === 0 ? evenBlock : oddBlock;
  return block[index - blockStart] ?? single;
}

export function planMediaGrid(
  media: Media[],
  columnCount: number,
): PlannedTile[] {
  if (!Number.isInteger(columnCount) || columnCount < 1) {
    throw new Error("The column count must be a positive integer");
  }
  return media.map((item, index) => ({
    media: item,
    ...mediaTileSpan(index, columnCount, media.length),
  }));
}

export function formatDuration(durationMs: number): string {
  const totalSeconds = Math.floor(durationMs / 1000);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  const totalMinutes = Math.floor(totalSeconds / 60);
  const minutes = String(totalMinutes % 60).padStart(2, "0");
  const hours = Math.floor(totalMinutes / 60);
  return hours > 0
    ? `${hours}:${minutes}:${seconds}`
    : `${totalMinutes}:${seconds}`;
}
