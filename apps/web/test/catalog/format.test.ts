import { describe, expect, it } from "vitest";

import { formatDuration } from "../../src/features/catalog/lib/format";
import { catalogMessages } from "../../src/features/catalog/messages";

describe("formats", () => {
  it("formats durations", () => {
    expect(formatDuration(0)).toBe("0:00");
    expect(formatDuration(65_000)).toBe("1:05");
    expect(formatDuration(3_661_000)).toBe("1:01:01");
  });

  it("agrees the item count, where only French says that zero is singular", () => {
    const counts = [0, 1, 2];
    expect(counts.map(catalogMessages("fr-CA").items)).toEqual([
      "0 élément",
      "1 élément",
      "2 éléments",
    ]);
    expect(counts.map(catalogMessages("en-GB").items)).toEqual([
      "0 items",
      "1 item",
      "2 items",
    ]);
  });
});
