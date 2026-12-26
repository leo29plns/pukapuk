import { describe, expect, it } from "vitest";

import {
  albumDetailSchema,
  albumSummarySchema,
  apiErrorSchema,
  createAlbumInputSchema,
  updateAlbumInputSchema,
} from "../src/index.js";

const media = {
  id: "00000000-0000-4000-8000-000000000001",
  albumId: "00000000-0000-4000-8000-000000000010",
  kind: "photo",
  width: 4032,
  height: 3024,
  durationMs: null,
  takenAt: null,
  metadata: null,
  caption: null,
  position: 0,
  isFavorite: true,
};

const album = {
  id: "00000000-0000-4000-8000-000000000010",
  title: "Week-end",
  coverMedia: media,
  mediaCount: 1,
  isVirtual: false,
  sortOrder: "oldest-first",
  note: null,
  createdAt: "2026-01-02T03:04:05.000Z",
};

describe("album schemas", () => {
  it("accepts summaries, details and the virtual favorites album", () => {
    expect(albumSummarySchema.parse(album).id).toBe(album.id);
    expect(
      albumDetailSchema.parse({ ...album, media: [media] }).media,
    ).toHaveLength(1);
    expect(
      albumSummarySchema.parse({
        ...album,
        title: "Favoris",
        coverMedia: null,
        mediaCount: 0,
        isVirtual: true,
      }).isVirtual,
    ).toBe(true);
  });

  it("rejects invalid identifiers and counts", () => {
    expect(
      albumSummarySchema.safeParse({ ...album, id: "not-a-uuid" }).success,
    ).toBe(false);
    expect(
      albumSummarySchema.safeParse({ ...album, mediaCount: -1 }).success,
    ).toBe(false);
  });

  it("trims notes, keeps their lines and turns an empty one into none", () => {
    const note = (text: string) =>
      updateAlbumInputSchema.safeParse({ note: text }).data?.note;
    expect(note("  Un\r\ndeux ")).toBe("Un\ndeux");
    expect(note("  \r\n ")).toBeNull();
    expect(note("a".repeat(501))).toBeUndefined();
  });

  it("validates management inputs", () => {
    expect(createAlbumInputSchema.parse({ title: "  Été  " })).toEqual({
      title: "Été",
    });
    expect(createAlbumInputSchema.safeParse({ title: " " }).success).toBe(
      false,
    );
    expect(updateAlbumInputSchema.safeParse({}).success).toBe(false);
    expect(
      updateAlbumInputSchema.parse({
        coverMediaId: "00000000-0000-4000-8000-000000000001",
      }),
    ).toEqual({ coverMediaId: "00000000-0000-4000-8000-000000000001" });
    expect(updateAlbumInputSchema.parse({ sortOrder: "newest-first" })).toEqual(
      { sortOrder: "newest-first" },
    );
    expect(
      updateAlbumInputSchema.safeParse({ sortOrder: "random" }).success,
    ).toBe(false);
  });

  it("validates API errors", () => {
    expect(
      apiErrorSchema.parse({
        statusCode: 404,
        message: "Album not found",
        error: "Not Found",
      }),
    ).toMatchObject({ statusCode: 404 });
    expect(
      apiErrorSchema.safeParse({ statusCode: 200, message: "", error: "" })
        .success,
    ).toBe(false);
  });
});
