import { describe, expect, it } from "vitest";

import {
  adjacentIndex,
  formatMediaDate,
  isWithinVideoControls,
  mediaNeighbors,
  sameOriginReferrerPath,
  swipeDirection,
  viewerComesFromAlbum,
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

  it("keeps only same-origin referrer paths", () => {
    expect(
      sameOriginReferrerPath(
        "https://gallery.test/albums/ete",
        "https://gallery.test",
      ),
    ).toBe("/albums/ete");
    expect(sameOriginReferrerPath("", "https://gallery.test")).toBeNull();
    expect(
      sameOriginReferrerPath(
        "https://other.test/albums/ete",
        "https://gallery.test",
      ),
    ).toBeNull();
    expect(
      sameOriginReferrerPath("not a url", "https://gallery.test"),
    ).toBeNull();
  });

  it("detects viewer navigation coming from the album", () => {
    expect(viewerComesFromAlbum("/albums/ete", "/albums/ete", null)).toBe(true);
    expect(
      viewerComesFromAlbum("/albums/ete", "/albums/ete/photo-1", "/albums/ete"),
    ).toBe(true);
    expect(viewerComesFromAlbum("/albums/ete", null, "/albums/ete")).toBe(true);
    expect(viewerComesFromAlbum("/albums/ete", null, null)).toBe(false);
    expect(
      viewerComesFromAlbum("/albums/ete", "/albums/autre", "/albums/ete"),
    ).toBe(false);
    expect(
      viewerComesFromAlbum("/albums/ete", "/albums/ete/photo-1", null),
    ).toBe(false);
    expect(viewerComesFromAlbum("/albums/ete", "/", "/albums/ete")).toBe(false);
  });

  it("distinguishes video body from its native control bar", () => {
    expect(isWithinVideoControls(800, 780)).toBe(true);
    expect(isWithinVideoControls(800, 752)).toBe(true);
    expect(isWithinVideoControls(800, 751)).toBe(false);
    expect(isWithinVideoControls(800, 400)).toBe(false);
    expect(isWithinVideoControls(800, 790, 24)).toBe(true);
    expect(isWithinVideoControls(800, 770, 24)).toBe(false);
  });

  it("formats the media date in French and ignores missing dates", () => {
    expect(formatMediaDate("2026-07-12T14:30:00.000Z")).toBe("12 juillet 2026");
    expect(formatMediaDate("2026-01-01T00:00:00.000Z")).toBe("1 janvier 2026");
    expect(formatMediaDate(null)).toBe("");
    expect(formatMediaDate("not-a-date")).toBe("");
  });
});
