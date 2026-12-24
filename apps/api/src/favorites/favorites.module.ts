import { Module } from "@nestjs/common";

import { DatabaseModule } from "../database/database.module.js";
import { GetFavoriteIds } from "./application/get-favorite-ids.js";
import { GetFavoritesAlbum } from "./application/get-favorites-album.js";
import { SetFavorite } from "./application/set-favorite.js";
import { FavoritesRepository } from "./domain/ports/favorites-repository.js";
import { DrizzleFavoritesRepository } from "./infrastructure/drizzle-favorites.repository.js";
import {
  FavoritesController,
  MediaFavoritesController,
} from "./presentation/favorites.controller.js";

@Module({
  imports: [DatabaseModule],
  controllers: [FavoritesController, MediaFavoritesController],
  providers: [
    GetFavoriteIds,
    GetFavoritesAlbum,
    SetFavorite,
    { provide: FavoritesRepository, useClass: DrizzleFavoritesRepository },
  ],
  exports: [GetFavoriteIds, GetFavoritesAlbum, FavoritesRepository],
})
export class FavoritesModule {}
