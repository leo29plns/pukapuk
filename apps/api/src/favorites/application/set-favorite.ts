import { Injectable, NotFoundException } from "@nestjs/common";
import { Transactional } from "@nestjs-cls/transactional";
import { type FavoriteState, favoriteStateSchema } from "@pukapuk/shared";

import { FavoritesRepository } from "../domain/ports/favorites-repository.js";

/** Sets or clears a favorite in one synchronous transaction. */
@Injectable()
export class SetFavorite {
  constructor(private readonly favorites: FavoritesRepository) {}

  @Transactional()
  execute(id: string, userId: string, isFavorite: boolean): FavoriteState {
    if (!this.favorites.mediaExists(id)) {
      throw new NotFoundException("Media not found");
    }
    this.favorites.setFavorite(userId, id, isFavorite);
    return favoriteStateSchema.parse({ mediaId: id, isFavorite });
  }
}
