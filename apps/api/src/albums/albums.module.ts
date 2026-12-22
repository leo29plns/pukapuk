import { Module } from "@nestjs/common";

import { GalleryModule } from "../gallery/gallery.module.js";
import { AlbumsController } from "./albums.controller.js";

@Module({
  imports: [GalleryModule],
  controllers: [AlbumsController],
})
export class AlbumsModule {}
