import { Injectable } from "@nestjs/common";

import type { MediaRecord } from "../../domain/entities/gallery.js";
import { MediaRepository } from "../../domain/ports/media-repository.js";

/** Resolves a selection of media made outside the catalog, such as favorites. */
@Injectable()
export class ListReadyMedia {
  constructor(private readonly media: MediaRepository) {}

  execute(ids: readonly string[]): MediaRecord[] {
    return this.media
      .listMediaByIds(ids)
      .filter((media) => media.status === "ready");
  }
}
