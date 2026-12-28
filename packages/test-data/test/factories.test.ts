import {
  albumDetailSchema,
  albumSummarySchema,
  photoMediaSchema,
  videoMediaSchema,
} from "@pukapuk/contract/catalog";
import { userSchema } from "@pukapuk/contract/identity";
import { describe, expect, it } from "vitest";

import { createTestDataFactories, DEFAULT_TEST_SEED } from "../src/index.js";

function generateSequence(seed?: number) {
  const factories = createTestDataFactories(seed);
  return {
    user: factories.user(),
    album: factories.album(),
    photo: factories.photo(),
    video: factories.video(),
    albumDetail: factories.albumDetail(),
  };
}

describe("test-data factories", () => {
  it("repeats the same sequence for a seed and the default seed", () => {
    expect(generateSequence(42)).toEqual(generateSequence(42));
    expect(generateSequence()).toEqual(generateSequence(DEFAULT_TEST_SEED));
    expect(generateSequence(42)).not.toEqual(generateSequence(43));
  });

  it("returns values accepted by every corresponding contract schema", () => {
    const factories = createTestDataFactories();
    const user = factories.user();
    const album = factories.album();
    const photo = factories.photo();
    const video = factories.video();
    const albumDetail = factories.albumDetail();
    expect(userSchema.parse(user)).toEqual(user);
    expect(albumSummarySchema.parse(album)).toEqual(album);
    expect(photoMediaSchema.parse(photo)).toEqual(photo);
    expect(videoMediaSchema.parse(video)).toEqual(video);
    expect(albumDetailSchema.parse(albumDetail)).toEqual(albumDetail);
  });

  it("applies overrides before validation and rejects invalid values", () => {
    const factories = createTestDataFactories();
    const id = "00000000-0000-4000-8000-000000000001";
    const albumId = "00000000-0000-4000-8000-000000000010";
    expect(factories.photo({ id, albumId, position: 7 })).toMatchObject({
      id,
      albumId,
      position: 7,
    });
    expect(() => factories.user({ username: "invalid username" })).toThrow();
    expect(() => factories.album({ mediaCount: -1 })).toThrow();
  });

  it("keeps album detail media ordered and linked to their album", () => {
    const detail = createTestDataFactories().albumDetail();
    expect(detail.media.map((media) => media.position)).toEqual([0, 1, 2]);
    expect(detail.media.every((media) => media.albumId === detail.id)).toBe(
      true,
    );
    expect(detail.mediaCount).toBe(detail.media.length);
    expect(detail.coverMedia?.id).toBe(detail.media[0]?.id);
  });
});
