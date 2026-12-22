import { Module } from "@nestjs/common";

import { LibraryModule } from "../library/library.module.js";
import { GalleryService } from "./gallery.service.js";

@Module({
  imports: [LibraryModule],
  providers: [GalleryService],
  exports: [GalleryService],
})
export class GalleryModule {}
