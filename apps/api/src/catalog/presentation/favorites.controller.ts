import { CurrentUser } from "@nestjs/authentication";
import { Controller, Delete, Get, Put } from "@nestjs/common";
import type { AlbumDetail, FavoriteState, User } from "@pukapuk/shared";

import { GetFavoriteIds, SetFavorite } from "../../favorites/index.js";
import { IdParam } from "../../http/id-param.decorator.js";
import { GetMedia } from "../application/get-media.js";
import { ListReadyMedia } from "../application/list-ready-media.js";
import { toFavoritesAlbum } from "./catalog.mapper.js";

/**
 * Exposes the favorites of the current user as an album. It lives here because
 * the catalog knows the media, while favorites only knows identifiers.
 */
@Controller("api/favorites")
export class FavoritesController {
  constructor(
    private readonly getFavoriteIds: GetFavoriteIds,
    private readonly setFavorite: SetFavorite,
    private readonly getMedia: GetMedia,
    private readonly listReadyMedia: ListReadyMedia,
  ) {}

  @Get()
  detail(@CurrentUser() user: User): AlbumDetail {
    const ids = this.getFavoriteIds.execute(user.id);
    return toFavoritesAlbum(this.listReadyMedia.execute([...ids]), ids);
  }

  @Put(":id")
  add(@IdParam() id: string, @CurrentUser() user: User): FavoriteState {
    return this.set(id, user, true);
  }

  @Delete(":id")
  remove(@IdParam() id: string, @CurrentUser() user: User): FavoriteState {
    return this.set(id, user, false);
  }

  private set(id: string, user: User, isFavorite: boolean): FavoriteState {
    const media = this.getMedia.execute(id);
    this.setFavorite.execute(user.id, media.id, isFavorite);
    return { mediaId: media.id, isFavorite };
  }
}
