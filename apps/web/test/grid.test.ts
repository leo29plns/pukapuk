import { describe, expect, it } from "vitest";

import {
  formatDuration,
  mediaTileSpan,
  planMediaGrid,
  type TileSpan,
} from "../src/features/catalog/elements/grid.js";
import { photo, video } from "./fixtures.js";

function simulateDensePlacement(spans: TileSpan[], columnCount: number) {
  const occupied = new Set<string>();
  let rowCount = 0;
  for (const span of spans) {
    let placed = false;
    for (let row = 0; !placed; row += 1) {
      for (let column = 0; column + span.columns <= columnCount; column += 1) {
        let fits = true;
        for (let rowOffset = 0; rowOffset < span.rows && fits; rowOffset += 1) {
          for (
            let columnOffset = 0;
            columnOffset < span.columns;
            columnOffset += 1
          ) {
            if (occupied.has(`${row + rowOffset}:${column + columnOffset}`)) {
              fits = false;
              break;
            }
          }
        }
        if (fits) {
          for (let rowOffset = 0; rowOffset < span.rows; rowOffset += 1) {
            for (
              let columnOffset = 0;
              columnOffset < span.columns;
              columnOffset += 1
            ) {
              occupied.add(`${row + rowOffset}:${column + columnOffset}`);
            }
          }
          rowCount = Math.max(rowCount, row + span.rows);
          placed = true;
          break;
        }
      }
    }
  }
  const holes: string[] = [];
  for (let row = 0; row < rowCount - 1; row += 1) {
    for (let column = 0; column < columnCount; column += 1) {
      if (!occupied.has(`${row}:${column}`)) {
        holes.push(`${row}:${column}`);
      }
    }
  }
  return holes;
}

describe("media grid", () => {
  it("alternates the large tile side in blocks of six", () => {
    expect(mediaTileSpan(0, 3, 6)).toEqual({ columns: 2, rows: 2 });
    expect(mediaTileSpan(1, 3, 6)).toEqual({ columns: 1, rows: 1 });
    expect(mediaTileSpan(6, 3, 12)).toEqual({ columns: 1, rows: 1 });
    expect(mediaTileSpan(7, 3, 12)).toEqual({ columns: 2, rows: 2 });
    expect(mediaTileSpan(12, 6, 18)).toEqual({ columns: 2, rows: 2 });
  });

  it("keeps the incomplete last block and single column in 1x1", () => {
    for (let index = 6; index < 11; index += 1) {
      expect(mediaTileSpan(index, 3, 11)).toEqual({ columns: 1, rows: 1 });
    }
    expect(mediaTileSpan(0, 1, 12)).toEqual({ columns: 1, rows: 1 });
    expect(mediaTileSpan(7, 1, 12)).toEqual({ columns: 1, rows: 1 });
    expect(() => mediaTileSpan(0, 0, 1)).toThrow("positive integer");
    expect(() => planMediaGrid([], 0)).toThrow("positive integer");
  });

  it.each([3, 6])(
    "leave no hole before the last row for 1 to 50 media in %i columns",
    (columnCount) => {
      for (let count = 1; count <= 50; count += 1) {
        const media = Array.from({ length: count }, (_, index) =>
          index % 3 === 0
            ? video(`media-${index}`, 1920, 1080)
            : photo(`media-${index}`),
        );
        const planned = planMediaGrid(media, columnCount);
        expect(planned.map((tile) => tile.media.id)).toEqual(
          media.map((item) => item.id),
        );
        for (const tile of planned) {
          expect(tile.columns).toBeGreaterThanOrEqual(1);
          expect(tile.columns).toBeLessThanOrEqual(Math.min(2, columnCount));
          expect(tile.rows).toBeGreaterThanOrEqual(1);
          expect(tile.rows).toBeLessThanOrEqual(2);
        }
        expect(
          simulateDensePlacement(
            planned.map((tile) => ({
              columns: tile.columns,
              rows: tile.rows,
            })),
            columnCount,
          ),
        ).toEqual([]);
      }
    },
  );

  it("formats video durations", () => {
    expect(formatDuration(0)).toBe("0:00");
    expect(formatDuration(65_000)).toBe("1:05");
    expect(formatDuration(3_661_000)).toBe("1:01:01");
  });
});
