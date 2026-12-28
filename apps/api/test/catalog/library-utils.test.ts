import { describe, expect, it } from "vitest";

import { mediaKind } from "../../src/catalog/domain/media-kind.js";

describe("library utilities", () => {
  it("recognizes supported extensions case-insensitively", () => {
    expect(mediaKind("PHOTO.JPG")).toBe("photo");
    expect(mediaKind("photo.heic")).toBe("photo");
    expect(mediaKind("movie.MOV")).toBe("video");
    expect(mediaKind("movie.hevc")).toBe("video");
    expect(mediaKind("notes.txt")).toBeNull();
  });
});
