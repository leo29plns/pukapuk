import { randomUUID } from "node:crypto";

import { Injectable } from "@nestjs/common";
import { Transactional } from "@nestjs-cls/transactional";
import {
  type AlbumSummary,
  albumSummarySchema,
  type CreateAlbumInput,
} from "@pukapuk/shared";

import { AlbumRepository } from "../domain/ports/album-repository.js";
import { uniqueSlug } from "../domain/slug.js";

@Injectable()
export class CreateAlbum {
  constructor(private readonly albums: AlbumRepository) {}

  @Transactional()
  execute(input: CreateAlbumInput): AlbumSummary {
    const id = randomUUID();
    const createdAt = new Date().toISOString();
    const slug = uniqueSlug(
      input.title,
      this.albums.listAlbums().map((album) => album.slug),
    );
    this.albums.create({
      id,
      title: input.title,
      slug,
      sourceDir: slug,
      createdAt,
    });
    return albumSummarySchema.parse({
      id,
      title: input.title,
      slug,
      coverMedia: null,
      mediaCount: 0,
      isVirtual: false,
      createdAt,
    });
  }
}
