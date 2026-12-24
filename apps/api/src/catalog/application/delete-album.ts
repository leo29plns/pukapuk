import { Injectable } from "@nestjs/common";

import { AlbumNotFoundError } from "../domain/errors.js";
import { AlbumRepository } from "../domain/ports/album-repository.js";
import { MediaRepository } from "../domain/ports/media-repository.js";
import { OriginalStorage } from "../domain/ports/original-storage.js";

/** Moves an album to the trash; its files return if the record cannot be deleted. */
@Injectable()
export class DeleteAlbum {
  constructor(
    private readonly albums: AlbumRepository,
    private readonly media: MediaRepository,
    private readonly originals: OriginalStorage,
  ) {}

  async execute(albumId: string): Promise<void> {
    const album = this.albums.findAlbumById(albumId);
    if (album === null) {
      throw new AlbumNotFoundError();
    }
    const moves = await this.originals.trashAlbum(
      album,
      this.media.listMediaByAlbum(album.id),
    );
    try {
      this.albums.delete(album.id);
    } catch (error) {
      await this.originals.restore(moves);
      throw error;
    }
  }
}
