import { describe, expect, it } from "vitest";

import {
  formatCount,
  formatDuration,
  formatMediaDate,
} from "../src/features/catalog/lib/format";

describe("formats", () => {
  it("formats durations", () => {
    expect(formatDuration(0)).toBe("0:00");
    expect(formatDuration(65_000)).toBe("1:05");
    expect(formatDuration(3_661_000)).toBe("1:01:01");
  });

  it("formats dates in French, in the time zone of the capture", () => {
    expect(formatMediaDate("2026-07-12T23:30:00.000Z")).toBe("12 juillet 2026");
  });

  it("agrees the item count", () => {
    expect([0, 1, 2].map(formatCount)).toEqual([
      "0 élément",
      "1 élément",
      "2 éléments",
    ]);
  });
});
