import { randomUUID } from "node:crypto";

import { Injectable } from "@nestjs/common";

import type { MediaRecord } from "../domain/entities/gallery.js";
import { AlbumNotFoundError, MediaNotFoundError } from "../domain/errors.js";
import { AlbumRepository } from "../domain/ports/album-repository.js";
import { MediaRepository } from "../domain/ports/media-repository.js";
import { OriginalStorage } from "../domain/ports/original-storage.js";
import { ProcessPendingMedia } from "./process-pending-media.js";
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
    private readonly originals: OriginalStorage,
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
      const detected = await this.originals.inspect(path);
      const contentHash = await this.originals.hash(path);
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
      return { media: this.schedule(media), duplicate: false };
    } finally {
      await this.originals.remove(path);
    }
  }

  private async storeOriginal(
    path: string,
    media: MediaRecord,
    created: boolean,
  ): Promise<void> {
    try {
      await this.originals.store(path, media.sourcePath);
    } catch (error) {
      if (created) {
        this.media.delete(media.id);
      }
      throw error;
    }
  }

  private schedule(media: MediaRecord): MediaRecord {
    this.media.markProcessing(media.id);
    const scheduled = this.media.findMediaById(media.id);
    if (scheduled === null) {
      throw new MediaNotFoundError();
    }
    this.pending.schedule(media.id);
    return scheduled;
  }
}
