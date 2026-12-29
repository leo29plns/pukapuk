import { randomUUID } from "node:crypto";

import { Injectable } from "@nestjs/common";
import { Transactional } from "@nestjs-cls/transactional";

import type { AlbumOverview } from "../../domain/entities/gallery.js";
import { AlbumRepository } from "../../domain/ports/album-repository.js";

@Injectable()
export class CreateAlbum {
  constructor(private readonly albums: AlbumRepository) {}

  @Transactional()
  execute(title: string): Promise<AlbumOverview> {
    const id = randomUUID();
    const album = {
      id,
      title,
      sourceDir: id,
      createdAt: new Date().toISOString(),
    };
    this.albums.create(album);
    return Promise.resolve({
      album: {
        ...album,
        coverMediaId: null,
        sortOrder: "oldest-first",
        note: null,
      },
      cover: null,
      mediaCount: 0,
    });
  }
}
