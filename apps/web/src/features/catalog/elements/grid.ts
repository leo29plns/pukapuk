import type { Media } from "@pukapuk/shared";

export interface TileSpan {
  columns: 1 | 2;
  rows: 1 | 2;
}

export interface PlannedTile extends TileSpan {
  media: Media;
  columnStart: number;
  rowStart: number;
}

const pattern: readonly TileSpan[] = [
  { columns: 2, rows: 2 },
  { columns: 1, rows: 1 },
  { columns: 1, rows: 1 },
  { columns: 1, rows: 2 },
  { columns: 2, rows: 1 },
  { columns: 1, rows: 1 },
  { columns: 2, rows: 1 },
  { columns: 1, rows: 2 },
];

export function mediaTileSpan(
  media: Media,
  index: number,
  columnCount: number,
): TileSpan {
  if (!Number.isInteger(columnCount) || columnCount < 1) {
    throw new Error("The column count must be a positive integer");
  }
  if (columnCount === 1) {
    return { columns: 1, rows: 1 };
  }
  const base = pattern[index % pattern.length] ?? { columns: 1, rows: 1 };
  const landscape = media.width > media.height;
  const portrait = media.height > media.width;
  if (landscape && base.rows > base.columns) {
    return { columns: 2, rows: 1 };
  }
  if (portrait && base.columns > base.rows) {
    return { columns: 1, rows: 2 };
  }
  return base;
}

export function planMediaGrid(
  media: Media[],
  columnCount: number,
): PlannedTile[] {
  if (!Number.isInteger(columnCount) || columnCount < 1) {
    throw new Error("The column count must be a positive integer");
  }
  const occupied = new Set<string>();
  const planned: PlannedTile[] = [];
  let cursor = 0;

  const fits = (position: number, span: TileSpan): boolean => {
    const row = Math.floor(position / columnCount);
    const column = position % columnCount;
    if (column + span.columns > columnCount) {
      return false;
    }
    for (let rowOffset = 0; rowOffset < span.rows; rowOffset += 1) {
      for (
        let columnOffset = 0;
        columnOffset < span.columns;
        columnOffset += 1
      ) {
        if (occupied.has(`${row + rowOffset}:${column + columnOffset}`)) {
          return false;
        }
      }
    }
    return true;
  };

  for (const [index, item] of media.entries()) {
    const span = mediaTileSpan(item, index, columnCount);
    while (!fits(cursor, span)) {
      cursor += 1;
    }
    const row = Math.floor(cursor / columnCount);
    const column = cursor % columnCount;
    planned.push({
      media: item,
      ...span,
      columnStart: column + 1,
      rowStart: row + 1,
    });
    for (let rowOffset = 0; rowOffset < span.rows; rowOffset += 1) {
      for (
        let columnOffset = 0;
        columnOffset < span.columns;
        columnOffset += 1
      ) {
        occupied.add(`${row + rowOffset}:${column + columnOffset}`);
      }
    }
    cursor += 1;
  }

  return planned;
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
