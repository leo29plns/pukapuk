import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import {
  type AlbumDetail,
  type AlbumSummary,
  albumDetailSchema,
  albumSummarySchema,
  type FavoriteState,
  favoriteStateSchema,
  type Media,
  mediaSchema,
} from "@pukapuk/shared";
import { GALLERY_STORE, type GalleryStore } from "../library/gallery.store.js";
import type { MediaRecord } from "../library/gallery-records.js";

const FAVORITES_ALBUM_ID = "00000000-0000-4000-8000-000000000001";
const FAVORITES_CREATED_AT = "1970-01-01T00:00:00.000Z";

@Injectable()
export class GalleryService {
  constructor(@Inject(GALLERY_STORE) private readonly store: GalleryStore) {}

  listAlbums(userId: string): AlbumSummary[] {
    const favoriteIds = this.store.listFavoriteIds(userId);
    const media = this.store.listMedia();
    const mediaByAlbum = new Map<string, MediaRecord[]>();
    for (const item of media) {
      const albumMedia = mediaByAlbum.get(item.albumId) ?? [];
      albumMedia.push(item);
      mediaByAlbum.set(item.albumId, albumMedia);
    }

    const albums = this.store.listAlbums().map((album) => {
      const albumMedia = mediaByAlbum.get(album.id) ?? [];
      const cover =
        albumMedia.find((item) => item.id === album.coverMediaId) ??
        albumMedia[0] ??
        null;
      return albumSummarySchema.parse({
        id: album.id,
        title: album.title,
        slug: album.slug,
        coverMedia:
          cover === null
            ? null
            : this.toMedia(cover, favoriteIds.has(cover.id)),
        mediaCount: albumMedia.length,
        isVirtual: false,
        createdAt: album.createdAt,
      });
    });

    return [this.favoritesSummary(userId), ...albums];
  }

  getAlbum(slug: string, userId: string): AlbumDetail {
    if (slug === "favoris") {
      const media = this.store.listFavoriteMedia(userId);
      const favoriteIds = this.store.listFavoriteIds(userId);
      return albumDetailSchema.parse({
        ...this.favoritesSummary(userId),
        coverMedia:
          media[0] === undefined
            ? null
            : this.toMedia(media[0], favoriteIds.has(media[0].id)),
        media: media.map((item) => this.toMedia(item, true)),
      });
    }

    const album = this.store.findAlbumBySlug(slug);
    if (album === null) {
      throw new NotFoundException("Album not found");
    }

    const media = this.store.listMediaByAlbum(album.id);
    const favoriteIds = this.store.listFavoriteIds(userId);
    const cover =
      media.find((item) => item.id === album.coverMediaId) ?? media[0] ?? null;
    return albumDetailSchema.parse({
      id: album.id,
      title: album.title,
      slug: album.slug,
      coverMedia:
        cover === null ? null : this.toMedia(cover, favoriteIds.has(cover.id)),
      mediaCount: media.length,
      isVirtual: false,
      createdAt: album.createdAt,
      media: media.map((item) => this.toMedia(item, favoriteIds.has(item.id))),
    });
  }

  getMedia(id: string, userId: string): Media {
    const media = this.store.findMediaById(id);
    if (media === null) {
      throw new NotFoundException("Media not found");
    }
    return this.toMedia(media, this.store.listFavoriteIds(userId).has(id));
  }

  setFavorite(id: string, userId: string, isFavorite: boolean): FavoriteState {
    if (this.store.findMediaById(id) === null) {
      throw new NotFoundException("Media not found");
    }
    this.store.setFavorite(userId, id, isFavorite);
    return favoriteStateSchema.parse({ mediaId: id, isFavorite });
  }

  private favoritesSummary(userId: string): AlbumSummary {
    const media = this.store.listFavoriteMedia(userId);
    return albumSummarySchema.parse({
      id: FAVORITES_ALBUM_ID,
      title: "Favoris",
      slug: "favoris",
      coverMedia: media[0] === undefined ? null : this.toMedia(media[0], true),
      mediaCount: media.length,
      isVirtual: true,
      createdAt: FAVORITES_CREATED_AT,
    });
  }

  private toMedia(media: MediaRecord, isFavorite: boolean): Media {
    return mediaSchema.parse({
      id: media.id,
      albumId: media.albumId,
      kind: media.kind,
      width: media.width,
      height: media.height,
      durationMs: media.kind === "photo" ? null : media.durationMs,
      takenAt: media.takenAt,
      position: media.position,
      isFavorite,
    });
  }
}
