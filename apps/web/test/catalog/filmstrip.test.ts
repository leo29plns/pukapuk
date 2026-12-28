import { describe, expect, it } from "vitest";

import {
  CURRENT_GAP,
  gapBefore,
  visibleRange,
} from "../../src/features/catalog/lib/filmstrip";

describe("filmstrip", () => {
  const width = 400;
  const pitch = 40;
  const at = (position: number) => ({
    scrollLeft: position * pitch,
    width,
    pitch,
  });

  it("draws the thumbnails around the middle, wherever it is", () => {
    const { first, last } = visibleRange(at(1000), 5000);
    expect(first).toBeLessThan(1000 - width / pitch / 2);
    expect(last).toBeGreaterThan(1000 + width / pitch / 2);
    expect(last - first).toBeLessThan(50);
  });

  it("stops at both ends, even when Safari bounces past them", () => {
    expect(visibleRange(at(0), 5000).first).toBe(0);
    expect(visibleRange(at(-100), 5000)).toEqual({ first: 0, last: 0 });
    expect(visibleRange(at(4999), 5000).last).toBe(5000);
    expect(visibleRange(at(0), 3)).toEqual({ first: 0, last: 3 });
  });

  it("leaves the same space on both sides of the current one", () => {
    expect(gapBefore(4, 5)).toBe(0);
    expect(gapBefore(5, 5)).toBe(CURRENT_GAP);
    expect(gapBefore(6, 5)).toBe(2 * CURRENT_GAP);
  });
});
