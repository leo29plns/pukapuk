import { describe, expect, it } from "vitest";

import {
  mediaTileSpan,
  type TileSpan,
} from "../../src/features/catalog/lib/mosaic";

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
  });

  it.each([3, 6])(
    "leave no hole before the last row for 1 to 50 media in %i columns",
    (columnCount) => {
      for (let count = 1; count <= 50; count += 1) {
        const spans = Array.from({ length: count }, (_, index) =>
          mediaTileSpan(index, columnCount, count),
        );
        expect(simulateDensePlacement(spans, columnCount)).toEqual([]);
      }
    },
  );
});
