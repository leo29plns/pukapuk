import { describe, expect, it } from "vitest";

import {
  apiFavoritePath,
  favoriteStateSchema,
  favoritesPath,
} from "../../src/favorites/index.js";

const mediaId = "00000000-0000-4000-8000-000000000001";

describe("favorites", () => {
  it("validates favorite state", () => {
    expect(
      favoriteStateSchema.parse({ mediaId: mediaId, isFavorite: true }),
    ).toEqual({ mediaId: mediaId, isFavorite: true });
    expect(favoriteStateSchema.safeParse({ mediaId: "invalid" }).success).toBe(
      false,
    );
  });

  it("builds the page and API routes", () => {
    expect(favoritesPath()).toBe("/favourites");
    expect(apiFavoritePath(mediaId)).toBe(`/api/favorites/${mediaId}`);
  });
});
