import { mkdir } from "node:fs/promises";
import { join } from "node:path";

import { Module } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { MulterModule } from "@nestjs/platform-node";
import { StorageModule } from "@nestjs/storage";

import { storageConfig } from "../config/storage.config.js";
import { DatabaseModule } from "../database/database.module.js";
import { FavoritesModule } from "../favorites/index.js";
import { AddMedia } from "./application/add-media.js";
import { CaptionMedia } from "./application/caption-media.js";
import { CompleteMediaProcessing } from "./application/complete-media-processing.js";
import { CompleteMetadata } from "./application/complete-metadata.js";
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
import { LibraryMigration } from "./domain/ports/library-migration.js";
import { LibraryStorage } from "./domain/ports/library-storage.js";
import {
  PhotoMediaProcessor,
  VideoMediaProcessor,
} from "./domain/ports/media-processor.js";
import { MediaRepository } from "./domain/ports/media-repository.js";
import { WorkFiles } from "./domain/ports/work-files.js";
import { BinaryCheckService } from "./infrastructure/binary-check.service.js";
import { BinaryRunner } from "./infrastructure/binary-runner.js";
import { DrizzleAlbumRepository } from "./infrastructure/drizzle-album.repository.js";
import { DrizzleMediaRepository } from "./infrastructure/drizzle-media.repository.js";
import { FfmpegVideoMediaProcessor } from "./infrastructure/ffmpeg-video.media-processor.js";
import { LibraryPaths } from "./infrastructure/library-paths.js";
import {
  createDerivedDisk,
  createLibraryMigration,
  createLibraryStorage,
} from "./infrastructure/library-storage.factory.js";
import { LocalWorkFiles } from "./infrastructure/local-work.files.js";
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
    // Only the converted files, which the browser reads.
    StorageModule.forRootAsync({
      inject: [storageConfig.KEY],
      useFactory: (config: ConfigType<typeof storageConfig>) => ({
        default: "derived",
        disks: { derived: createDerivedDisk(config) },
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
