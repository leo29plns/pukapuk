import { randomUUID } from "node:crypto";
import { join } from "node:path";

import { Injectable, NotFoundException } from "@nestjs/common";
import { type AddMediaResult, addMediaResultSchema } from "@pukapuk/shared";

import { toMedia } from "../domain/entities/media.js";
import { AlbumRepository } from "../domain/ports/album-repository.js";
import { LibraryPaths } from "../domain/ports/library-paths.js";
import { MediaRepository } from "../domain/ports/media-repository.js";
import { MediaUploadStorage } from "../domain/ports/media-upload-storage.js";
import { ImportMedia, type ImportMediaResult } from "./import-media.js";
import { ProcessUploadedMedia } from "./process-uploaded-media.js";

@Injectable()
export class AddMedia {
  constructor(
    private readonly albums: AlbumRepository,
    private readonly media: MediaRepository,
    private readonly paths: LibraryPaths,
    private readonly uploads: MediaUploadStorage,
    private readonly importMedia: ImportMedia,
    private readonly processor: ProcessUploadedMedia,
  ) {}

  async execute(
    albumId: string,
    path: string,
    favoriteIds: Set<string>,
  ): Promise<AddMediaResult> {
    const album = this.albums.findAlbumById(albumId);
    if (album === null) {
      throw new NotFoundException("Album not found");
    }

    let movedPath: string | undefined;
    try {
      const detected = await this.uploads.inspect(path);
      const contentHash = await this.uploads.hash(path);
      const existing = this.media.findMediaByHash(album.id, contentHash);
      if (existing !== null) {
        if (existing.status === "failed") {
          this.media.markProcessing(existing.id);
          const retry = this.media.findMediaById(existing.id);
          if (retry === null) {
            throw new NotFoundException("Media not found");
          }
          void this.processor.execute(retry.id);
          return addMediaResultSchema.parse({
            media: toMedia(retry, favoriteIds.has(retry.id)),
            duplicate: false,
          });
        }
        return addMediaResultSchema.parse({
          media: toMedia(existing, favoriteIds.has(existing.id)),
          duplicate: true,
        });
      }

      const id = randomUUID();
      const sourcePath = await this.uploads.moveToAlbum(
        path,
        album.sourceDir,
        id,
        detected.extension,
      );
      movedPath = join(this.paths.libraryDir, sourcePath);
      const result = (await this.importMedia.execute(album.sourceDir, {
        id,
        kind: detected.kind,
        contentHash,
        sourcePath,
        width: 1,
        height: 1,
        durationMs: detected.kind === "photo" ? null : 0,
        takenAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        status: "processing",
        processingError: null,
      })) as ImportMediaResult;
      if (result === "skipped") {
        await this.uploads.remove(movedPath);
        movedPath = undefined;
        const duplicate = this.media.findMediaByHash(album.id, contentHash);
        if (duplicate === null) {
          throw new NotFoundException("Media not found");
        }
        return addMediaResultSchema.parse({
          media: toMedia(duplicate, favoriteIds.has(duplicate.id)),
          duplicate: true,
        });
      }

      movedPath = undefined;
      const created = this.media.findMediaById(id);
      if (created === null) {
        throw new NotFoundException("Media not found");
      }
      void this.processor.execute(id);
      return addMediaResultSchema.parse({
        media: toMedia(created, favoriteIds.has(id)),
        duplicate: false,
      });
    } catch (error) {
      if (movedPath !== undefined) {
        await this.uploads.remove(movedPath);
      }
      throw error;
    } finally {
      await this.uploads.remove(path);
    }
  }
}
