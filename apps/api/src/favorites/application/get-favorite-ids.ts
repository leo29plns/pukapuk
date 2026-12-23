import { Injectable } from "@nestjs/common";

import { FavoritesRepository } from "../domain/ports/favorites-repository.js";

/** Gets the favorite media identifiers for one user. */
@Injectable()
export class GetFavoriteIds {
  constructor(private readonly favorites: FavoritesRepository) {}

  execute(userId: string): Set<string> {
    return this.favorites.listFavoriteIds(userId);
  }
}
