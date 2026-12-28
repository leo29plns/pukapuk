import { Injectable } from "@nestjs/common";

import {
  type AlbumOverview,
  type MediaRecord,
  selectCover,
} from "../../domain/entities/gallery.js";
import { AlbumNotFoundError } from "../../domain/errors.js";
import { AlbumRepository } from "../../domain/ports/album-repository.js";
import { MediaRepository } from "../../domain/ports/media-repository.js";

export interface AlbumWithMedia extends AlbumOverview {
  media: MediaRecord[];
}

/** Gets one physical album with its ordered media. */
@Injectable()
export class GetAlbum {
  constructor(
    private readonly albums: AlbumRepository,
    private readonly media: MediaRepository,
  ) {}

  execute(albumId: string): AlbumWithMedia {
    const album = this.albums.findAlbumById(albumId);
    if (album === null) {
      throw new AlbumNotFoundError();
    }
    const media = this.media.listMediaByAlbum(album.id, album.sortOrder);
    return {
      album,
      media,
      mediaCount: media.length,
      cover: selectCover(album, media),
    };
  }
}
