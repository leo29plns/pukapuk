import { describe, expect, it } from "vitest";

import {
  albumEditPath,
  albumPath,
  apiAlbumMediaPath,
  apiFavoritePath,
  apiMediaFilePath,
  apiMediaRetryPath,
  apiMediaThumbnailPath,
  favoritesPath,
  isInternalPath,
  loginPath,
  mediaPath,
  viewerPath,
} from "../src/index.js";

const albumId = "00000000-0000-4000-8000-000000000010";
const mediaId = "00000000-0000-4000-8000-000000000001";

describe("path constructors", () => {
  it("builds album, media, reels and API routes", () => {
    expect(albumPath(albumId)).toBe(`/albums/${albumId}`);
    expect(viewerPath(albumPath(albumId), mediaId)).toBe(
      `/albums/${albumId}/${mediaId}`,
    );
    expect(mediaPath(favoritesPath(), { id: mediaId, kind: "photo" })).toBe(
      `/favoris/${mediaId}`,
    );
    expect(mediaPath(albumPath(albumId), { id: mediaId, kind: "video" })).toBe(
      `/albums/${albumId}/reels/${mediaId}`,
    );
    expect(albumEditPath(albumId)).toBe(`/albums/${albumId}/edit`);
    expect(favoritesPath()).toBe("/favoris");
    expect(apiAlbumMediaPath(albumId)).toBe(`/api/albums/${albumId}/media`);
    expect(apiMediaFilePath(mediaId)).toBe(`/api/media/${mediaId}/file`);
    expect(apiMediaThumbnailPath(mediaId)).toBe(
      `/api/media/${mediaId}/thumbnail`,
    );
    expect(apiMediaRetryPath(mediaId)).toBe(`/api/media/${mediaId}/retry`);
    expect(apiFavoritePath(mediaId)).toBe(`/api/favorites/${mediaId}`);
  });

  it("encodes dynamic segments and login targets", () => {
    expect(albumPath("album été")).toBe("/albums/album%20%C3%A9t%C3%A9");
    expect(loginPath(`/albums/${albumId}`)).toBe(
      `/login?next=%2Falbums%2F${albumId}`,
    );
  });

  it("accepts only internal next paths", () => {
    expect(isInternalPath(`/albums/${albumId}?media=1`)).toBe(true);
    expect(isInternalPath("https://example.com")).toBe(false);
    expect(isInternalPath("//example.com")).toBe(false);
    expect(isInternalPath("/\\example.com")).toBe(false);
    expect(isInternalPath(`albums/${albumId}`)).toBe(false);
    expect(isInternalPath("/albums/\u0000")).toBe(false);
    expect(() => loginPath("https://example.com")).toThrow(
      "The next path must be internal",
    );
  });
});
