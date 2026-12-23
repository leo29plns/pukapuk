import { Injectable, NotFoundException } from "@nestjs/common";

import { AlbumRepository } from "../domain/ports/album-repository.js";
import { MediaRepository } from "../domain/ports/media-repository.js";
import { MediaFileManager } from "./media-file-manager.js";

@Injectable()
export class DeleteAlbum {
  constructor(
    private readonly albums: AlbumRepository,
    private readonly media: MediaRepository,
    private readonly files: MediaFileManager,
  ) {}

  async execute(slug: string): Promise<void> {
    const album = this.albums.findAlbumBySlug(slug);
    if (album === null) {
      throw new NotFoundException("Album not found");
    }
    await this.files.moveAlbumToTrash(
      album,
      this.media.listMediaByAlbum(album.id),
    );
    this.albums.delete(album.id);
  }
}
