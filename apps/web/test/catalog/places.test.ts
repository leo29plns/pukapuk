import { describe, expect, it } from "vitest";

import {
  formatExposure,
  formatFileSize,
} from "../../src/features/catalog/lib/format";
import {
  groupPoints,
  openStreetMapUrl,
  placeOf,
} from "../../src/features/catalog/lib/places";
import { metadata, photo } from "../helpers/fixtures";

const id = "00000000-0000-4000-8000-000000000030";
const location = { latitude: 41.92, longitude: 8.74 };

describe("places", () => {
  it("only places what can be displayed", () => {
    const media = { ...photo(id), metadata: { ...metadata(), location } };
    expect(placeOf(media)).toEqual(location);
    expect(placeOf({ ...media, status: "failed" })).toBeNull();
    expect(placeOf(photo(id))).toBeNull();
  });

  it("links to the place on OpenStreetMap", () => {
    expect(openStreetMapUrl(location)).toBe(
      "https://www.openstreetmap.org/?mlat=41.92&mlon=8.74#map=16/41.92/8.74",
    );
  });

  it("gathers the points that would overlap", () => {
    const points = [
      { id: "a", x: 0, y: 0 },
      { id: "b", x: 100, y: 0 },
      { id: "c", x: 30, y: 30 },
    ];
    const ids = groupPoints(points, 50).map((group) =>
      group.map((point) => point.id),
    );
    expect(ids).toEqual([["a", "c"], ["b"]]);
  });
});

describe("metadata", () => {
  it("writes sizes and camera settings as their reader does", () => {
    expect(formatFileSize(2_340_000, "fr")).toMatch(/^2,3\sMo$/);
    expect(formatFileSize(1_500_000_000, "fr")).toMatch(/^1,5\sGo$/);
    expect(formatFileSize(2_340_000, "en")).toBe("2.3 MB");
    const exposure = {
      ...metadata(),
      exposureTime: "1/120",
      aperture: 1.6,
      iso: 64,
    };
    expect(formatExposure(exposure, "fr")).toBe("1/120 s · ƒ/1,6 · ISO 64");
    expect(formatExposure(exposure, "en")).toBe("1/120 s · ƒ/1.6 · ISO 64");
    expect(formatExposure({ ...metadata(), exposureTime: "0.5" }, "fr")).toBe(
      "0,5 s",
    );
    expect(formatExposure(metadata(), "fr")).toBe("");
  });
});
