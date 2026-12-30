import { describe, expect, it } from "vitest";

import {
  albumEditPath,
  albumPath,
  apiAlbumArchivePath,
  apiAlbumMediaPath,
  apiMediaFilePath,
  apiMediaOriginalPath,
  apiMediaRetryPath,
  apiMediaThumbnailPath,
  mediaPath,
  viewerPath,
} from "../../src/catalog/index.js";

const albumId = "00000000-0000-4000-8000-000000000010";
const mediaId = "00000000-0000-4000-8000-000000000001";

describe("path constructors", () => {
  it("builds album, media, reels and API routes", () => {
    expect(albumPath(albumId)).toBe(`/albums/${albumId}`);
    expect(viewerPath(albumPath(albumId), mediaId)).toBe(
      `/albums/${albumId}/${mediaId}`,
    );
    expect(mediaPath("/favourites", { id: mediaId, kind: "photo" })).toBe(
      `/favourites/${mediaId}`,
    );
    expect(mediaPath(albumPath(albumId), { id: mediaId, kind: "video" })).toBe(
      `/albums/${albumId}/reels/${mediaId}`,
    );
    expect(albumEditPath(albumId)).toBe(`/albums/${albumId}/edit`);
    expect(apiAlbumMediaPath(albumId)).toBe(`/api/albums/${albumId}/media`);
    expect(apiMediaFilePath(mediaId)).toBe(`/api/media/${mediaId}/file`);
    expect(apiMediaThumbnailPath(mediaId)).toBe(
      `/api/media/${mediaId}/thumbnail`,
    );
    expect(apiMediaOriginalPath(mediaId)).toBe(
      `/api/media/${mediaId}/original`,
    );
    expect(apiAlbumArchivePath(albumId)).toBe(`/api/albums/${albumId}/archive`);
    expect(apiMediaRetryPath(mediaId)).toBe(`/api/media/${mediaId}/retry`);
  });

  it("encodes dynamic segments", () => {
    expect(albumPath("album été")).toBe("/albums/album%20%C3%A9t%C3%A9");
  });
});
