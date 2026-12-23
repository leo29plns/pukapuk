import { Injectable } from "@nestjs/common";
import {
  type AlbumDetail,
  type AlbumSummary,
  albumDetailSchema,
  albumSummarySchema,
} from "@pukapuk/shared";

import { FavoritesRepository } from "../domain/ports/favorites-repository.js";

const favoritesAlbumId = "00000000-0000-4000-8000-000000000001";
const favoritesCreatedAt = "1970-01-01T00:00:00.000Z";

/** Builds the virtual favorites album from the user's favorite media. */
@Injectable()
export class GetFavoritesAlbum {
  constructor(private readonly favorites: FavoritesRepository) {}

  summary(userId: string): AlbumSummary {
    const media = this.favorites.listFavoriteMedia(userId);
    return albumSummarySchema.parse({
      id: favoritesAlbumId,
      title: "Favoris",
      slug: "favoris",
      coverMedia: media[0] ?? null,
      mediaCount: media.length,
      isVirtual: true,
      createdAt: favoritesCreatedAt,
    });
  }

  execute(userId: string): AlbumDetail {
    const media = this.favorites.listFavoriteMedia(userId);
    return albumDetailSchema.parse({
      ...this.summary(userId),
      coverMedia: media[0] ?? null,
      media,
    });
  }
}
