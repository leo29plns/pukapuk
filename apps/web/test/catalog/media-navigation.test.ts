import { describe, expect, it } from "vitest";

import {
  cameFromCollection,
  locateMedia,
  swipeDirection,
  windowAround,
} from "../../src/features/catalog/lib/navigation";
import { photo } from "../helpers/fixtures";

describe("media navigation", () => {
  const media = ["a", "b", "c"].map((id) => photo(id));

  it("finds the neighbors and stops at both ends", () => {
    expect(locateMedia(media, "b")).toEqual({
      index: 1,
      media: media[1],
      previous: media[0],
      next: media[2],
    });
    expect(locateMedia(media, "a")?.previous).toBeUndefined();
    expect(locateMedia(media, "c")?.next).toBeUndefined();
    expect(locateMedia(media, "missing")).toBeNull();
  });

  it("keeps a full window around an item", () => {
    const items = [0, 1, 2, 3, 4, 5, 6];
    expect(windowAround(items, 3, 3)).toEqual([2, 3, 4]);
    expect(windowAround(items, 0, 3)).toEqual([0, 1, 2]);
    expect(windowAround(items, 6, 3)).toEqual([4, 5, 6]);
    expect(windowAround(items, 1, 99)).toEqual(items);
  });

  it("tells a horizontal swipe from a tap or a vertical scroll", () => {
    const start = { x: 100, y: 100 };
    expect(swipeDirection(start, { x: 20, y: 105 })).toBe("next");
    expect(swipeDirection(start, { x: 180, y: 105 })).toBe("previous");
    expect(swipeDirection(start, { x: 180, y: 300 })).toBeNull();
    expect(swipeDirection(start, { x: 120, y: 100 })).toBeNull();
  });

  it("recognizes a visit coming from the same collection", () => {
    const origin = "https://gallery.test";
    const from = (referrer: string) =>
      cameFromCollection("/favourites", referrer, origin);
    expect(from(`${origin}/favourites`)).toBe(true);
    expect(from(`${origin}/favourites/map`)).toBe(true);
    expect(from(`${origin}/albums/1`)).toBe(false);
    expect(from("https://other.test/favourites")).toBe(false);
    expect(from("")).toBe(false);
  });
});
