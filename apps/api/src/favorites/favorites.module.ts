import { Module } from "@nestjs/common";

import { DatabaseModule } from "../database/database.module.js";
import { GetFavoriteIds } from "./application/get-favorite-ids.js";
import { SetFavorite } from "./application/set-favorite.js";
import { FavoritesRepository } from "./domain/ports/favorites-repository.js";
import { DrizzleFavoritesRepository } from "./infrastructure/drizzle-favorites.repository.js";

@Module({
  imports: [DatabaseModule],
  providers: [
    GetFavoriteIds,
    SetFavorite,
    { provide: FavoritesRepository, useClass: DrizzleFavoritesRepository },
  ],
  exports: [GetFavoriteIds, SetFavorite],
})
export class FavoritesModule {}
