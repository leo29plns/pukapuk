import { randomUUID } from "node:crypto";

import { Injectable } from "@nestjs/common";
import { Transactional } from "@nestjs-cls/transactional";

import type { NewMediaRecord } from "../domain/entities/gallery.js";
import { AlbumRepository } from "../domain/ports/album-repository.js";
import { MediaRepository } from "../domain/ports/media-repository.js";
import { uniqueSlug } from "../domain/slug.js";

export type ImportMediaRecord = Omit<NewMediaRecord, "albumId" | "position"> & {
  position?: number;
};
export type ImportMediaResult = "imported" | "skipped";

/** Commits an already processed medium and its album in one synchronous transaction. */
@Injectable()
export class ImportMedia {
  constructor(
    private readonly albums: AlbumRepository,
    private readonly media: MediaRepository,
  ) {}

  @Transactional()
  execute(directory: string, record: ImportMediaRecord): ImportMediaResult {
    let album = this.albums.findAlbumBySourceDir(directory);
    if (
      album !== null &&
      this.media.findMediaByHash(album.id, record.contentHash) !== null
    ) {
      return "skipped";
    }

    if (album === null) {
      album = {
        id: randomUUID(),
        title: directory.trim().slice(0, 200) || "album",
        slug: uniqueSlug(
          directory,
          this.albums.listAlbums().map((item) => item.slug),
        ),
        sourceDir: directory,
        coverMediaId: null,
        createdAt: new Date().toISOString(),
      };
      this.albums.create(album);
    }

    this.media.create({
      ...record,
      albumId: album.id,
      position: record.position ?? this.media.nextPosition(album.id),
    });
    if (record.status !== "processing") {
      this.albums.setCoverMediaIfMissing(album.id, record.id);
    }
    return "imported";
  }
}
