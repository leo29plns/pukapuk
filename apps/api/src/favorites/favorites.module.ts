import { Module } from "@nestjs/common";

import { GalleryModule } from "../gallery/gallery.module.js";
import { FavoritesController } from "./favorites.controller.js";

@Module({
  imports: [GalleryModule],
  controllers: [FavoritesController],
})
export class FavoritesModule {}
