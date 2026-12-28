import { describe, expect, it } from "vitest";

import { isInternalPath } from "../../src/common/index.js";

const albumId = "00000000-0000-4000-8000-000000000010";

describe("internal paths", () => {
  it("accepts only paths of the application", () => {
    expect(isInternalPath(`/albums/${albumId}?media=1`)).toBe(true);
    expect(isInternalPath("https://example.com")).toBe(false);
    expect(isInternalPath("//example.com")).toBe(false);
    expect(isInternalPath("/\\example.com")).toBe(false);
    expect(isInternalPath(`albums/${albumId}`)).toBe(false);
    expect(isInternalPath("/albums/\u0000")).toBe(false);
  });
});
