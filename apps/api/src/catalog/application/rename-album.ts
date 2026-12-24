import { Injectable, NotFoundException } from "@nestjs/common";
import { Transactional } from "@nestjs-cls/transactional";

import { AlbumRepository } from "../domain/ports/album-repository.js";

@Injectable()
export class RenameAlbum {
  constructor(private readonly albums: AlbumRepository) {}

  @Transactional()
  execute(albumId: string, title: string): void {
    const album = this.albums.findAlbumById(albumId);
    if (album === null) {
      throw new NotFoundException("Album not found");
    }
    this.albums.rename(album.id, title);
  }
}
