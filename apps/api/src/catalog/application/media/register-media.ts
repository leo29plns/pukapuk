import { randomUUID } from "node:crypto";

import { Injectable } from "@nestjs/common";
import { Transactional } from "@nestjs-cls/transactional";

import type {
  MediaRecord,
  NewMediaRecord,
} from "../../domain/entities/gallery.js";
import { MediaNotFoundError } from "../../domain/errors.js";
import { AlbumRepository } from "../../domain/ports/album-repository.js";
import { MediaRepository } from "../../domain/ports/media-repository.js";

export type MediaRegistration = Omit<NewMediaRecord, "albumId" | "position">;

export interface RegisteredMedia {
  media: MediaRecord;
  /** False when the album already holds the same content. */
  created: boolean;
}

/** Records a medium, and its album when the folder is new, in one synchronous transaction. */
@Injectable()
export class RegisterMedia {
  constructor(
    private readonly albums: AlbumRepository,
    private readonly media: MediaRepository,
  ) {}

  @Transactional()
  execute(
    sourceDir: string,
    registration: MediaRegistration,
  ): Promise<RegisteredMedia> {
    const albumId =
      this.albums.findAlbumBySourceDir(sourceDir)?.id ??
      this.createAlbum(sourceDir);
    const existing = this.media.findMediaByHash(
      albumId,
      registration.contentHash,
    );
    if (existing !== null) {
      return Promise.resolve({ media: existing, created: false });
    }

    this.media.create({
      ...registration,
      albumId,
      position: this.media.nextPosition(albumId),
    });
    const media = this.media.findMediaById(registration.id);
    if (media === null) {
      throw new MediaNotFoundError();
    }
    if (media.status === "ready") {
      this.albums.setCoverMediaIfMissing(albumId, media.id);
    }
    return Promise.resolve({ media, created: true });
  }

  private createAlbum(sourceDir: string): string {
    const id = randomUUID();
    this.albums.create({
      id,
      title: sourceDir.trim().slice(0, 200) || "Album",
      sourceDir,
      createdAt: new Date().toISOString(),
    });
    return id;
  }
}
