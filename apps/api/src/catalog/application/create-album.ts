import { randomUUID } from "node:crypto";

import { Injectable } from "@nestjs/common";
import { Transactional } from "@nestjs-cls/transactional";
import {
  type AlbumSummary,
  albumSummarySchema,
  type CreateAlbumInput,
} from "@pukapuk/shared";

import { AlbumRepository } from "../domain/ports/album-repository.js";

@Injectable()
export class CreateAlbum {
  constructor(private readonly albums: AlbumRepository) {}

  @Transactional()
  execute(input: CreateAlbumInput): AlbumSummary {
    const id = randomUUID();
    const createdAt = new Date().toISOString();
    this.albums.create({
      id,
      title: input.title,
      sourceDir: id,
      createdAt,
    });
    return albumSummarySchema.parse({
      id,
      title: input.title,
      coverMedia: null,
      mediaCount: 0,
      isVirtual: false,
      createdAt,
    });
  }
}
