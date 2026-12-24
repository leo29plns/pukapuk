import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Transactional } from "@nestjs-cls/transactional";

import { AlbumRepository } from "../domain/ports/album-repository.js";
import { MediaRepository } from "../domain/ports/media-repository.js";

@Injectable()
export class SetAlbumCover {
  constructor(
    private readonly albums: AlbumRepository,
    private readonly media: MediaRepository,
  ) {}

  @Transactional()
  execute(albumId: string, mediaId: string | null): void {
    const album = this.albums.findAlbumById(albumId);
    if (album === null) {
      throw new NotFoundException("Album not found");
    }
    if (mediaId === null) {
      this.albums.setCoverMedia(album.id, null);
      return;
    }
    const media = this.media.findMediaById(mediaId);
    if (media === null || media.albumId !== album.id) {
      throw new BadRequestException("The cover must belong to this album");
    }
    if (media.status !== "ready") {
      throw new BadRequestException("The cover media is not ready");
    }
    this.albums.setCoverMedia(album.id, mediaId);
  }
}
