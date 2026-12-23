import { describe, expect, it } from "vitest";

import {
  adjacentIndex,
  mediaNeighbors,
  swipeDirection,
} from "../src/features/catalog/elements/viewer-utils.js";
import { photo, video } from "./fixtures.js";

describe("viewer navigation", () => {
  const media = [
    photo("00000000-0000-4000-8000-000000000001"),
    video("00000000-0000-4000-8000-000000000002"),
    photo("00000000-0000-4000-8000-000000000003"),
  ];

  it("wraps previous and next links at album boundaries", () => {
    expect(mediaNeighbors(media, media[0]?.id ?? "")).toMatchObject({
      index: 0,
      previous: { id: media[2]?.id },
      next: { id: media[1]?.id },
    });
    expect(mediaNeighbors(media, media[2]?.id ?? "")).toMatchObject({
      index: 2,
      previous: { id: media[1]?.id },
      next: { id: media[0]?.id },
    });
    expect(() => mediaNeighbors(media, "missing")).toThrow("not found");
  });

  it("distinguishes horizontal swipes from vertical scrolling", () => {
    expect(swipeDirection({ x: 100, y: 100 }, { x: 20, y: 105 })).toBe("next");
    expect(swipeDirection({ x: 20, y: 100 }, { x: 100, y: 105 })).toBe(
      "previous",
    );
    expect(swipeDirection({ x: 100, y: 100 }, { x: 110, y: 20 })).toBeNull();
    expect(swipeDirection({ x: 100, y: 100 }, { x: 120, y: 100 })).toBeNull();
  });

  it("clamps reel keyboard navigation to available slides", () => {
    expect(adjacentIndex(0, 3, -1)).toBe(0);
    expect(adjacentIndex(0, 3, 1)).toBe(1);
    expect(adjacentIndex(2, 3, 1)).toBe(2);
    expect(() => adjacentIndex(0, 0, 1)).toThrow("positive");
  });
});
