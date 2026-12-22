import { Module } from "@nestjs/common";

import { DatabaseModule } from "../database/database.module.js";
import { BinaryRunner } from "./binary-runner.js";
import { GALLERY_STORE } from "./gallery.store.js";
import { LibraryService } from "./library.service.js";
import { LibraryPaths } from "./library-paths.js";
import {
  PHOTO_MEDIA_PROCESSOR,
  VIDEO_MEDIA_PROCESSOR,
} from "./media-processor.js";
import { PhotoMediaProcessor } from "./photo-media-processor.js";
import { SqliteGalleryStore } from "./sqlite-gallery.store.js";
import { VideoMediaProcessor } from "./video-media-processor.js";

@Module({
  imports: [DatabaseModule],
  providers: [
    BinaryRunner,
    LibraryPaths,
    LibraryService,
    PhotoMediaProcessor,
    VideoMediaProcessor,
    { provide: GALLERY_STORE, useClass: SqliteGalleryStore },
    { provide: PHOTO_MEDIA_PROCESSOR, useExisting: PhotoMediaProcessor },
    { provide: VIDEO_MEDIA_PROCESSOR, useExisting: VideoMediaProcessor },
  ],
  exports: [GALLERY_STORE, LibraryService],
})
export class LibraryModule {}
