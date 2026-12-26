import { describe, expect, it } from "vitest";

import { favoriteStateSchema, mediaSchema } from "../src/index.js";

const photo = {
  id: "00000000-0000-4000-8000-000000000001",
  albumId: "00000000-0000-4000-8000-000000000010",
  kind: "photo",
  width: 4032,
  height: 3024,
  durationMs: null,
  takenAt: "2026-01-02T03:04:05.000Z",
  metadata: null,
  caption: null,
  position: 0,
  isFavorite: false,
  status: "ready",
};

const video = {
  ...photo,
  id: "00000000-0000-4000-8000-000000000002",
  kind: "video",
  durationMs: 12_500,
};

describe("media schemas", () => {
  it("accepts both discriminated media kinds", () => {
    expect(mediaSchema.parse(photo).kind).toBe("photo");
    expect(mediaSchema.parse(video).kind).toBe("video");
  });

  it("rejects inconsistent durations and dimensions", () => {
    expect(mediaSchema.safeParse({ ...photo, durationMs: 100 }).success).toBe(
      false,
    );
    expect(mediaSchema.safeParse({ ...video, durationMs: null }).success).toBe(
      false,
    );
    expect(mediaSchema.safeParse({ ...photo, width: 0 }).success).toBe(false);
  });

  it("defaults existing media to ready and accepts processing states", () => {
    expect(mediaSchema.parse({ ...photo, status: undefined }).status).toBe(
      "ready",
    );
    expect(mediaSchema.parse({ ...photo, status: "processing" }).status).toBe(
      "processing",
    );
    expect(mediaSchema.safeParse({ ...photo, status: "unknown" }).success).toBe(
      false,
    );
  });

  it("validates favorite state", () => {
    expect(
      favoriteStateSchema.parse({ mediaId: photo.id, isFavorite: true }),
    ).toEqual({ mediaId: photo.id, isFavorite: true });
    expect(favoriteStateSchema.safeParse({ mediaId: "invalid" }).success).toBe(
      false,
    );
  });
});
