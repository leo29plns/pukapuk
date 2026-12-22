import { Module } from "@nestjs/common";

import { LibraryModule } from "../library/library.module.js";
import { LibraryPaths } from "../library/library-paths.js";
import { MediaController } from "../media/media.controller.js";
import { MediaFilesService } from "../media/media-files.service.js";
import { AlbumsController } from "./albums.controller.js";
import { FavoritesController } from "./favorites.controller.js";
import { GalleryService } from "./gallery.service.js";

@Module({
  imports: [LibraryModule],
  controllers: [AlbumsController, FavoritesController, MediaController],
  providers: [GalleryService, LibraryPaths, MediaFilesService],
  exports: [GalleryService],
})
export class GalleryModule {}
