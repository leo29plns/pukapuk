import { Injectable } from "@nestjs/common";

import { AlbumNotFoundError } from "../../domain/errors.js";
import { AlbumRepository } from "../../domain/ports/album-repository.js";
import { LibraryStorage } from "../../domain/ports/library-storage.js";
import { MediaRepository } from "../../domain/ports/media-repository.js";
import { ProcessPendingMedia } from "../processing/process-pending-media.js";

/** Moves an album to the trash; its files return if the record cannot be deleted. */
@Injectable()
export class DeleteAlbum {
  constructor(
    private readonly albums: AlbumRepository,
    private readonly media: MediaRepository,
    private readonly library: LibraryStorage,
    private readonly pending: ProcessPendingMedia,
  ) {}

  async execute(albumId: string): Promise<void> {
    const album = this.albums.findAlbumById(albumId);
    if (album === null) {
      throw new AlbumNotFoundError();
    }
    const media = this.media.listMediaByAlbum(album.id);
    const moves = await this.library.trashAlbum(album, media);
    try {
      this.albums.delete(album.id);
    } catch (error) {
      await this.library.restore(moves);
      throw error;
    }
    for (const { id } of media) {
      this.pending.cancel(id);
    }
  }
}
