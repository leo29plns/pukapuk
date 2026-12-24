import { describe, expect, it } from "vitest";

import { mediaKind } from "../src/catalog/domain/media-kind.js";
import { slugBase, uniqueSlug } from "../src/catalog/domain/slug.js";
import {
  InvalidRangeError,
  resolveRange,
} from "../src/catalog/presentation/range.js";

describe("library utilities", () => {
  it("normalizes accents, empty names, reserved slugs and collisions", () => {
    expect(slugBase("Été à Paris")).toBe("ete-a-paris");
    expect(slugBase("!!!")).toBe("album");
    expect(slugBase("favoris")).toBe("favoris-album");
    expect(uniqueSlug("Été", ["ete", "ete-2"])).toBe("ete-3");
    expect(uniqueSlug("x".repeat(140), ["x".repeat(120)])).toHaveLength(120);
  });

  it("recognizes supported extensions case-insensitively", () => {
    expect(mediaKind("PHOTO.JPG")).toBe("photo");
    expect(mediaKind("photo.heic")).toBe("photo");
    expect(mediaKind("movie.MOV")).toBe("video");
    expect(mediaKind("movie.hevc")).toBe("video");
    expect(mediaKind("notes.txt")).toBeNull();
  });
});

describe("byte ranges", () => {
  it("resolves full, bounded, open and suffix ranges", () => {
    expect(resolveRange(undefined, 1000)).toBeNull();
    expect(resolveRange("bytes=0-99", 1000)).toEqual({ start: 0, end: 99 });
    expect(resolveRange("bytes=100-", 1000)).toEqual({ start: 100, end: 999 });
    expect(resolveRange("bytes=-100", 1000)).toEqual({ start: 900, end: 999 });
    expect(resolveRange("bytes=-2000", 1000)).toEqual({ start: 0, end: 999 });
    expect(resolveRange("bytes=999-9999", 1000)).toEqual({
      start: 999,
      end: 999,
    });
  });

  it("rejects malformed, multiple and unsatisfiable ranges", () => {
    for (const header of [
      "bytes=",
      "bytes=-0",
      "bytes=1000-",
      "items=0-1",
      "bytes=0-1,3-4",
      "bytes=5-4",
    ]) {
      expect(() => resolveRange(header, 1000)).toThrow(InvalidRangeError);
    }
    expect(() => resolveRange("bytes=0-0", 0)).toThrow(InvalidRangeError);
  });
});
