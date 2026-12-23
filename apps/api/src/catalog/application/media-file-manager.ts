import { join } from "node:path";

import { Injectable } from "@nestjs/common";

import type { AlbumRecord, MediaRecord } from "../domain/entities/gallery.js";
import { LibraryPaths } from "../domain/ports/library-paths.js";
import type { TrashMove } from "../domain/ports/media-upload-storage.js";
import { MediaUploadStorage } from "../domain/ports/media-upload-storage.js";

@Injectable()
export class MediaFileManager {
  constructor(
    private readonly paths: LibraryPaths,
    private readonly uploads: MediaUploadStorage,
  ) {}

  originalPath(media: MediaRecord): string {
    return join(this.paths.libraryDir, media.sourcePath);
  }

  async moveMediaToTrash(media: MediaRecord): Promise<TrashMove[]> {
    return this.uploads.moveToTrash([
      this.originalPath(media),
      this.paths.displayFilename(media.id, media.kind),
      this.paths.thumbnailFilename(media.id),
    ]);
  }

  async moveAlbumToTrash(
    album: AlbumRecord,
    media: readonly MediaRecord[],
  ): Promise<TrashMove[]> {
    return this.uploads.moveToTrash([
      join(this.paths.libraryDir, album.sourceDir),
      ...media.flatMap((item) => [
        this.paths.displayFilename(item.id, item.kind),
        this.paths.thumbnailFilename(item.id),
      ]),
    ]);
  }

  async restoreFromTrash(moves: readonly TrashMove[]): Promise<void> {
    await this.uploads.restoreFromTrash(moves);
  }
}
