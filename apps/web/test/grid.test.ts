import { describe, expect, it } from "vitest";

import {
  formatDuration,
  mediaTileSpan,
  planMediaGrid,
} from "../src/features/catalog/elements/grid.js";
import { photo, video } from "./fixtures.js";

describe("media grid", () => {
  it("adapts regular tile spans to orientation", () => {
    expect(mediaTileSpan(photo("photo-landscape", 1200, 800), 3, 3)).toEqual({
      columns: 2,
      rows: 1,
    });
    expect(mediaTileSpan(photo("photo-portrait", 800, 1200), 4, 3)).toEqual({
      columns: 1,
      rows: 2,
    });
    expect(mediaTileSpan(video("video-square", 800, 800), 0, 3)).toEqual({
      columns: 2,
      rows: 2,
    });
    expect(mediaTileSpan(photo("photo-single"), 0, 1)).toEqual({
      columns: 1,
      rows: 1,
    });
    expect(() => mediaTileSpan(photo("photo-invalid"), 0, 0)).toThrow(
      "positive integer",
    );
    expect(() => planMediaGrid([], 0)).toThrow("positive integer");
  });

  it.each([3, 6])(
    "keeps %i-column placements ordered, bounded and without overlap",
    (columnCount) => {
      const media = Array.from({ length: 24 }, (_, index) =>
        index % 3 === 0
          ? video(`media-${index}`, 1920, 1080)
          : photo(
              `media-${index}`,
              index % 2 === 0 ? 800 : 1200,
              index % 2 === 0 ? 1200 : 800,
            ),
      );
      const planned = planMediaGrid(media, columnCount);
      const occupied = new Set<string>();
      let previousPosition = -1;

      for (const tile of planned) {
        const position =
          (tile.rowStart - 1) * columnCount + tile.columnStart - 1;
        expect(position).toBeGreaterThan(previousPosition);
        previousPosition = position;
        expect(tile.columnStart).toBeGreaterThanOrEqual(1);
        expect(tile.columnStart + tile.columns - 1).toBeLessThanOrEqual(
          columnCount,
        );
        for (let row = 0; row < tile.rows; row += 1) {
          for (let column = 0; column < tile.columns; column += 1) {
            const cell = `${tile.rowStart + row}:${tile.columnStart + column}`;
            expect(occupied.has(cell)).toBe(false);
            occupied.add(cell);
          }
        }
      }
      expect(planned.map((tile) => tile.media.id)).toEqual(
        media.map((item) => item.id),
      );
    },
  );

  it("formats video durations", () => {
    expect(formatDuration(0)).toBe("0:00");
    expect(formatDuration(65_000)).toBe("1:05");
    expect(formatDuration(3_661_000)).toBe("1:01:01");
  });
});
