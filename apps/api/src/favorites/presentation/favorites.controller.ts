import { CurrentUser } from "@nestjs/authentication";
import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Put,
} from "@nestjs/common";
import {
  type AlbumDetail,
  type FavoriteState,
  type User,
} from "@pukapuk/shared";

import { GetFavoritesAlbum } from "../application/get-favorites-album.js";
import { SetFavorite } from "../application/set-favorite.js";

@Controller("api/favorites")
export class FavoritesController {
  constructor(
    private readonly getFavoritesAlbum: GetFavoritesAlbum,
    private readonly setFavorite: SetFavorite,
  ) {}

  @Get()
  detail(@CurrentUser() user: User): AlbumDetail {
    return this.getFavoritesAlbum.execute(user.id);
  }

  @Put(":mediaId")
  @HttpCode(HttpStatus.OK)
  add(
    @Param("mediaId") mediaId: string,
    @CurrentUser() user: User,
  ): FavoriteState {
    return this.setFavorite.execute(mediaId, user.id, true);
  }

  @Delete(":mediaId")
  @HttpCode(HttpStatus.OK)
  remove(
    @Param("mediaId") mediaId: string,
    @CurrentUser() user: User,
  ): FavoriteState {
    return this.setFavorite.execute(mediaId, user.id, false);
  }
}

@Controller("api/media")
export class MediaFavoritesController {
  constructor(private readonly setFavorite: SetFavorite) {}

  @Put(":id/favorite")
  @HttpCode(HttpStatus.OK)
  add(@Param("id") id: string, @CurrentUser() user: User): FavoriteState {
    return this.setFavorite.execute(id, user.id, true);
  }

  @Delete(":id/favorite")
  @HttpCode(HttpStatus.OK)
  remove(@Param("id") id: string, @CurrentUser() user: User): FavoriteState {
    return this.setFavorite.execute(id, user.id, false);
  }
}
