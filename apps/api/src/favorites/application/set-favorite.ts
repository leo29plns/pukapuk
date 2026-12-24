import { Injectable } from "@nestjs/common";

import { FavoritesRepository } from "../domain/ports/favorites-repository.js";

/** Sets or clears a favorite; repeating it changes nothing. */
@Injectable()
export class SetFavorite {
  constructor(private readonly favorites: FavoritesRepository) {}

  execute(userId: string, mediaId: string, isFavorite: boolean): void {
    if (isFavorite) {
      this.favorites.add(userId, mediaId);
    } else {
      this.favorites.remove(userId, mediaId);
    }
  }
}
