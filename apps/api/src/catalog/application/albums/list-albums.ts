import { Injectable } from "@nestjs/common";

import type { AlbumOverview } from "../../domain/entities/gallery.js";
import { AlbumRepository } from "../../domain/ports/album-repository.js";

/** Lists physical albums with their covers. */
@Injectable()
export class ListAlbums {
  constructor(private readonly albums: AlbumRepository) {}

  execute(): AlbumOverview[] {
    return this.albums.listOverviews();
  }
}
