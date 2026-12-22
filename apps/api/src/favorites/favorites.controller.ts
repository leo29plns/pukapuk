import { CurrentUser } from "@nestjs/authentication";
import {
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  Put,
} from "@nestjs/common";
import type { FavoriteState, User } from "@pukapuk/shared";

import { GalleryService } from "../gallery/gallery.service.js";

@Controller("api/media")
export class FavoritesController {
  constructor(private readonly gallery: GalleryService) {}

  @Put(":id/favorite")
  @HttpCode(HttpStatus.OK)
  add(@Param("id") id: string, @CurrentUser() user: User): FavoriteState {
    return this.gallery.setFavorite(id, user.id, true);
  }

  @Delete(":id/favorite")
  @HttpCode(HttpStatus.OK)
  remove(@Param("id") id: string, @CurrentUser() user: User): FavoriteState {
    return this.gallery.setFavorite(id, user.id, false);
  }
}
