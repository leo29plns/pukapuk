import { Injectable, NotFoundException } from "@nestjs/common";
import { type AlbumDetail, albumDetailSchema } from "@pukapuk/shared";

import { toMedia } from "../domain/entities/media.js";
import { AlbumRepository } from "../domain/ports/album-repository.js";
import { MediaRepository } from "../domain/ports/media-repository.js";

/** Gets one physical album by its stable slug. */
@Injectable()
export class GetAlbum {
  constructor(
    private readonly albums: AlbumRepository,
    private readonly media: MediaRepository,
  ) {}

  execute(slug: string, favoriteIds: Set<string>): AlbumDetail {
    const album = this.albums.findAlbumBySlug(slug);
    if (album === null) {
      throw new NotFoundException("Album not found");
    }
    const media = this.media.listMediaByAlbum(album.id);
    const ready = media.filter((item) => item.status === "ready");
    const cover =
      ready.find((item) => item.id === album.coverMediaId) ?? ready[0] ?? null;
    return albumDetailSchema.parse({
      id: album.id,
      title: album.title,
      slug: album.slug,
      coverMedia:
        cover === null ? null : toMedia(cover, favoriteIds.has(cover.id)),
      mediaCount: media.length,
      isVirtual: false,
      createdAt: album.createdAt,
      media: media.map((item) => toMedia(item, favoriteIds.has(item.id))),
    });
  }
}
