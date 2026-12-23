import { Module } from "@nestjs/common";

import { DatabaseModule } from "../database/database.module.js";
import { FavoritesModule } from "../favorites/favorites.module.js";
import { GetAlbum } from "./application/get-album.js";
import { GetMedia } from "./application/get-media.js";
import { GetMediaFile } from "./application/get-media-file.js";
import { ImportLibrary } from "./application/import-library.js";
import { ImportMedia } from "./application/import-media.js";
import { ListAlbums } from "./application/list-albums.js";
import { AlbumRepository } from "./domain/ports/album-repository.js";
import { LibraryPaths } from "./domain/ports/library-paths.js";
import { MediaFileStorage } from "./domain/ports/media-file-storage.js";
import {
  PhotoMediaProcessor,
  VideoMediaProcessor,
} from "./domain/ports/media-processor.js";
import { MediaRepository } from "./domain/ports/media-repository.js";
import { BinaryRunner } from "./infrastructure/binary-runner.js";
import { DrizzleAlbumRepository } from "./infrastructure/drizzle-album.repository.js";
import { DrizzleMediaRepository } from "./infrastructure/drizzle-media.repository.js";
import { FfmpegVideoMediaProcessor } from "./infrastructure/ffmpeg-video.media-processor.js";
import { LocalLibraryPaths } from "./infrastructure/local-library.paths.js";
import { LocalMediaFileStorage } from "./infrastructure/local-media-file.storage.js";
import { SharpPhotoMediaProcessor } from "./infrastructure/sharp-photo.media-processor.js";
import { AlbumsController } from "./presentation/albums.controller.js";
import { MediaController } from "./presentation/media.controller.js";

@Module({
  imports: [DatabaseModule, FavoritesModule],
  controllers: [AlbumsController, MediaController],
  providers: [
    BinaryRunner,
    ListAlbums,
    GetAlbum,
    GetMedia,
    GetMediaFile,
    ImportLibrary,
    ImportMedia,
    { provide: AlbumRepository, useClass: DrizzleAlbumRepository },
    { provide: MediaRepository, useClass: DrizzleMediaRepository },
    { provide: LibraryPaths, useClass: LocalLibraryPaths },
    { provide: MediaFileStorage, useClass: LocalMediaFileStorage },
    { provide: PhotoMediaProcessor, useClass: SharpPhotoMediaProcessor },
    { provide: VideoMediaProcessor, useClass: FfmpegVideoMediaProcessor },
  ],
  exports: [ImportLibrary, AlbumRepository, MediaRepository],
})
export class CatalogModule {}
