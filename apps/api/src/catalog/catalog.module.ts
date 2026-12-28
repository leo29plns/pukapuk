import { mkdir } from "node:fs/promises";
import { join } from "node:path";

import { Module } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { MulterModule } from "@nestjs/platform-node";
import { StorageModule } from "@nestjs/storage";

import { storageConfig } from "../config/storage.config.js";
import { DatabaseModule } from "../database/database.module.js";
import { FavoritesModule } from "../favorites/index.js";
import { CreateAlbum } from "./application/albums/create-album.js";
import { DeleteAlbum } from "./application/albums/delete-album.js";
import { GetAlbum } from "./application/albums/get-album.js";
import { ListAlbums } from "./application/albums/list-albums.js";
import { UpdateAlbum } from "./application/albums/update-album.js";
import { ImportLibrary } from "./application/library/import-library.js";
import { PurgeTrash } from "./application/library/purge-trash.js";
import { ReprocessLibrary } from "./application/library/reprocess-library.js";
import { StartLibrary } from "./application/library/start-library.js";
import { AddMedia } from "./application/media/add-media.js";
import { CaptionMedia } from "./application/media/caption-media.js";
import { DeleteMedia } from "./application/media/delete-media.js";
import { GetMedia } from "./application/media/get-media.js";
import { GetMediaFile } from "./application/media/get-media-file.js";
import { ListReadyMedia } from "./application/media/list-ready-media.js";
import { RegisterMedia } from "./application/media/register-media.js";
import { RetryMedia } from "./application/media/retry-media.js";
import { CompleteMediaProcessing } from "./application/processing/complete-media-processing.js";
import { CompleteMetadata } from "./application/processing/complete-metadata.js";
import { MediaProcessingQueue } from "./application/processing/media-processing-queue.js";
import { ProcessMedia } from "./application/processing/process-media.js";
import { ProcessPendingMedia } from "./application/processing/process-pending-media.js";
import { AlbumRepository } from "./domain/ports/album-repository.js";
import { LibraryMigration } from "./domain/ports/library-migration.js";
import { LibraryStorage } from "./domain/ports/library-storage.js";
import {
  PhotoMediaProcessor,
  VideoMediaProcessor,
} from "./domain/ports/media-processor.js";
import { MediaRepository } from "./domain/ports/media-repository.js";
import { WorkFiles } from "./domain/ports/work-files.js";
import { DrizzleAlbumRepository } from "./infrastructure/persistence/drizzle-album.repository.js";
import { DrizzleMediaRepository } from "./infrastructure/persistence/drizzle-media.repository.js";
import { BinaryCheckService } from "./infrastructure/processing/binary-check.service.js";
import { BinaryRunner } from "./infrastructure/processing/binary-runner.js";
import { FfmpegVideoMediaProcessor } from "./infrastructure/processing/ffmpeg-video.media-processor.js";
import { SharpPhotoMediaProcessor } from "./infrastructure/processing/sharp-photo.media-processor.js";
import { LibraryPaths } from "./infrastructure/storage/library-paths.js";
import {
  createDerivedDisk,
  createLibraryDisk,
  createLibraryMigration,
  createLibraryStorage,
} from "./infrastructure/storage/library-storage.factory.js";
import { LocalWorkFiles } from "./infrastructure/storage/local-work.files.js";
import { AlbumsController } from "./presentation/http/albums.controller.js";
import { FavoritesController } from "./presentation/http/favorites.controller.js";
import { MediaController } from "./presentation/http/media.controller.js";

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
    // What the browser reads.
    StorageModule.forRootAsync({
      inject: [storageConfig.KEY],
      useFactory: (config: ConfigType<typeof storageConfig>) => ({
        default: "derived",
        disks: {
          derived: createDerivedDisk(config),
          library: createLibraryDisk(config),
        },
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
    CaptionMedia,
    CompleteMediaProcessing,
    CompleteMetadata,
    ProcessPendingMedia,
    ReprocessLibrary,
    RetryMedia,
    StartLibrary,
    PurgeTrash,
    { provide: AlbumRepository, useClass: DrizzleAlbumRepository },
    { provide: MediaRepository, useClass: DrizzleMediaRepository },
    LibraryPaths,
    {
      provide: LibraryStorage,
      inject: [storageConfig.KEY, LibraryPaths],
      useFactory: createLibraryStorage,
    },
    {
      provide: LibraryMigration,
      inject: [storageConfig.KEY],
      useFactory: createLibraryMigration,
    },
    { provide: WorkFiles, useClass: LocalWorkFiles },
    { provide: PhotoMediaProcessor, useClass: SharpPhotoMediaProcessor },
    { provide: VideoMediaProcessor, useClass: FfmpegVideoMediaProcessor },
  ],
  exports: [PurgeTrash, StartLibrary],
})
export class CatalogModule {}
