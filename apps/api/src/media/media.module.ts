import { Module } from "@nestjs/common";

import { GalleryModule } from "../gallery/gallery.module.js";
import { LibraryModule } from "../library/library.module.js";
import { LibraryPaths } from "../library/library-paths.js";
import { MediaController } from "./media.controller.js";
import { MediaFilesService } from "./media-files.service.js";

@Module({
  imports: [GalleryModule, LibraryModule],
  controllers: [MediaController],
  providers: [LibraryPaths, MediaFilesService],
})
export class MediaModule {}
