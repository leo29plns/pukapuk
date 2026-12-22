import { Module } from "@nestjs/common";

import { DatabaseModule } from "../database/database.module.js";
import { BinaryRunner } from "./binary-runner.js";
import { GalleryStore } from "./gallery.store.js";
import { LibraryService } from "./library.service.js";
import { LibraryPaths } from "./library-paths.js";
import { MediaProcessor } from "./media-processor.js";

@Module({
  imports: [DatabaseModule],
  providers: [
    BinaryRunner,
    GalleryStore,
    LibraryPaths,
    LibraryService,
    MediaProcessor,
  ],
  exports: [GalleryStore, LibraryService],
})
export class LibraryModule {}
