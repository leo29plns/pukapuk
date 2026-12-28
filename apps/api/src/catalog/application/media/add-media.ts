import { randomUUID } from "node:crypto";

import { Injectable } from "@nestjs/common";

import type { MediaRecord } from "../../domain/entities/gallery.js";
import { AlbumNotFoundError, MediaNotFoundError } from "../../domain/errors.js";
import { AlbumRepository } from "../../domain/ports/album-repository.js";
import { LibraryStorage } from "../../domain/ports/library-storage.js";
import { MediaRepository } from "../../domain/ports/media-repository.js";
import { WorkFiles } from "../../domain/ports/work-files.js";
import { ProcessPendingMedia } from "../processing/process-pending-media.js";
import { RegisterMedia } from "./register-media.js";

export interface AddedMedia {
  media: MediaRecord;
  duplicate: boolean;
}

/** Adds one received file to an album and schedules its conversion. */
@Injectable()
export class AddMedia {
  constructor(
    private readonly albums: AlbumRepository,
    private readonly media: MediaRepository,
    private readonly library: LibraryStorage,
    private readonly workFiles: WorkFiles,
    private readonly registerMedia: RegisterMedia,
    private readonly pending: ProcessPendingMedia,
  ) {}

  /** @param path temporary file, always removed or moved before returning. */
  async execute(albumId: string, path: string): Promise<AddedMedia> {
    try {
      const album = this.albums.findAlbumById(albumId);
      if (album === null) {
        throw new AlbumNotFoundError();
      }
      const detected = await this.workFiles.inspect(path);
      const contentHash = await this.workFiles.hash(path);
      const id = randomUUID();
      const now = new Date().toISOString();
      // The record comes first: a library import running at the same time then
      // recognizes the file by its path instead of adopting it.
      const { media, created } = await this.registerMedia.execute(
        album.sourceDir,
        {
          id,
          kind: detected.kind,
          contentHash,
          sourcePath: `${album.sourceDir}/${id}${detected.extension}`,
          // Placeholders until the conversion reports the real values.
          width: 1,
          height: 1,
          durationMs: detected.kind === "photo" ? null : 0,
          takenAt: now,
          createdAt: now,
          status: "processing",
        },
      );
      if (!created && media.status !== "failed") {
        return { media, duplicate: true };
      }

      await this.storeOriginal(path, media, created);
      return { media: this.submit(media.id), duplicate: false };
    } finally {
      await this.workFiles.remove(path);
    }
  }

  private async storeOriginal(
    path: string,
    media: MediaRecord,
    created: boolean,
  ): Promise<void> {
    try {
      await this.library.store(path, media.sourcePath);
    } catch (error) {
      if (created) {
        this.media.delete(media.id);
      }
      throw error;
    }
  }

  private submit(id: string): MediaRecord {
    this.pending.submit(id);
    const submitted = this.media.findMediaById(id);
    if (submitted === null) {
      throw new MediaNotFoundError();
    }
    return submitted;
  }
}
