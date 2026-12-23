import { describe, expect, it } from "vitest";

import {
  albumPath,
  apiAlbumMediaPath,
  apiFavoritePath,
  apiMediaFilePath,
  apiMediaThumbnailPath,
  favoritesPath,
  isInternalPath,
  loginPath,
  mediaPath,
  reelsPath,
} from "../src/index.js";

const mediaId = "00000000-0000-4000-8000-000000000001";

describe("path constructors", () => {
  it("builds album, media, reels and API routes", () => {
    expect(albumPath("week-end")).toBe("/albums/week-end");
    expect(mediaPath("week-end", mediaId)).toBe(`/albums/week-end/${mediaId}`);
    expect(reelsPath("week-end", mediaId)).toBe(
      `/albums/week-end/reels/${mediaId}`,
    );
    expect(favoritesPath()).toBe("/albums/favoris");
    expect(apiAlbumMediaPath("week-end")).toBe("/api/albums/week-end/media");
    expect(apiMediaFilePath(mediaId)).toBe(`/api/media/${mediaId}/file`);
    expect(apiMediaThumbnailPath(mediaId)).toBe(
      `/api/media/${mediaId}/thumbnail`,
    );
    expect(apiFavoritePath(mediaId)).toBe(`/api/media/${mediaId}/favorite`);
  });

  it("encodes dynamic segments and login targets", () => {
    expect(albumPath("album été")).toBe("/albums/album%20%C3%A9t%C3%A9");
    expect(loginPath("/albums/week-end")).toBe(
      "/login?next=%2Falbums%2Fweek-end",
    );
  });

  it("accepts only internal next paths", () => {
    expect(isInternalPath("/albums/week-end?media=1")).toBe(true);
    expect(isInternalPath("https://example.com")).toBe(false);
    expect(isInternalPath("//example.com")).toBe(false);
    expect(isInternalPath("/\\example.com")).toBe(false);
    expect(isInternalPath("albums/week-end")).toBe(false);
    expect(isInternalPath("/albums/\u0000")).toBe(false);
    expect(() => loginPath("https://example.com")).toThrow(
      "The next path must be internal",
    );
  });
});
