import { Injectable } from "@nestjs/common";
import { Transactional } from "@nestjs-cls/transactional";
import type { SortOrder } from "@pukapuk/contract/catalog";

import { AlbumNotFoundError, InvalidCoverError } from "../../domain/errors.js";
import { AlbumRepository } from "../../domain/ports/album-repository.js";
import { MediaRepository } from "../../domain/ports/media-repository.js";

export interface AlbumChanges {
  title?: string | undefined;
  /** Null returns to the automatic cover. */
  coverMediaId?: string | null | undefined;
  sortOrder?: SortOrder | undefined;
  /** Null removes it. */
  note?: string | null | undefined;
}

/** Changes what is said of an album, its cover and its order, all or nothing. */
@Injectable()
export class UpdateAlbum {
  constructor(
    private readonly albums: AlbumRepository,
    private readonly media: MediaRepository,
  ) {}

  @Transactional()
  execute(albumId: string, changes: AlbumChanges): Promise<void> {
    if (this.albums.findAlbumById(albumId) === null) {
      throw new AlbumNotFoundError();
    }
    if (changes.title !== undefined) {
      this.albums.rename(albumId, changes.title);
    }
    if (changes.coverMediaId !== undefined) {
      if (changes.coverMediaId !== null) {
        const cover = this.media.findMediaById(changes.coverMediaId);
        if (cover?.albumId !== albumId || cover.status !== "ready") {
          throw new InvalidCoverError();
        }
      }
      this.albums.setCoverMedia(albumId, changes.coverMediaId);
    }
    if (changes.sortOrder !== undefined) {
      this.albums.setSortOrder(albumId, changes.sortOrder);
    }
    if (changes.note !== undefined) {
      this.albums.setNote(albumId, changes.note);
    }
    return Promise.resolve();
  }
}
