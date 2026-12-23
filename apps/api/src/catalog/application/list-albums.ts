import { Injectable } from "@nestjs/common";
import { type AlbumSummary, albumSummarySchema } from "@pukapuk/shared";
import type { MediaRecord } from "../domain/entities/gallery.js";
import { toMedia } from "../domain/entities/media.js";
import { AlbumRepository } from "../domain/ports/album-repository.js";
import { MediaRepository } from "../domain/ports/media-repository.js";

/** Lists physical albums with covers and per-user favorite flags. */
@Injectable()
export class ListAlbums {
  constructor(
    private readonly albums: AlbumRepository,
    private readonly media: MediaRepository,
  ) {}

  execute(favoriteIds: Set<string>): AlbumSummary[] {
    const mediaByAlbum = new Map<string, MediaRecord[]>();
    for (const item of this.media.listMedia()) {
      const albumMedia = mediaByAlbum.get(item.albumId) ?? [];
      albumMedia.push(item);
      mediaByAlbum.set(item.albumId, albumMedia);
    }

    return this.albums.listAlbums().map((album) => {
      const albumMedia = mediaByAlbum.get(album.id) ?? [];
      const ready = albumMedia.filter((item) => item.status === "ready");
      const cover =
        ready.find((item) => item.id === album.coverMediaId) ??
        ready[0] ??
        null;
      return albumSummarySchema.parse({
        id: album.id,
        title: album.title,
        slug: album.slug,
        coverMedia:
          cover === null ? null : toMedia(cover, favoriteIds.has(cover.id)),
        mediaCount: albumMedia.length,
        isVirtual: false,
        createdAt: album.createdAt,
      });
    });
  }
}
