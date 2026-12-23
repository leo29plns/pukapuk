import { CurrentUser } from "@nestjs/authentication";
import { Controller, Get, Param } from "@nestjs/common";
import type { AlbumDetail, AlbumSummary, User } from "@pukapuk/shared";

import { GetFavoriteIds } from "../../favorites/application/get-favorite-ids.js";
import { GetFavoritesAlbum } from "../../favorites/application/get-favorites-album.js";
import { GetAlbum } from "../application/get-album.js";
import { ListAlbums } from "../application/list-albums.js";

@Controller("api/albums")
export class AlbumsController {
  constructor(
    private readonly listAlbums: ListAlbums,
    private readonly getAlbum: GetAlbum,
    private readonly getFavoriteIds: GetFavoriteIds,
    private readonly getFavoritesAlbum: GetFavoritesAlbum,
  ) {}

  @Get()
  list(@CurrentUser() user: User): AlbumSummary[] {
    return [
      this.getFavoritesAlbum.summary(user.id),
      ...this.listAlbums.execute(this.getFavoriteIds.execute(user.id)),
    ];
  }

  @Get(":slug")
  detail(@Param("slug") slug: string, @CurrentUser() user: User): AlbumDetail {
    if (slug === "favoris") {
      return this.getFavoritesAlbum.execute(user.id);
    }
    return this.getAlbum.execute(slug, this.getFavoriteIds.execute(user.id));
  }
}
