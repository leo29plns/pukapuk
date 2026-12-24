import { mkdir } from "node:fs/promises";
import { join } from "node:path";

import { Module } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { MulterModule } from "@nestjs/platform-node";
import { LocalDisk, StorageModule } from "@nestjs/storage";

import { storageConfig } from "../config/storage.config.js";
import { DatabaseModule } from "../database/database.module.js";
import { FavoritesModule } from "../favorites/index.js";
import { AddMedia } from "./application/add-media.js";
import { CompleteMediaProcessing } from "./application/complete-media-processing.js";
import { CreateAlbum } from "./application/create-album.js";
import { DeleteAlbum } from "./application/delete-album.js";
import { DeleteMedia } from "./application/delete-media.js";
import { GetAlbum } from "./application/get-album.js";
import { GetMedia } from "./application/get-media.js";
import { GetMediaFile } from "./application/get-media-file.js";
import { ImportLibrary } from "./application/import-library.js";
import { ListAlbums } from "./application/list-albums.js";
import { ListReadyMedia } from "./application/list-ready-media.js";
import { MediaProcessingQueue } from "./application/media-processing-queue.js";
import { ProcessMedia } from "./application/process-media.js";
import { ProcessPendingMedia } from "./application/process-pending-media.js";
import { PurgeTrash } from "./application/purge-trash.js";
import { RegisterMedia } from "./application/register-media.js";
import { ReprocessLibrary } from "./application/reprocess-library.js";
import { RetryMedia } from "./application/retry-media.js";
import { StartLibrary } from "./application/start-library.js";
import { UpdateAlbum } from "./application/update-album.js";
import { AlbumRepository } from "./domain/ports/album-repository.js";
import { LibraryPaths } from "./domain/ports/library-paths.js";
import {
  PhotoMediaProcessor,
  VideoMediaProcessor,
} from "./domain/ports/media-processor.js";
import { MediaRepository } from "./domain/ports/media-repository.js";
import { OriginalStorage } from "./domain/ports/original-storage.js";
import { BinaryCheckService } from "./infrastructure/binary-check.service.js";
import { BinaryRunner } from "./infrastructure/binary-runner.js";
import { DrizzleAlbumRepository } from "./infrastructure/drizzle-album.repository.js";
import { DrizzleMediaRepository } from "./infrastructure/drizzle-media.repository.js";
import { FfmpegVideoMediaProcessor } from "./infrastructure/ffmpeg-video.media-processor.js";
import { LocalLibraryPaths } from "./infrastructure/local-library.paths.js";
import { LocalOriginalStorage } from "./infrastructure/local-original.storage.js";
import { SharpPhotoMediaProcessor } from "./infrastructure/sharp-photo.media-processor.js";
import { AlbumsController } from "./presentation/albums.controller.js";
import { FavoritesController } from "./presentation/favorites.controller.js";
import { MediaController } from "./presentation/media.controller.js";

function uploadDestination(directory: string) {
  return (
    _request: unknown,
    _file: unknown,
    callback: (error: Error | null, destination?: string) => void,
  ): void => {
    void mkdir(directory, { recursive: true }).then(
      () => callback(null, directory),
      (error: unknown) =>
        callback(
          error instanceof Error ? error : new Error("Upload directory failed"),
        ),
    );
  };
}

@Module({
  imports: [
    DatabaseModule,
    FavoritesModule,
    // Only the converted files: originals keep the folders their owner made.
    StorageModule.forRootAsync({
      inject: [storageConfig.KEY],
      useFactory: ({ dataDir }: ConfigType<typeof storageConfig>) => ({
        default: "derived",
        disks: { derived: new LocalDisk({ root: join(dataDir, "derived") }) },
      }),
    }),
    MulterModule.registerAsync({
      inject: [storageConfig.KEY],
      useFactory: (config: ConfigType<typeof storageConfig>) => ({
        dest: uploadDestination(join(config.dataDir, "uploads")),
        limits: { fileSize: config.maxUploadBytes, files: 1000 },
      }),
    }),
  ],
  controllers: [AlbumsController, FavoritesController, MediaController],
  providers: [
    BinaryRunner,
    BinaryCheckService,
    ListAlbums,
    GetAlbum,
    GetMedia,
    GetMediaFile,
    ImportLibrary,
    ListReadyMedia,
    RegisterMedia,
    CreateAlbum,
    UpdateAlbum,
    DeleteAlbum,
    DeleteMedia,
    AddMedia,
    MediaProcessingQueue,
    ProcessMedia,
    CompleteMediaProcessing,
    ProcessPendingMedia,
    ReprocessLibrary,
    RetryMedia,
    StartLibrary,
    PurgeTrash,
    { provide: AlbumRepository, useClass: DrizzleAlbumRepository },
    { provide: MediaRepository, useClass: DrizzleMediaRepository },
    { provide: LibraryPaths, useClass: LocalLibraryPaths },
    { provide: OriginalStorage, useClass: LocalOriginalStorage },
    { provide: PhotoMediaProcessor, useClass: SharpPhotoMediaProcessor },
    { provide: VideoMediaProcessor, useClass: FfmpegVideoMediaProcessor },
  ],
  exports: [PurgeTrash, StartLibrary],
})
export class CatalogModule {}
