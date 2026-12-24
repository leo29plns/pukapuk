import { describe, expect, it } from "vitest";

import { mediaKind } from "../src/catalog/domain/media-kind.js";
import { resolveRange } from "../src/catalog/presentation/range.js";

describe("library utilities", () => {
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

  it("ignores what HTTP lets a server ignore", () => {
    for (const header of [
      "bytes=",
      "items=0-1",
      "bytes=0-1,3-4",
      "bytes=5-4",
    ]) {
      expect(resolveRange(header, 1000)).toBeNull();
    }
  });

  it("reports ranges outside of the file", () => {
    expect(resolveRange("bytes=-0", 1000)).toBe("unsatisfiable");
    expect(resolveRange("bytes=1000-", 1000)).toBe("unsatisfiable");
    expect(resolveRange("bytes=0-0", 0)).toBe("unsatisfiable");
  });
});
