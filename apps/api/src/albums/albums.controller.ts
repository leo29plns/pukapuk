import { CurrentUser } from "@nestjs/authentication";
import { Controller, Get, Param } from "@nestjs/common";
import type { AlbumDetail, AlbumSummary, User } from "@pukapuk/shared";

import { GalleryService } from "../gallery/gallery.service.js";

@Controller("api/albums")
export class AlbumsController {
  constructor(private readonly gallery: GalleryService) {}

  @Get()
  list(@CurrentUser() user: User): AlbumSummary[] {
    return this.gallery.listAlbums(user.id);
  }

  @Get(":slug")
  detail(@Param("slug") slug: string, @CurrentUser() user: User): AlbumDetail {
    return this.gallery.getAlbum(slug, user.id);
  }
}
